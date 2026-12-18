package com.sungshin.guide.domain.question;

import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "question")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_id")
    private Long id;

    /** 작성자. LAZY = 실제로 user를 쓸 때 SELECT (필요 없으면 조회 안 함) */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "category", nullable = false, length = 30)
    private String category; // 학사 | 생활 | 수강신청

    @Column(name = "source_language", nullable = false, length = 5)
    private String sourceLanguage;

    @Column(name = "title", nullable = false, length = 100)
    private String title;

    @Column(name = "body", nullable = false, length = 1000)
    private String body;

    @Column(name = "view_count", nullable = false)
    private int viewCount;

    /**
     * 채택된 답변 id. Answer 객체 대신 Long으로 둔 이유:
     * question ↔ answer가 서로를 참조하면 복잡해져서, 채택은 id만 기록한다.
     * 값 변경은 엔티티가 아니라 조건부 UPDATE 쿼리로 한다(동시 채택 방지). → QuestionRepository.accept
     */
    @Column(name = "accepted_answer_id")
    private Long acceptedAnswerId;

    @Column(name = "translation_status", nullable = false, length = 20)
    private String translationStatus; // translated | failed

    @Column(name = "translation_retry_count", nullable = false)
    private int translationRetryCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Question(User user, String category, String sourceLanguage, String title, String body, String translationStatus) {
        this.user = user;
        this.category = category;
        this.sourceLanguage = sourceLanguage;
        this.title = title;
        this.body = body;
        this.translationStatus = translationStatus;
        this.createdAt = TimeUtil.now();
    }

    /**
     * 질문 수정. 번역은 서비스에서 새로 해서 넘겨준다 (작성과 같은 흐름).
     * 재시도 횟수는 새 글이니까 0부터 다시 센다.
     */
    public void edit(String category, String title, String body, String sourceLanguage, String translationStatus) {
        this.category = category;
        this.title = title;
        this.body = body;
        this.sourceLanguage = sourceLanguage;
        this.translationStatus = translationStatus;
        this.translationRetryCount = 0;
    }
}
