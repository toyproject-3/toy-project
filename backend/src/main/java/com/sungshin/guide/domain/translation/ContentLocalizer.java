package com.sungshin.guide.domain.translation;

import com.sungshin.guide.domain.translation.client.TranslationResult.Note;
import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.translation.dto.Localized;
import com.sungshin.guide.global.common.Codes;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * 원문 + 번역 테이블을 보고 "이 사람에게 무엇을 보여줄지" 정한다.
 *
 *  원문 언어 == 보는 사람 언어      → same-language (translated: null)
 *  그 언어 번역이 DB에 있음         → translated
 *  번역 대기 중(답변·댓글 직후)     → pending
 *  그 외(번역 실패, 재시도 중)      → failed
 */
@Component
@RequiredArgsConstructor
public class ContentLocalizer {

    private final TranslationRepository translationRepository;
    private final JsonMapper jsonMapper;

    /** 여러 글의 번역을 쿼리 한 번으로 가져와 targetId → Translation 맵으로 만든다 */
    public Map<Long, Translation> load(String targetType, Collection<Long> targetIds, String language) {
        if (targetIds.isEmpty()) return Map.of();
        return translationRepository.findByTargetTypeAndTargetIdInAndLanguage(targetType, targetIds, language)
                .stream().collect(Collectors.toMap(Translation::getTargetId, Function.identity()));
    }

    /**
     * @param withTitle 제목을 넣을지 (질문만 true)
     * @param withBody  본문을 넣을지 (목록 화면은 false → 제목만)
     */
    public Localized localize(String sourceLanguage, String savedStatus, String title, String body,
                              Translation translation, String viewerLanguage, boolean withTitle, boolean withBody) {
        ContentText original = new ContentText(withTitle ? title : null, withBody ? body : null, null);

        if (sourceLanguage.equals(viewerLanguage)) {
            return new Localized(sourceLanguage, original, null, Codes.STATUS_SAME_LANGUAGE);
        }
        if (translation != null) {
            ContentText translated = new ContentText(
                    withTitle ? translation.getTitle() : null,
                    withBody ? translation.getBody() : null,
                    withBody ? parseNotes(translation.getNotes()) : null);
            return new Localized(sourceLanguage, original, translated, Codes.STATUS_TRANSLATED);
        }
        String status = Codes.STATUS_PENDING.equals(savedStatus) ? Codes.STATUS_PENDING : Codes.STATUS_FAILED;
        return new Localized(sourceLanguage, original, null, status);
    }

    public String toJson(List<Note> notes) {
        return jsonMapper.writeValueAsString(notes == null ? List.of() : notes);
    }

    private List<Note> parseNotes(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return jsonMapper.readValue(json, new TypeReference<List<Note>>() {});
        } catch (RuntimeException e) {
            return List.of(); // notes가 깨져 있어도 본문은 보여준다
        }
    }
}
