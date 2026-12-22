package com.sungshin.guide.domain.comment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentCreateRequest(
        @NotBlank(message = "댓글을 입력해주세요.")
        @Size(max = 300, message = "댓글은 300자 이하로 입력해주세요.")
        String body) {
}
