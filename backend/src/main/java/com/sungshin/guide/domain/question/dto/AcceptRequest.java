package com.sungshin.guide.domain.question.dto;

import jakarta.validation.constraints.NotNull;

public record AcceptRequest(@NotNull(message = "answerId는 필수입니다.") Long answerId) {
}
