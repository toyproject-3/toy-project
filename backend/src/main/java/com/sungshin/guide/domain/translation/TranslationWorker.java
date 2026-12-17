package com.sungshin.guide.domain.translation;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.answer.AnswerRepository;
import com.sungshin.guide.domain.comment.Comment;
import com.sungshin.guide.domain.comment.CommentRepository;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.question.QuestionRepository;
import com.sungshin.guide.domain.translation.client.TranslationClient;
import com.sungshin.guide.domain.translation.client.TranslationException;
import com.sungshin.guide.domain.translation.client.TranslationResult;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.common.TimeUtil;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 답변·댓글 번역(비동기)과 번역 실패 재시도(스케줄러)를 맡는다.
 *
 * 흐름 (답변 작성 예)
 *  1) AnswerService: [트랜잭션] 답변(pending) + 알림 저장 → 이벤트 발행 → 커밋 → 바로 201 응답
 *  2) 이 클래스: 커밋된 뒤(AFTER_COMMIT) 다른 스레드(@Async)에서
 *       ① [짧은 트랜잭션] 번역할 글 읽기
 *       ② [트랜잭션 밖]  AI 호출 (최대 10초) ← DB 연결을 붙잡고 기다리지 않도록
 *       ③ [짧은 트랜잭션] 번역 저장 + 상태 translated
 *  3) 실패하면 failed + retry_count+1 → 1분마다 스케줄러가 최대 3번 다시 시도
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TranslationWorker {

    private static final int RETRY_BATCH_SIZE = 20;

    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final CommentRepository commentRepository;
    private final TranslationClient translationClient;
    private final TranslationStore translationStore;
    private final TransactionTemplate transactionTemplate;

    /** 번역할 글을 트랜잭션 안에서 읽어 담아두는 상자 (트랜잭션 밖에서 LAZY 로딩을 하지 않기 위해) */
    private record Job(String targetType, Long targetId, String category, String title, String body, int retryCount) {}

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onContentCreated(ContentCreatedEvent event) {
        translate(event.targetType(), event.targetId());
    }

    /** 1분마다: 실패한 것(3회 미만) + 2분 넘게 pending인 것(서버 재시작 등으로 놓친 것)을 다시 번역 */
    @Scheduled(fixedDelayString = "${app.translation.retry-interval-ms:60000}", initialDelay = 30000)
    public void retryFailed() {
        var stale = TimeUtil.now().minusMinutes(2);
        var page = PageRequest.of(0, RETRY_BATCH_SIZE);
        List<Long> questions = questionRepository.findRetryTargets(Codes.MAX_TRANSLATION_RETRY, page).stream().map(Question::getId).toList();
        List<Long> answers = answerRepository.findRetryTargets(Codes.MAX_TRANSLATION_RETRY, stale, page).stream().map(Answer::getId).toList();
        List<Long> comments = commentRepository.findRetryTargets(Codes.MAX_TRANSLATION_RETRY, stale, page).stream().map(Comment::getId).toList();
        if (questions.isEmpty() && answers.isEmpty() && comments.isEmpty()) return;

        log.info("번역 재시도: 질문 {}개, 답변 {}개, 댓글 {}개", questions.size(), answers.size(), comments.size());
        questions.forEach(id -> translate(Translation.QUESTION, id));
        answers.forEach(id -> translate(Translation.ANSWER, id));
        comments.forEach(id -> translate(Translation.COMMENT, id));
    }

    public void translate(String targetType, Long targetId) {
        try {
            // ① 읽기 (짧은 트랜잭션)
            Job job = transactionTemplate.execute(status -> loadJob(targetType, targetId));
            if (job == null) return;

            // ② AI 호출 (트랜잭션 밖)
            TranslationResult result;
            try {
                result = translationClient.translate(job.targetType().toLowerCase(), job.category(), job.title(), job.body(), Codes.LANGUAGES);
            } catch (TranslationException e) {
                // 차단된 글은 다시 해도 차단 → 재시도 횟수를 최대로 채워서 더 시도하지 않게 한다
                int nextRetry = e.isBlocked() || !e.isRetryable() ? Codes.MAX_TRANSLATION_RETRY : job.retryCount() + 1;
                log.warn("번역 실패 {} {} ({}회째): {} {}", targetType, targetId, job.retryCount() + 1, e.getCode(), e.getMessage());
                transactionTemplate.executeWithoutResult(status -> updateStatus(job, Codes.STATUS_FAILED, nextRetry, null));
                return;
            }

            // ③ 저장 (짧은 트랜잭션)
            transactionTemplate.executeWithoutResult(status -> {
                // AI를 기다리는 사이에 글이 수정·삭제됐으면 옛 내용의 번역이니 버린다 (수정 쪽에서 새로 번역함)
                Job current = loadJob(targetType, targetId);
                if (current == null || !java.util.Objects.equals(current.title(), job.title())
                        || !java.util.Objects.equals(current.body(), job.body())) {
                    log.info("번역 중에 글이 바뀌어서 결과를 버림: {} {}", targetType, targetId);
                    return;
                }
                translationStore.replaceAll(targetType, targetId, result);
                updateStatus(job, Codes.STATUS_TRANSLATED, job.retryCount(), result.sourceLang());
            });
        } catch (RuntimeException e) {
            // 동시에 같은 글을 번역하다 UNIQUE에 걸린 경우 등. 다음 스케줄 때 다시 시도된다
            log.error("번역 처리 중 오류 {} {}", targetType, targetId, e);
        }
    }

    private Job loadJob(String targetType, Long targetId) {
        return switch (targetType) {
            case Translation.QUESTION -> questionRepository.findById(targetId)
                    .map(q -> new Job(targetType, q.getId(), q.getCategory(), q.getTitle(), q.getBody(), q.getTranslationRetryCount()))
                    .orElse(null);
            case Translation.ANSWER -> answerRepository.findById(targetId)
                    .map(a -> new Job(targetType, a.getId(), a.getQuestion().getCategory(), null, a.getBody(), a.getTranslationRetryCount()))
                    .orElse(null);
            case Translation.COMMENT -> commentRepository.findById(targetId)
                    .map(c -> new Job(targetType, c.getId(), c.getAnswer().getQuestion().getCategory(), null, c.getBody(), c.getTranslationRetryCount()))
                    .orElse(null);
            default -> null;
        };
    }

    /** sourceLanguage가 null이면 기존 값을 유지한다 */
    private void updateStatus(Job job, String status, int retryCount, String detectedLanguage) {
        switch (job.targetType()) {
            case Translation.QUESTION -> {
                Question q = questionRepository.findById(job.targetId()).orElseThrow();
                questionRepository.updateTranslationStatus(q.getId(), status, retryCount,
                        valid(detectedLanguage) ? detectedLanguage : q.getSourceLanguage());
            }
            case Translation.ANSWER -> {
                Answer a = answerRepository.findById(job.targetId()).orElseThrow();
                answerRepository.updateTranslationStatus(a.getId(), status, retryCount,
                        valid(detectedLanguage) ? detectedLanguage : a.getSourceLanguage());
            }
            case Translation.COMMENT -> {
                Comment c = commentRepository.findById(job.targetId()).orElseThrow();
                commentRepository.updateTranslationStatus(c.getId(), status, retryCount,
                        valid(detectedLanguage) ? detectedLanguage : c.getSourceLanguage());
            }
            default -> { }
        }
    }

    private boolean valid(String language) {
        return language != null && Codes.LANGUAGES.contains(language);
    }
}
