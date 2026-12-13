package com.sungshin.guide.domain.question.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sungshin.guide.domain.translation.dto.ContentText;
import java.time.OffsetDateTime;

/** 마이페이지 "내 답변": 답변 단 질문 + 내 답변 */
public record MyAnswerItemResponse(QuestionSummaryResponse question, MyAnswer myAnswer) {

    public record MyAnswer(Long id, ContentText original, @JsonProperty("isAccepted") boolean isAccepted, OffsetDateTime createdAt) {}
}
