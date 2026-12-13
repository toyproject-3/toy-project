package com.sungshin.guide.domain.question.dto;

import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import java.time.OffsetDateTime;

/** 목록용 질문 (제목만). 질문 목록·홈·마이페이지에서 공통으로 쓴다 */
public record QuestionSummaryResponse(
        Long id,
        String category,
        AuthorResponse author,
        String sourceLanguage,
        ContentText original,
        ContentText translated,
        String translationStatus,
        long likeCount,
        int viewCount,
        long answerCount,
        Long acceptedAnswerId,
        OffsetDateTime createdAt) {
}
