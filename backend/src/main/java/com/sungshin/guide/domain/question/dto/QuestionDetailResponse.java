package com.sungshin.guide.domain.question.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import java.time.OffsetDateTime;

/** 상세용 질문 (본문·notes 포함 + 내가 좋아요 했는지, 내 글인지) */
public record QuestionDetailResponse(
        Long id,
        String category,
        AuthorResponse author,
        String sourceLanguage,
        ContentText original,
        ContentText translated,
        String translationStatus,
        long likeCount,
        boolean likedByMe,
        int viewCount,
        long answerCount,
        Long acceptedAnswerId,
        // boolean 이름이 is로 시작하면 JSON 이름이 "mine"이 될 수 있어서 이름을 고정한다
        @JsonProperty("isMine") boolean isMine,
        OffsetDateTime createdAt) {
}
