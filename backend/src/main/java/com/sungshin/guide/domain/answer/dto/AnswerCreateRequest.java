package com.sungshin.guide.domain.answer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnswerCreateRequest(
        @NotBlank(message = "답변을 입력해주세요.")
        @Size(max = 1000, message = "답변은 1,000자 이하로 입력해주세요.")
        String body) {
}
