package com.sungshin.guide.domain.translation.client;

import java.util.List;
import java.util.Map;

/**
 * AI 번역 결과 (은재님 명세의 응답을 자바로 옮긴 것).
 * sourceLang: AI가 감지한 원문 언어
 * translations: { "en": {title, body, notes}, "zh": {...}, ... }  원문 언어는 빠질 수 있음
 */
public record TranslationResult(String sourceLang, Map<String, Item> translations) {

    public record Item(String title, String body, List<Note> notes) {}

    /** 용어 설명. 한국어 → 외국어 번역일 때만 최대 3개 */
    public record Note(String term, String original, String explanation, String source) {}
}
