package com.sungshin.guide.domain.user;

import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * users 테이블과 연결되는 엔티티.
 * 엔티티 = "DB 테이블 한 줄"을 자바 객체로 표현한 것. 필드 하나가 컬럼 하나.
 * JPA(Hibernate)가 이 객체를 보고 SELECT/INSERT/UPDATE SQL을 대신 만들어준다.
 */
@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED) // JPA가 쓰는 기본 생성자. 밖에서 new User() 못 하게 막음
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // AUTO_INCREMENT
    @Column(name = "user_id")
    private Long id;

    @Column(name = "google_sub", nullable = false, unique = true)
    private String googleSub;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "name", nullable = false, length = 50)
    private String name;

    @Column(name = "role", length = 20)
    private String role; // exchange | local | null(온보딩 전)

    @Column(name = "language", length = 5)
    private String language; // ko | en | zh | mn | null(온보딩 전)

    /** 알림 설정 (MY-03). 처음엔 둘 다 켜짐 */
    @Column(name = "notify_answer", nullable = false)
    private boolean notifyAnswer = true;       // 내 질문에 답변이 달리면

    @Column(name = "notify_comment_like", nullable = false)
    private boolean notifyCommentLike = true;  // 댓글·좋아요

    @Column(name = "notify_dday", nullable = false)
    private boolean notifyDday = true;         // 수강신청 D-day

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public User(String googleSub, String email, String name) {
        this.googleSub = googleSub;
        this.email = email;
        this.name = name;
        this.createdAt = TimeUtil.now();
        this.updatedAt = this.createdAt;
    }

    public boolean isOnboarded() {
        return role != null && language != null;
    }

    /** 언어 변경. @Transactional 안에서 값만 바꾸면 커밋할 때 JPA가 UPDATE를 날린다(변경 감지) */
    public void changeLanguage(String language) {
        this.language = language;
        this.updatedAt = TimeUtil.now();
    }

    /** 알림 설정 변경. null인 항목은 그대로 둔다 (보낸 것만 바꿈) */
    public void changeNotificationSettings(Boolean answer, Boolean commentLike, Boolean dday) {
        if (answer != null) this.notifyAnswer = answer;
        if (commentLike != null) this.notifyCommentLike = commentLike;
        if (dday != null) this.notifyDday = dday;
        this.updatedAt = TimeUtil.now();
    }

    public void updateName(String name) {
        if (name != null && !name.isBlank() && !name.equals(this.name)) {
            this.name = name.length() > 50 ? name.substring(0, 50) : name;
            this.updatedAt = TimeUtil.now();
        }
    }
}
