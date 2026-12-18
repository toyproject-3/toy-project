package com.sungshin.guide.domain.user.dto;

import com.sungshin.guide.domain.user.User;

/**
 * 알림 설정 (MY-03 설정 화면의 토글)
 *  answer      : 내 질문에 답변이 달리면
 *  commentLike : 내 답변에 댓글, 내 글에 좋아요
 *  dday        : 수강신청 D-day 안내
 */
public record NotificationSettingsResponse(boolean answer, boolean commentLike, boolean dday) {
    public static NotificationSettingsResponse from(User user) {
        return new NotificationSettingsResponse(user.isNotifyAnswer(), user.isNotifyCommentLike(), user.isNotifyDday());
    }
}
