package com.sungshin.guide.domain.translation.client;

/**
 * AI 번역 실패. code는 은재님 명세의 error.code
 * (AI_TIMEOUT, AI_RATE_LIMIT, AI_BAD_OUTPUT, AI_BLOCKED, INVALID_INPUT)
 */
public class TranslationException extends RuntimeException {
    private final String code;
    private final boolean retryable;

    public TranslationException(String code, String message, boolean retryable) {
        super(message);
        this.code = code;
        this.retryable = retryable;
    }

    public String getCode() { return code; }
    public boolean isRetryable() { return retryable; }
    public boolean isBlocked() { return "AI_BLOCKED".equals(code); }
}
