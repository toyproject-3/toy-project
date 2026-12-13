package com.sungshin.guide.domain.notification;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** "내 질문에 답변이 달렸어요" 알림 */
@Entity
@Table(name = "notification")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient; // 알림 받는 사람 = 질문 작성자

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "answer_id", nullable = false)
    private Answer answer;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Notification(User recipient, Question question, Answer answer) {
        this.recipient = recipient;
        this.question = question;
        this.answer = answer;
        this.createdAt = TimeUtil.now();
    }

    public void markRead() {
        this.read = true;
    }
}
