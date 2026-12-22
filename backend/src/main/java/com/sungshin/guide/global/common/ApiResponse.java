package com.sungshin.guide.global.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.sungshin.guide.global.error.ErrorCode;

/**
 * 모든 API의 공통 응답 형식.
 * 성공: { "success": true, "message": "...", "data": {...} }
 * 실패: { "success": false, "code": "QUESTION_NOT_FOUND", "message": "..." }
 */
@JsonInclude(JsonInclude.Include.NON_NULL) // null인 칸(code, retryable 등)은 JSON에서 뺀다
public record ApiResponse<T>(boolean success, String code, String message, T data, Boolean retryable) {

    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(true, null, message, data, null);
    }

    public static ApiResponse<Void> error(ErrorCode errorCode, String message, Boolean retryable) {
        return new ApiResponse<>(false, errorCode.name(), message, null, retryable);
    }
}
