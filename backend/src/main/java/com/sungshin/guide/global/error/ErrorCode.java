package com.sungshin.guide.global.error;

import org.springframework.http.HttpStatus;

/** API 명세의 실패 응답 code 목록. 새 오류가 필요하면 여기에 추가한다. */
public enum ErrorCode {
    // 400
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력값이 올바르지 않습니다."),
    CONTENT_BLOCKED(HttpStatus.BAD_REQUEST, "부적절한 내용이 포함되어 있어 등록할 수 없습니다."),
    ANSWER_NOT_IN_QUESTION(HttpStatus.BAD_REQUEST, "이 질문에 달린 답변이 아닙니다."),
    // 401
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."),
    INVALID_GOOGLE_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 Google 토큰입니다."),
    // 403
    ROLE_NOT_ALLOWED(HttpStatus.FORBIDDEN, "이 기능을 사용할 수 없는 역할입니다."),
    ONBOARDING_REQUIRED(HttpStatus.FORBIDDEN, "역할과 언어를 먼저 설정해주세요."),
    NOT_QUESTION_OWNER(HttpStatus.FORBIDDEN, "질문 작성자만 채택할 수 있습니다."),
    NOT_NOTIFICATION_OWNER(HttpStatus.FORBIDDEN, "내 알림이 아닙니다."),
    DEV_LOGIN_DISABLED(HttpStatus.FORBIDDEN, "개발용 로그인이 꺼져 있습니다."),
    NOT_CONTENT_OWNER(HttpStatus.FORBIDDEN, "본인이 작성한 글만 수정·삭제할 수 있습니다."),
    // 404
    NOT_FOUND(HttpStatus.NOT_FOUND, "요청한 주소를 찾을 수 없습니다."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."),
    QUESTION_NOT_FOUND(HttpStatus.NOT_FOUND, "질문을 찾을 수 없습니다."),
    ANSWER_NOT_FOUND(HttpStatus.NOT_FOUND, "답변을 찾을 수 없습니다."),
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "알림을 찾을 수 없습니다."),
    LIKE_NOT_FOUND(HttpStatus.NOT_FOUND, "좋아요를 누르지 않았습니다."),
    // 409
    ROLE_ALREADY_SET(HttpStatus.CONFLICT, "이미 역할이 설정되어 있습니다."),
    ALREADY_ACCEPTED(HttpStatus.CONFLICT, "이미 채택된 답변이 있습니다."),
    ALREADY_LIKED(HttpStatus.CONFLICT, "이미 좋아요를 눌렀습니다."),
    DUPLICATE_REQUEST(HttpStatus.CONFLICT, "이미 처리된 요청입니다."),
    QUESTION_HAS_ANSWERS(HttpStatus.CONFLICT, "답변이 달린 질문은 수정·삭제할 수 없습니다."),
    ANSWER_ACCEPTED(HttpStatus.CONFLICT, "채택된 답변은 수정·삭제할 수 없습니다."),
    // 429
    TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "잠시 후 다시 시도해주세요."),
    // 500
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "서버 오류가 발생했습니다."),
    GOOGLE_LOGIN_NOT_CONFIGURED(HttpStatus.INTERNAL_SERVER_ERROR, "Google 로그인 설정이 없습니다."),
    // 502 (AI 실패)
    TRANSLATION_FAILED(HttpStatus.BAD_GATEWAY, "번역에 실패했어요. 원문으로 등록할 수 있어요."),
    CHATBOT_FAILED(HttpStatus.BAD_GATEWAY, "수룡이가 지금 답변할 수 없어요. 잠시 후 다시 시도해주세요.");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus status() { return status; }
    public String defaultMessage() { return defaultMessage; }
}
