package com.sungshin.guide.domain.notification.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * 알림 한 건. questionTitle은 받는 사람 언어로 (번역 없으면 원문)
 *  type      : ANSWER | COMMENT | QUESTION_LIKE | ANSWER_LIKE | DDAY
 *  DDAY면 questionId·questionTitle·author는 null이고 ddayName·ddayDate·daysLeft가 채워진다
 *  answerId  : 질문 좋아요 알림이면 null
 *  authorName/authorRole : 알림을 만든 사람 (답변·댓글 작성자, 좋아요 누른 사람)
 */
public record NotificationResponse(
        Long id,
        String type,
        Long questionId,
        Long answerId,
        String questionTitle,
        String authorName,
        String authorRole,
        String ddayName,
        LocalDate ddayDate,
        Integer daysLeft,
        @JsonProperty("isRead") boolean isRead,
        OffsetDateTime createdAt) {
}
