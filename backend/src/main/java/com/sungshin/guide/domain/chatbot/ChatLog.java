package com.sungshin.guide.domain.chatbot;

import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 챗봇 대화 기록. AI가 실패해도 status=failed로 남긴다 */
@Entity
@Table(name = "chat_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChatLog {

    public static final String ANSWERED = "answered";
    public static final String NO_ANSWER = "no_answer";
    public static final String FAILED = "failed";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "chat_id")
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "message", nullable = false, length = 500)
    private String message;

    @Column(name = "language", nullable = false, length = 5)
    private String language;

    @Column(name = "reply", columnDefinition = "text")
    private String reply;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Column(name = "sources", columnDefinition = "json")
    private String sources;

    @Column(name = "response_ms")
    private Integer responseMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public ChatLog(Long userId, String message, String language, String reply, String status, String sources, Integer responseMs) {
        this.userId = userId;
        this.message = message;
        this.language = language;
        this.reply = reply;
        this.status = status;
        this.sources = sources;
        this.responseMs = responseMs;
        this.createdAt = TimeUtil.now();
    }
}
