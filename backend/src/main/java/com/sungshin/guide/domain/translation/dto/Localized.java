package com.sungshin.guide.domain.translation.dto;

/**
 * "보는 사람 언어 기준"으로 정리된 글 하나.
 * 응답 DTO들이 sourceLanguage / original / translated / translationStatus 네 칸을 여기서 가져간다.
 */
public record Localized(String sourceLanguage, ContentText original, ContentText translated, String translationStatus) {
}
