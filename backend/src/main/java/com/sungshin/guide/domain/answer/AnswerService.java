package com.sungshin.guide.domain.answer;

import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import com.sungshin.guide.domain.notification.Notification;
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
    private final QuestionService questionService;
    private final UserService userService;
    private final QnaAssembler assembler;
    private final ApplicationEventPublisher eventPublisher;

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

        if (!question.getUser().getId().equals(userId)) {
            notificationRepository.save(new Notification(question.getUser(), question, answer));
        }

        // 지금 바로 번역하지 않고 "커밋되면 번역해줘"라고 예약만 한다
        eventPublisher.publishEvent(new ContentCreatedEvent(Translation.ANSWER, answer.getId()));

        return assembler.toNewAnswer(answer, userService.resolveLanguage(user, null));
    }
}
