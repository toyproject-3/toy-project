package com.sungshin.guide.global.common;

import java.util.List;

/** FE·AI와 맞춘 값 목록. DB의 CHECK 조건과 같아야 한다. */
public final class Codes {
    private Codes() {}

    public static final List<String> LANGUAGES = List.of("ko", "en", "zh", "mn");

    public static final String ROLE_EXCHANGE = "exchange"; // 유학생
    public static final String ROLE_LOCAL = "local";       // 재학생

    // 요청 값 검증용 정규식 (DTO의 @Pattern에서 사용)
    public static final String ROLE_REGEX = "exchange|local";
    public static final String LANGUAGE_REGEX = "ko|en|zh|mn";
    public static final String CATEGORY_REGEX = "학사|생활|수강신청";

    // translation_status 값
    public static final String STATUS_PENDING = "pending";
    public static final String STATUS_TRANSLATED = "translated";
    public static final String STATUS_FAILED = "failed";
    public static final String STATUS_SAME_LANGUAGE = "same-language"; // DB에는 저장 안 함. 조회할 때 계산

    public static final int MAX_TRANSLATION_RETRY = 3;
}
