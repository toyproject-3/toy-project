package com.sungshin.guide.domain.translation.client;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.sungshin.guide.domain.translation.LanguageDetector;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * 가짜 번역기. 문장 앞에 [en] 같은 표시만 붙여서 돌려준다.
 * AI 서버가 준비되기 전에도 FE가 화면을 붙일 수 있게 하기 위함.
 * 테스트용 트릭: 본문에 "FAIL_TRANSLATION"이 있으면 실패, "BLOCK_ME"가 있으면 차단을 흉내 낸다.
 */
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "mock", matchIfMissing = true)
public class MockTranslationClient implements TranslationClient {

    @Override
    public TranslationResult translate(String type, String category, String title, String body, List<String> targetLangs) {
        if (body.contains("FAIL_TRANSLATION")) throw new TranslationException("AI_TIMEOUT", "mock timeout", true);
        if (body.contains("BLOCK_ME")) throw new TranslationException("AI_BLOCKED", "mock blocked", false);

        String source = LanguageDetector.detect((title == null ? "" : title) + body);
        Map<String, TranslationResult.Item> translations = new HashMap<>();
        for (String lang : targetLangs) {
            if (lang.equals(source)) continue;
            List<TranslationResult.Note> notes = "ko".equals(source) && body.contains("수강신청")
                    ? List.of(new TranslationResult.Note("Course registration", "수강신청",
                            "The period when students sign up for classes.", "mock"))
                    : List.of();
            translations.put(lang, new TranslationResult.Item(
                    title == null ? null : "[" + lang + "] " + title, "[" + lang + "] " + body, notes));
        }
        return new TranslationResult(source, translations);
    }
}
