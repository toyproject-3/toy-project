package com.sungshin.guide.domain.user.dto;

import com.sungshin.guide.domain.user.User;

/** 글 작성자 표시용 (이메일은 빼고 공개해도 되는 정보만) */
public record AuthorResponse(Long id, String name, String role) {
    public static AuthorResponse from(User user) {
        return new AuthorResponse(user.getId(), user.getName(), user.getRole());
    }
}
