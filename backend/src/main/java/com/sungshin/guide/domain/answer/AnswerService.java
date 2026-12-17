package com.sungshin.guide.domain.answer;

import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import com.sungshin.guide.domain.comment.CommentRepository;
import com.sungshin.guide.domain.like.Like;
import com.sungshin.guide.domain.like.LikeRepository;
import com.sungshin.guide.domain.translation.TranslationRepository;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.List;
import com.sungshin.guide.domain.notification.NotificationRepository;
import com.sungshin.guide.domain.question.QnaAssembler;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.question.QuestionService;
import com.sungshin.guide.domain.translation.ContentCreatedEvent;
import com.sungshin.guide.domain.translation.LanguageDetector;
import com.sungshin.guide.domain.translation.Translation;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.domain.user.UserService;
import com.sungshin.guide.global.common.Codes;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnswerService {

    private final AnswerRepository answerRepository;
    private final NotificationRepository notificationRepository;
    private final com.sungshin.guide.domain.notification.NotificationWriter notificationWriter;
    private final QuestionService questionService;
    private final UserService userService;
    private final QnaAssembler assembler;
    private final ApplicationEventPublisher eventPublisher;
    private final CommentRepository commentRepository;
    private final LikeRepository likeRepository;
    private final TranslationRepository translationRepository;

    /**
     * 답변 작성 — 트랜잭션 예시의 핵심.
     *  [하나의 트랜잭션]
     *    ① 답변 저장 (번역 상태 pending)
     *    ② 질문 작성자에게 알림 저장
     *   → ①② 중 하나라도 실패하면 둘 다 취소 (알림만 있고 답변은 없는 상황 방지)
     *  커밋된 뒤에 번역 이벤트가 처리된다 (TranslationWorker). 그래서 응답은 바로 나간다.
     */
    @Transactional
    public AnswerResponse create(Long userId, Long questionId, String body) {
        User user = userService.getUserWithRole(userId, Codes.ROLE_LOCAL, "유학생은 답변을 작성할 수 없습니다.");
        Question question = questionService.findQuestion(questionId);

        Answer answer = answerRepository.save(new Answer(question, user, LanguageDetector.detect(body), body));

        notificationWriter.answered(question, answer, user); // 본인 질문이거나 알림을 끈 경우는 안 만듦

        // 지금 바로 번역하지 않고 "커밋되면 번역해줘"라고 예약만 한다
        eventPublisher.publishEvent(new ContentCreatedEvent(Translation.ANSWER, answer.getId()));

        return assembler.toNewAnswer(answer, userService.resolveLanguage(user, null));
    }

    /**
     * 답변 수정. 규칙: 작성자 본인 + 채택되지 않았을 때만 (질문자가 고른 답변이 바뀌면 안 되니까)
     * 작성과 같은 흐름: [트랜잭션] 본문 수정 + pending + 예전 번역 삭제 → 커밋 뒤 다시 번역
     */
    @Transactional
    public AnswerResponse update(Long userId, Long answerId, String body) {
        Answer answer = findEditable(answerId, userId);
        answer.edit(body, LanguageDetector.detect(body));
        translationRepository.deleteByTarget(Translation.ANSWER, answerId); // 예전 내용의 번역은 버린다
        eventPublisher.publishEvent(new ContentCreatedEvent(Translation.ANSWER, answerId));

        User viewer = userService.getUser(userId);
        return assembler.toAnswers(List.of(answer), answer.getQuestion().getAcceptedAnswerId(), userId,
                userService.resolveLanguage(viewer, null)).get(0);
    }

    /**
     * 답변 삭제. 규칙은 수정과 같다 (본인 + 채택 안 됨).
     * DB에 자동 삭제가 없어서 답변을 가리키는 것부터 지운다:
     *   댓글의 번역 → 댓글 → 답변의 좋아요·번역·알림 → 답변
     * 하나의 트랜잭션이라 중간에 실패하면 전부 취소된다.
     */
    @Transactional
    public void delete(Long userId, Long answerId) {
        Answer answer = findEditable(answerId, userId);

        List<Long> commentIds = commentRepository.findIdsByAnswerId(answerId);
        if (!commentIds.isEmpty()) {
            translationRepository.deleteByTargets(Translation.COMMENT, commentIds);
            commentRepository.deleteByAnswerId(answerId);
        }
        likeRepository.deleteByTargets(Like.ANSWER, List.of(answerId));
        translationRepository.deleteByTarget(Translation.ANSWER, answerId);
        notificationRepository.deleteByAnswerId(answerId);
        answerRepository.delete(answer);
    }

    private Answer findEditable(Long answerId, Long userId) {
        Answer answer = answerRepository.findById(answerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ANSWER_NOT_FOUND));
        if (!answer.getUser().getId().equals(userId)) throw new BusinessException(ErrorCode.NOT_CONTENT_OWNER);
        if (answer.getId().equals(answer.getQuestion().getAcceptedAnswerId())) throw new BusinessException(ErrorCode.ANSWER_ACCEPTED);
        return answer;
    }
}
