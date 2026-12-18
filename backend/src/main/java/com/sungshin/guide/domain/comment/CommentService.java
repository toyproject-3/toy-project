package com.sungshin.guide.domain.comment;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.answer.AnswerRepository;
import com.sungshin.guide.domain.comment.dto.CommentResponse;
import com.sungshin.guide.domain.question.QnaAssembler;
import com.sungshin.guide.domain.translation.ContentCreatedEvent;
import com.sungshin.guide.domain.translation.LanguageDetector;
import com.sungshin.guide.domain.translation.Translation;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.domain.user.UserService;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepository commentRepository;
    private final AnswerRepository answerRepository;
    private final UserService userService;
    private final QnaAssembler assembler;
    private final ApplicationEventPublisher eventPublisher;
    private final com.sungshin.guide.domain.notification.NotificationWriter notificationWriter;

    @Transactional(readOnly = true)
    public List<CommentResponse> list(Long userId, Long answerId, String lang) {
        String language = userService.resolveLanguage(userService.getUser(userId), lang);
        findAnswer(answerId);
        return assembler.toComments(commentRepository.findByAnswerIdWithUser(answerId), language);
    }

    /** 댓글은 유학생·재학생 모두 가능. 답변처럼 pending으로 저장 → 커밋 후 번역 */
    @Transactional
    public CommentResponse create(Long userId, Long answerId, String body) {
        User user = userService.getUserWithRole(userId, null, null);
        Answer answer = findAnswer(answerId);
        Comment comment = commentRepository.save(new Comment(answer, user, LanguageDetector.detect(body), body));
        notificationWriter.commented(answer, user); // 답변 작성자에게 알림 (본인 답변이면 안 보냄)
        eventPublisher.publishEvent(new ContentCreatedEvent(Translation.COMMENT, comment.getId()));
        return assembler.toComment(comment, null, userService.resolveLanguage(user, null));
    }

    private Answer findAnswer(Long answerId) {
        return answerRepository.findById(answerId).orElseThrow(() -> new BusinessException(ErrorCode.ANSWER_NOT_FOUND));
    }
}
