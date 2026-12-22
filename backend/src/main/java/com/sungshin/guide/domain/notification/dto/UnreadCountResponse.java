package com.sungshin.guide.domain.notification.dto;

/** latest: 가장 최근 안 읽은 알림 (없으면 null) → QnA 배너에 사용 */
public record UnreadCountResponse(long unreadCount, NotificationResponse latest) {
}
