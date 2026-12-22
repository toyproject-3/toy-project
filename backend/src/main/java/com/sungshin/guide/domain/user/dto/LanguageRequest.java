package com.sungshin.guide.domain.user.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record LanguageRequest(
        @NotBlank(message = "language는 필수입니다.")
        @Pattern(regexp = Codes.LANGUAGE_REGEX, message = "지원하지 않는 언어입니다.")
        String language) {
}
