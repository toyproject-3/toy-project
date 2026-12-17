package com.sungshin.guide.domain.user.dto;

/** 알림 설정 변경. 바꿀 항목만 보내면 된다 (예: {"commentLike": false}) */
public record NotificationSettingsRequest(Boolean answer, Boolean commentLike, Boolean dday) {
}
