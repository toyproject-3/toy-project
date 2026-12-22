package com.sungshin.guide.domain.comment;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "comment")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Comment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "comment_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "answer_id", nullable = false)
    private Answer answer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "source_language", nullable = false, length = 5)
    private String sourceLanguage;

    @Column(name = "body", nullable = false, length = 300)
    private String body;

    @Column(name = "translation_status", nullable = false, length = 20)
    private String translationStatus;

    @Column(name = "translation_retry_count", nullable = false)
    private int translationRetryCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Comment(Answer answer, User user, String sourceLanguage, String body) {
        this.answer = answer;
        this.user = user;
        this.sourceLanguage = sourceLanguage;
        this.body = body;
        this.translationStatus = Codes.STATUS_PENDING;
        this.createdAt = TimeUtil.now();
    }
}
