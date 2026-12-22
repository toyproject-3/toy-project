package com.sungshin.guide.domain.notification;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 알림 한 건. 종류(type):
 *  - ANSWER        : 내 질문에 답변이 달림      (받는 사람 = 질문 작성자)
 *  - COMMENT       : 내 답변에 댓글이 달림      (받는 사람 = 답변 작성자)
 *  - QUESTION_LIKE : 내 질문에 좋아요           (받는 사람 = 질문 작성자, answer 없음)
 *  - ANSWER_LIKE   : 내 답변에 좋아요           (받는 사람 = 답변 작성자)
 *  - DDAY          : 수강신청 D-day 안내        (받는 사람 = 알림 켠 사용자 전원, 질문·actor 없음)
 * actor = 알림을 만든 사람 (답변·댓글 작성자, 좋아요 누른 사람)
 */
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
    private User recipient; // 알림 받는 사람

    @Column(name = "type", nullable = false, length = 20)
    private String type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private User actor; // 알림을 만든 사람 (예전 데이터는 null일 수 있음)

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id")
    private Question question; // D-day 알림은 null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "answer_id")
    private Answer answer; // 질문 좋아요 알림은 null

    // ---- D-day 알림에서만 사용 (다른 알림은 null) ----
    @Column(name = "dday_name", length = 50)
    private String ddayName;   // 일정 이름 (예: 본 수강신청)

    @Column(name = "dday_date")
    private LocalDate ddayDate; // 일정 날짜

    @Column(name = "days_left")
    private Integer daysLeft;   // 며칠 남았는지 (0이면 당일)

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public static final String ANSWER = "ANSWER";
    public static final String COMMENT = "COMMENT";
    public static final String QUESTION_LIKE = "QUESTION_LIKE";
    public static final String ANSWER_LIKE = "ANSWER_LIKE";
    public static final String DDAY = "DDAY";

    public Notification(String type, User recipient, User actor, Question question, Answer answer) {
        this.type = type;
        this.recipient = recipient;
        this.actor = actor;
        this.question = question;
        this.answer = answer;
        this.createdAt = TimeUtil.now();
    }

    public void markRead() {
        this.read = true;
    }
}
