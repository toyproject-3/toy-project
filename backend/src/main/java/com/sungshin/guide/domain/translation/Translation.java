package com.sungshin.guide.domain.translation;

import com.sungshin.guide.global.common.TimeUtil;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 번역 결과. 질문·답변·댓글 하나당 언어별로 한 줄씩 저장된다.
 * (target_type, target_id, language)는 UNIQUE → 같은 글·같은 언어 번역은 하나만.
 */
@Entity
@Table(name = "translation")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Translation {

    public static final String QUESTION = "QUESTION";
    public static final String ANSWER = "ANSWER";
    public static final String COMMENT = "COMMENT";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "translation_id")
    private Long id;

    @Column(name = "target_type", nullable = false, length = 20)
    private String targetType;

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Column(name = "language", nullable = false, length = 5)
    private String language;

    @Column(name = "title", length = 300)
    private String title; // 질문만 있음

    @Column(name = "body", nullable = false, columnDefinition = "text")
    private String body;

    /** notes 배열을 JSON 문자열 그대로 저장 (예: [{"term":"...","original":"...",...}]) */
    @Column(name = "notes", columnDefinition = "json")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Translation(String targetType, Long targetId, String language, String title, String body, String notes) {
        this.targetType = targetType;
        this.targetId = targetId;
        this.language = language;
        this.title = title;
        this.body = body;
        this.notes = notes;
        this.createdAt = TimeUtil.now();
    }
}
