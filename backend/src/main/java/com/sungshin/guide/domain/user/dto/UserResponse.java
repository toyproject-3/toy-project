package com.sungshin.guide.domain.user.dto;

import com.sungshin.guide.domain.user.User;

public record UserResponse(Long id, String email, String name, String role, String language) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getName(), user.getRole(), user.getLanguage());
    }
}
