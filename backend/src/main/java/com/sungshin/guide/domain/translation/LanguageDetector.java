package com.sungshin.guide.domain.translation;

/**
 * AI가 답하기 전(또는 AI가 실패했을 때) 쓰는 간단한 언어 추정.
 * 글자 종류만 본다: 한글 → ko, 키릴 문자(몽골어) → mn, 한자 → zh, 그 외 → en
 * 번역이 성공하면 AI가 감지한 언어로 다시 덮어쓴다.
 */
public final class LanguageDetector {
    private LanguageDetector() {}

    public static String detect(String text) {
        if (text == null) return "en";
        for (char c : text.toCharArray()) {
            if (c >= '가' && c <= '힣') return "ko";
        }
        for (char c : text.toCharArray()) {
            if (c >= 'Ѐ' && c <= 'ӿ') return "mn";
            if (c >= '一' && c <= '鿿') return "zh";
        }
        return "en";
    }
}
