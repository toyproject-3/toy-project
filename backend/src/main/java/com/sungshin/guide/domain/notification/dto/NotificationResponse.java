package com.sungshin.guide.domain.notification.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.OffsetDateTime;

/** FE의 AnswerNotification 모양. questionTitle은 받는 사람 언어로 (번역 없으면 원문) */
public record NotificationResponse(
        Long id,
        Long questionId,
        Long answerId,
        String questionTitle,
        String authorName,
        String authorRole,
        @JsonProperty("isRead") boolean isRead,
        OffsetDateTime createdAt) {
}
