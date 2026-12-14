package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;

/**
 * 챗봇 AI 호출 창구. 성공하면 ChatResponse(answered | not_found)를 돌려주고,
 * AI가 status=error를 주거나 통신이 실패하면 ChatbotAiException을 던진다.
 */
public interface ChatbotClient {

    ChatResponse chat(ChatRequest request);

    /** AI 오류 (code: AI_TIMEOUT, AI_RATE_LIMIT, INVALID_INPUT, AI_NOT_CONFIGURED ...) */
    class ChatbotAiException extends RuntimeException {
        private final String code;
        private final boolean retryable;

        public ChatbotAiException(String code, String message, boolean retryable) {
            super(code + ": " + message);
            this.code = code;
            this.retryable = retryable;
        }

        public String code() { return code; }
        public boolean retryable() { return retryable; }
    }
}
