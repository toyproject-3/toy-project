package com.sungshin.guide.domain.user.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** @Valid가 붙은 요청 DTO는 컨트롤러에 들어오기 전에 검사된다. 실패하면 400 INVALID_INPUT */
public record OnboardingRequest(
        @NotBlank(message = "role은 필수입니다.")
        @Pattern(regexp = Codes.ROLE_REGEX, message = "role 값이 올바르지 않습니다.")
        String role,
        @NotBlank(message = "language는 필수입니다.")
        @Pattern(regexp = Codes.LANGUAGE_REGEX, message = "지원하지 않는 언어입니다.")
        String language) {
}
