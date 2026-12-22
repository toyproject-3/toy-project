package com.sungshin.guide.domain.answer;

import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "answer")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Answer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "answer_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "source_language", nullable = false, length = 5)
    private String sourceLanguage;

    @Column(name = "body", nullable = false, length = 1000)
    private String body;

    @Column(name = "translation_status", nullable = false, length = 20)
    private String translationStatus; // pending → translated | failed

    @Column(name = "translation_retry_count", nullable = false)
    private int translationRetryCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** 처음에는 pending으로 저장하고, 번역은 커밋 뒤에 따로 한다 (TranslationWorker) */
    public Answer(Question question, User user, String sourceLanguage, String body) {
        this.question = question;
        this.user = user;
        this.sourceLanguage = sourceLanguage;
        this.body = body;
        this.translationStatus = Codes.STATUS_PENDING;
        this.createdAt = TimeUtil.now();
    }

    /** 답변 수정. 작성과 똑같이 pending으로 돌리고, 번역은 커밋 뒤에 다시 한다 */
    public void edit(String body, String sourceLanguage) {
        this.body = body;
        this.sourceLanguage = sourceLanguage;
        this.translationStatus = Codes.STATUS_PENDING;
        this.translationRetryCount = 0;
    }
}
