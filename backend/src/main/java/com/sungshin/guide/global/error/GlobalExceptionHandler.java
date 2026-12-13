package com.sungshin.guide.global.error;

import com.sungshin.guide.global.common.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** 어디서 예외가 나든 공통 실패 형식 { success:false, code, message }로 바꿔서 응답한다. */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusiness(BusinessException e) {
        return respond(e.getErrorCode(), e.getMessage(), e.getRetryable());
    }

    /** @Valid 검사 실패 (예: 제목 100자 초과) → 첫 번째 오류 메시지를 보여준다 */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException e) {
        FieldError fieldError = e.getBindingResult().getFieldError();
        String message = fieldError != null ? fieldError.getDefaultMessage() : ErrorCode.INVALID_INPUT.defaultMessage();
        return respond(ErrorCode.INVALID_INPUT, message, null);
    }

    /** JSON 형식이 깨졌거나, 숫자 칸에 글자가 들어온 경우 */
    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiResponse<Void>> handleBadRequest(Exception e) {
        return respond(ErrorCode.INVALID_INPUT, ErrorCode.INVALID_INPUT.defaultMessage(), null);
    }

    /** DB의 UNIQUE 조건에 걸린 경우 (예: 동시에 좋아요 두 번) */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDuplicate(DataIntegrityViolationException e) {
        log.warn("DB 제약조건 위반: {}", e.getMostSpecificCause().getMessage());
        return respond(ErrorCode.DUPLICATE_REQUEST, ErrorCode.DUPLICATE_REQUEST.defaultMessage(), null);
    }

    @ExceptionHandler({NoResourceFoundException.class, HttpRequestMethodNotSupportedException.class})
    public ResponseEntity<ApiResponse<Void>> handleNotFound(Exception e) {
        return respond(ErrorCode.NOT_FOUND, ErrorCode.NOT_FOUND.defaultMessage(), null);
    }

    /** 예상하지 못한 오류. 서버 로그에 원인을 남기고, 사용자에게는 간단히만 알린다 */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpected(Exception e) {
        log.error("예상하지 못한 오류", e);
        return respond(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.defaultMessage(), null);
    }

    private ResponseEntity<ApiResponse<Void>> respond(ErrorCode code, String message, Boolean retryable) {
        return ResponseEntity.status(code.status()).body(ApiResponse.error(code, message, retryable));
    }
}
