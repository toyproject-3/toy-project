package com.sungshin.guide.domain.comment.dto;

import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import java.time.OffsetDateTime;

public record CommentResponse(
        Long id,
        Long answerId,
        AuthorResponse author,
        String sourceLanguage,
        ContentText original,
        ContentText translated,
        String translationStatus,
        OffsetDateTime createdAt) {
}
