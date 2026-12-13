package com.sungshin.guide.domain.answer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import java.time.OffsetDateTime;

public record AnswerResponse(
        Long id,
        Long questionId,
        AuthorResponse author,
        String sourceLanguage,
        ContentText original,
        ContentText translated,
        String translationStatus,
        long likeCount,
        boolean likedByMe,
        @JsonProperty("isAccepted") boolean isAccepted,
        long commentCount,
        OffsetDateTime createdAt) {
}
