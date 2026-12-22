package com.sungshin.guide.domain.auth.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DevLoginRequest(
        @NotBlank(message = "name은 필수입니다.")
        @Size(max = 50, message = "이름은 50자 이하로 입력해주세요.")
        String name,
        @NotBlank(message = "role은 필수입니다.")
        @Pattern(regexp = Codes.ROLE_REGEX, message = "role 값이 올바르지 않습니다.")
        String role,
        @NotBlank(message = "language는 필수입니다.")
        @Pattern(regexp = Codes.LANGUAGE_REGEX, message = "지원하지 않는 언어입니다.")
        String language) {
}
