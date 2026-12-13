package com.sungshin.guide.domain.question.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record QuestionCreateRequest(
        @NotBlank(message = "카테고리는 필수입니다.")
        @Pattern(regexp = Codes.CATEGORY_REGEX, message = "category 값이 올바르지 않습니다.")
        String category,
        @NotBlank(message = "제목을 입력해주세요.")
        @Size(max = 100, message = "제목은 100자 이하로 입력해주세요.")
        String title,
        @NotBlank(message = "본문을 입력해주세요.")
        @Size(max = 1000, message = "본문은 1,000자 이하로 입력해주세요.")
        String body) {
}
