package com.sungshin.guide.domain.chatbot.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record ChatRequest(
        @NotBlank(message = "메시지를 입력해주세요.")
        @Size(max = 500, message = "메시지는 500자 이하로 입력해주세요.")
        String message,
        @NotBlank(message = "language는 필수입니다.")
        @Pattern(regexp = Codes.LANGUAGE_REGEX, message = "지원하지 않는 언어입니다.")
        String language,
        @Size(max = 10, message = "history는 최근 10개까지만 보낼 수 있습니다.")
        List<@Valid HistoryItem> history) {

    public record HistoryItem(
            @Pattern(regexp = "user|assistant", message = "history.role은 user 또는 assistant입니다.") String role,
            @Size(max = 2000) String content) {}
}
