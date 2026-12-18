package com.sungshin.guide.domain.chatbot.dto;

import com.sungshin.guide.global.common.Codes;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * FE → BE 챗봇 요청. 다른 API와 맞추려고 FE에는 language로 받고, AI에 보낼 때 lang으로 바꿔 보낸다.
 * 제한은 AI 함수(chat_answer) 기준: message 300자, history는 최근 8개만 AI로 전달(초과분은 BE가 앞에서 잘라냄).
 */
public record ChatRequest(
        @NotBlank(message = "메시지를 입력해주세요.")
        @Size(max = 300, message = "메시지는 300자 이하로 입력해주세요.")
        String message,
        @NotBlank(message = "language는 필수입니다.")
        @Pattern(regexp = Codes.LANGUAGE_REGEX, message = "지원하지 않는 언어입니다.")
        String language,
        @Size(max = 20, message = "history는 최근 20개까지만 보낼 수 있습니다.")
        List<@Valid HistoryItem> history) {

    public record HistoryItem(
            @NotBlank @Pattern(regexp = "user|assistant", message = "history.role은 user 또는 assistant입니다.") String role,
            @NotBlank @Size(max = 2000) String content) {}

    /** AI에는 최근 8개만 보낸다 (chat_answer 제한) */
    public List<HistoryItem> recentHistory() {
        if (history == null) return List.of();
        return history.size() <= 8 ? history : history.subList(history.size() - 8, history.size());
    }
}
