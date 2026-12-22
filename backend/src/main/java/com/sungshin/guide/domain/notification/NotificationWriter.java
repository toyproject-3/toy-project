package com.sungshin.guide.domain.notification;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 알림을 만드는 곳을 한 군데로 모았다. 답변·댓글·좋아요 서비스가 이걸 부른다.
 * 규칙
 *  - 내가 한 일은 나에게 알리지 않는다 (내 글에 내가 댓글·좋아요)
 *  - 받는 사람이 설정에서 끈 종류는 만들지 않는다
 *      답변 알림 → notifyAnswer / 댓글·좋아요 알림 → notifyCommentLike
 * 호출하는 쪽의 트랜잭션 안에서 저장된다 → 글 저장이 실패하면 알림도 같이 취소
 */
@Component
@RequiredArgsConstructor
public class NotificationWriter {

    private final NotificationRepository notificationRepository;

    public void answered(Question question, Answer answer, User actor) {
        User to = question.getUser();
        if (isSelf(to, actor) || !to.isNotifyAnswer()) return;
        notificationRepository.save(new Notification(Notification.ANSWER, to, actor, question, answer));
    }

    public void commented(Answer answer, User actor) {
        User to = answer.getUser();
        if (isSelf(to, actor) || !to.isNotifyCommentLike()) return;
        notificationRepository.save(new Notification(Notification.COMMENT, to, actor, answer.getQuestion(), answer));
    }

    public void questionLiked(Question question, User actor) {
        User to = question.getUser();
        if (isSelf(to, actor) || !to.isNotifyCommentLike()) return;
        notificationRepository.save(new Notification(Notification.QUESTION_LIKE, to, actor, question, null));
    }

    public void answerLiked(Answer answer, User actor) {
        User to = answer.getUser();
        if (isSelf(to, actor) || !to.isNotifyCommentLike()) return;
        notificationRepository.save(new Notification(Notification.ANSWER_LIKE, to, actor, answer.getQuestion(), answer));
    }

    /** 좋아요 취소 → 그 좋아요로 생긴 알림도 지운다 (눌렀다 취소했다 반복해도 알림이 쌓이지 않게) */
    public void questionUnliked(Long questionId, Long actorId) {
        notificationRepository.deleteQuestionLike(questionId, actorId);
    }

    public void answerUnliked(Long answerId, Long actorId) {
        notificationRepository.deleteAnswerLike(answerId, actorId);
    }

    private static boolean isSelf(User to, User actor) {
        return to.getId().equals(actor.getId());
    }
}
