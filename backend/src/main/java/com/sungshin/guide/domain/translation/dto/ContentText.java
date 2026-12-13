package com.sungshin.guide.domain.translation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.sungshin.guide.domain.translation.client.TranslationResult.Note;
import java.util.List;

/**
 * original / translated 안에 들어가는 글 내용.
 * null인 칸은 JSON에서 빠진다 → 목록은 {title}, 답변은 {body, notes}, 질문 상세는 {title, body, notes}
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ContentText(String title, String body, List<Note> notes) {
}
