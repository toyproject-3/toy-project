package com.sungshin.guide.domain.question;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.answer.AnswerRepository;
import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import com.sungshin.guide.domain.question.dto.*;
import com.sungshin.guide.domain.like.Like;
import com.sungshin.guide.domain.like.LikeRepository;
import com.sungshin.guide.domain.notification.NotificationRepository;
import com.sungshin.guide.domain.translation.LanguageDetector;
import com.sungshin.guide.domain.translation.TranslationRepository;
import com.sungshin.guide.domain.translation.Translation;
import com.sungshin.guide.domain.translation.TranslationPreviewService;
import com.sungshin.guide.domain.translation.TranslationStore;
import com.sungshin.guide.domain.translation.client.TranslationClient;
import com.sungshin.guide.domain.translation.client.TranslationException;
import com.sungshin.guide.domain.translation.client.TranslationResult;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.domain.user.UserService;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.common.PageResponse;
import com.sungshin.guide.global.common.TimeUtil;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final UserService userService;
    private final QnaAssembler assembler;
    private final TranslationClient translationClient;
    private final TranslationPreviewService previewService;
    private final TranslationStore translationStore;
    private final TransactionTemplate transactionTemplate;
    private final TranslationRepository translationRepository;
    private final LikeRepository likeRepository;
    private final NotificationRepository notificationRepository;

    // ================= 조회 =================

    @Transactional(readOnly = true)
    public PageResponse<QuestionSummaryResponse> search(Long userId, String category, Boolean answered, Boolean hasAnswer,
                                                        String q, String lang, int page, int size) {
        if (category != null && !category.isBlank() && !category.matches(Codes.CATEGORY_REGEX)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "category 값이 올바르지 않습니다.");
        }
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        String keyword = q == null || q.isBlank() ? null : q.trim();
        Page<Question> result = questionRepository.search(blankToNull(category), Boolean.TRUE.equals(answered),
                Boolean.TRUE.equals(hasAnswer), keyword, pageRequest(page, size));
        return PageResponse.of(result, list -> assembler.toSummaries(list, language));
    }

    @Transactional(readOnly = true)
    public List<QuestionSummaryResponse> unanswered(Long userId, Integer limit, String lang) {
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        List<Question> list = questionRepository.findUnanswered(PageRequest.of(0, clamp(limit, 5, 20)));
        return assembler.toSummaries(list, language);
    }

    @Transactional(readOnly = true)
    public List<QuestionSummaryResponse> popular(Long userId, Integer limit, String category, String lang) {
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        List<Question> list = questionRepository.findPopular(blankToNull(category), PageRequest.of(0, clamp(limit, 3, 20)));
        return assembler.toSummaries(list, language);
    }

    /**
     * 질문 상세 + 답변 목록. 조회 수 때문에 쓰기 트랜잭션이다.
     * 조회 수 규칙: 작성자 본인 제외, 같은 사람은 하루 1번
     *   question_view에 (질문, 사람, 오늘) INSERT IGNORE → 새로 들어갔을 때(1)만 view_count + 1
     */
    @Transactional
    public QuestionWithAnswersResponse getDetail(Long userId, Long questionId, String lang) {
        User viewer = userService.getUser(userId);
        String language = userService.resolveLanguage(viewer, lang);
        Question question = findQuestion(questionId);

        if (!question.getUser().getId().equals(userId)) {
            int inserted = questionRepository.insertViewIfAbsent(questionId, userId, TimeUtil.now().toLocalDate());
            if (inserted == 1) {
                questionRepository.increaseViewCount(questionId);
                question = findQuestion(questionId); // 늘어난 조회 수를 다시 읽는다
            }
        }

        List<Answer> answers = answerRepository.findByQuestionIdWithUser(questionId);
        List<AnswerResponse> answerResponses = assembler.toAnswers(answers, question.getAcceptedAnswerId(), userId, language);
        return new QuestionWithAnswersResponse(assembler.toDetail(question, userId, language, answers.size()), answerResponses);
    }

    @Transactional(readOnly = true)
    public PageResponse<QuestionSummaryResponse> myQuestions(Long userId, Boolean hasAnswer, String lang, int page, int size) {
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        Page<Question> result = questionRepository.findMyQuestions(userId, Boolean.TRUE.equals(hasAnswer), pageRequest(page, size));
        return PageResponse.of(result, list -> assembler.toSummaries(list, language));
    }

    @Transactional(readOnly = true)
    public PageResponse<MyAnswerItemResponse> myAnswers(Long userId, String lang, int page, int size) {
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        Page<Answer> result = answerRepository.findMyAnswers(userId, pageRequest(page, size));
        return PageResponse.of(result, answers -> {
            List<QuestionSummaryResponse> questions = assembler.toSummaries(answers.stream().map(Answer::getQuestion).toList(), language);
            return java.util.stream.IntStream.range(0, answers.size()).mapToObj(i -> {
                Answer a = answers.get(i);
                var myAnswer = new MyAnswerItemResponse.MyAnswer(a.getId(),
                        new com.sungshin.guide.domain.translation.dto.ContentText(null, a.getBody(), null),
                        a.getId().equals(a.getQuestion().getAcceptedAnswerId()), TimeUtil.toOffset(a.getCreatedAt()));
                return new MyAnswerItemResponse(questions.get(i), myAnswer);
            }).toList();
        });
    }

    // ================= 작성 =================

    /**
     * 질문 작성. 일부러 메서드 전체에 @Transactional을 걸지 않았다.
     *  ① 사용자·역할 확인
     *  ② AI 번역 (트랜잭션 밖, 최대 10초) ← 미리보기 결과가 있으면 재사용해서 AI 호출 생략
     *  ③ [트랜잭션] 질문 + 번역 4개를 한 번에 저장 → 둘 중 하나라도 실패하면 둘 다 취소
     * AI를 기다리는 동안 DB 연결을 붙잡고 있지 않기 위함.
     */
    public QuestionDetailResponse create(Long userId, QuestionCreateRequest request) {
        User user = userService.getUserWithRole(userId, Codes.ROLE_EXCHANGE, "재학생은 질문을 작성할 수 없습니다.");

        final TranslationResult translated = translateQuestion(userId, request);
        String sourceLanguage = sourceLanguageOf(translated, request);
        String status = translated != null ? Codes.STATUS_TRANSLATED : Codes.STATUS_FAILED;

        Long questionId = transactionTemplate.execute(tx -> {
            Question saved = questionRepository.save(new Question(user, request.category(), sourceLanguage,
                    request.title(), request.body(), status));
            if (translated != null) translationStore.replaceAll(Translation.QUESTION, saved.getId(), translated);
            return saved.getId();
        });

        // 저장된 결과를 보는 사람(작성자) 언어 기준으로 돌려준다
        return transactionTemplate.execute(tx ->
                assembler.toDetail(findQuestion(questionId), userId, userService.resolveLanguage(user, null), 0));
    }

    // ================= 수정·삭제 =================

    /**
     * 질문 수정. 규칙: 작성자 본인 + 아직 답변이 없을 때만 (답변이 달린 뒤 바꾸면 답변과 내용이 안 맞게 되니까)
     * 흐름은 작성과 같다: ① 확인 → ② AI 번역(트랜잭션 밖) → ③ [트랜잭션] 다시 확인 + 수정 + 번역 교체
     * ③에서 한 번 더 확인하는 이유: 번역을 기다리는 몇 초 사이에 답변이 달릴 수 있어서
     */
    public QuestionDetailResponse update(Long userId, Long questionId, QuestionCreateRequest request) {
        checkEditable(findQuestion(questionId), userId);

        final TranslationResult translated = translateQuestion(userId, request);
        String sourceLanguage = sourceLanguageOf(translated, request);
        String status = translated != null ? Codes.STATUS_TRANSLATED : Codes.STATUS_FAILED;

        transactionTemplate.executeWithoutResult(tx -> {
            Question question = findQuestion(questionId);
            checkEditable(question, userId);
            question.edit(request.category(), request.title(), request.body(), sourceLanguage, status);
            if (translated != null) {
                translationStore.replaceAll(Translation.QUESTION, questionId, translated);
            } else {
                // 번역 실패: 예전 내용의 번역이 남아 있으면 안 되니까 지운다 → 스케줄러가 새로 번역
                translationRepository.deleteByTarget(Translation.QUESTION, questionId);
            }
        });

        User user = userService.getUser(userId);
        return transactionTemplate.execute(tx ->
                assembler.toDetail(findQuestion(questionId), userId, userService.resolveLanguage(user, null), 0));
    }

    /**
     * 질문 삭제. 규칙은 수정과 같다 (본인 + 답변 없음).
     * DB에 자동 삭제(ON DELETE CASCADE)가 없어서, 이 질문을 가리키는 것들을 먼저 지우고 질문을 지운다.
     * 답변이 없을 때만 지울 수 있으니 답변·댓글은 지울 게 없다.
     */
    @Transactional
    public void delete(Long userId, Long questionId) {
        Question question = findQuestion(questionId);
        checkEditable(question, userId);

        translationRepository.deleteByTarget(Translation.QUESTION, questionId);
        likeRepository.deleteByTargets(Like.QUESTION, List.of(questionId));
        notificationRepository.deleteByQuestionId(questionId);
        questionRepository.deleteViews(questionId);
        questionRepository.delete(question);
    }

    private void checkEditable(Question question, Long userId) {
        if (!question.getUser().getId().equals(userId)) throw new BusinessException(ErrorCode.NOT_CONTENT_OWNER);
        if (answerRepository.existsByQuestionId(question.getId())) throw new BusinessException(ErrorCode.QUESTION_HAS_ANSWERS);
    }

    /**
     * 질문 번역 (작성·수정 공통). 미리보기 결과가 있으면 재사용해서 AI 호출을 아낀다.
     *  - 차단(부적절한 내용)이나 입력 오류 → 400으로 거부
     *  - 그 밖의 실패 → null (원문만 저장하고 스케줄러가 재시도)
     */
    private TranslationResult translateQuestion(Long userId, QuestionCreateRequest request) {
        TranslationResult result = previewService.takeCached(userId, request.category(), request.title(), request.body());
        if (result != null) return result;
        try {
            return translationClient.translate("question", request.category(), request.title(), request.body(), Codes.LANGUAGES);
        } catch (TranslationException e) {
            if (e.isBlocked() || "INVALID_INPUT".equals(e.getCode())) {
                throw TranslationPreviewService.toBusinessException(e, false); // 등록 거부 (400)
            }
            log.warn("질문 번역 실패 → 원문으로 저장 후 재시도: {}", e.getCode());
            return null;
        }
    }

    private static String sourceLanguageOf(TranslationResult translated, QuestionCreateRequest request) {
        return translated != null && Codes.LANGUAGES.contains(translated.sourceLang())
                ? translated.sourceLang() : LanguageDetector.detect(request.title() + request.body());
    }

    /**
     * 답변 채택. 조건부 UPDATE(accepted_answer_id IS NULL일 때만)로 동시에 두 번 눌러도 하나만 성공.
     */
    @Transactional
    public AcceptResponse accept(Long userId, Long questionId, Long answerId) {
        Question question = findQuestion(questionId);
        if (!question.getUser().getId().equals(userId)) throw new BusinessException(ErrorCode.NOT_QUESTION_OWNER);

        Answer answer = answerRepository.findById(answerId).orElseThrow(() -> new BusinessException(ErrorCode.ANSWER_NOT_FOUND));
        if (!answer.getQuestion().getId().equals(questionId)) throw new BusinessException(ErrorCode.ANSWER_NOT_IN_QUESTION);

        if (questionRepository.accept(questionId, answerId) == 0) throw new BusinessException(ErrorCode.ALREADY_ACCEPTED);
        return new AcceptResponse(questionId, answerId);
    }

    // ================= 공통 =================

    public Question findQuestion(Long questionId) {
        return questionRepository.findWithUserById(questionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.QUESTION_NOT_FOUND));
    }

    static PageRequest pageRequest(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)); // size는 1~50
    }

    private static int clamp(Integer value, int defaultValue, int max) {
        if (value == null || value < 1) return defaultValue;
        return Math.min(value, max);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
