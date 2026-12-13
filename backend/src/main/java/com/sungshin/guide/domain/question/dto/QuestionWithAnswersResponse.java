package com.sungshin.guide.domain.question.dto;

import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import java.util.List;

public record QuestionWithAnswersResponse(QuestionDetailResponse question, List<AnswerResponse> answers) {
}
