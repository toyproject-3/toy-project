package com.sungshin.guide.domain.auth.dto;

import com.sungshin.guide.domain.user.dto.UserResponse;

/** isNewUser가 true거나 user.role이 null이면 FE는 온보딩 화면으로 보낸다 */
public record LoginResponse(String accessToken, boolean isNewUser, UserResponse user) {
}
