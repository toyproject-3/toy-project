package com.sungshin.guide.domain.question.dto;

import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import java.time.OffsetDateTime;

/**
 * 목록용 질문 (제목만). 질문 목록·홈·마이페이지에서 공통으로 쓴다
 * answerPreview: 목록 카드에 보여줄 답변 한 개의 앞부분 (채택 답변 우선, 없으면 최신 답변). 답변이 없으면 null
 */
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
        AnswerPreview answerPreview,
        OffsetDateTime createdAt) {

    /**
     * 답변 미리보기. 본문은 앞 100자까지만 자른다 (원문·번역 둘 다).
     * 상세 API를 부르지 않아도 되니 목록에서 조회수가 올라가지 않는다.
     */
    public record AnswerPreview(
            Long answerId,
            boolean accepted,
            String sourceLanguage,
            ContentText original,
            ContentText translated,
            String translationStatus) {
    }
}
