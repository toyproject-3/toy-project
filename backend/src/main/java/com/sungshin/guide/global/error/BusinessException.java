package com.sungshin.guide.global.error;

/** 서비스 코드에서 "이건 실패 응답으로 돌려보내" 할 때 던지는 예외. */
public class BusinessException extends RuntimeException {
    private final ErrorCode errorCode;
    private final Boolean retryable;

    public BusinessException(ErrorCode errorCode) {
        this(errorCode, errorCode.defaultMessage(), null);
    }

    public BusinessException(ErrorCode errorCode, String message) {
        this(errorCode, message, null);
    }

    public BusinessException(ErrorCode errorCode, String message, Boolean retryable) {
        super(message);
        this.errorCode = errorCode;
        this.retryable = retryable;
    }

    public ErrorCode getErrorCode() { return errorCode; }
    public Boolean getRetryable() { return retryable; }
}
