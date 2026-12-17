package com.sungshin.guide.domain.question;

import com.sungshin.guide.domain.question.dto.*;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import com.sungshin.guide.global.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "3. 질문")
@RestController
@RequestMapping("/api/questions")
@RequiredArgsConstructor
public class QuestionController {

    private final QuestionService questionService;

    @Operation(summary = "06. 질문 목록·검색", description = "최신순. 검색어는 원문 + 번역문(제목·본문)에서 찾는다")
    @GetMapping
    public ApiResponse<PageResponse<QuestionSummaryResponse>> list(
            @LoginUser Long userId,
            @Parameter(description = "학사 / 생활 / 수강신청 (생략 시 전체)") @RequestParam(required = false) String category,
            @Parameter(description = "true면 채택된 질문만") @RequestParam(required = false) Boolean answered,
            @Parameter(description = "true면 답변이 1개 이상 달린 질문만 (채택 여부 무관)") @RequestParam(required = false) Boolean hasAnswer,
            @Parameter(description = "검색어") @RequestParam(required = false) String q,
            @Parameter(description = "ko/en/zh/mn (생략 시 내 언어)") @RequestParam(required = false) String lang,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok("조회 성공", questionService.search(userId, category, answered, hasAnswer, q, lang, page, size));
    }

    // 주의: "/unanswered", "/popular"는 "/{questionId}"보다 구체적인 경로라 스프링이 먼저 매칭한다
    @Operation(summary = "09. 답변을 기다리는 질문 (홈)", description = "답변 0개인 질문, 최신순")
    @GetMapping("/unanswered")
    public ApiResponse<List<QuestionSummaryResponse>> unanswered(
            @LoginUser Long userId,
            @Parameter(description = "기본 5") @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) String lang) {
        return ApiResponse.ok("조회 성공", questionService.unanswered(userId, limit, lang));
    }

    @Operation(summary = "10. 인기 질문 TOP 3 (홈)", description = "조회수 많은 순, 같으면 최신순")
    @GetMapping("/popular")
    public ApiResponse<List<QuestionSummaryResponse>> popular(
            @LoginUser Long userId,
            @Parameter(description = "기본 3") @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String lang) {
        return ApiResponse.ok("조회 성공", questionService.popular(userId, limit, category, lang));
    }

    @Operation(summary = "07. 질문 상세 (+ 답변 목록)", description = "조회수 +1 (작성자 제외, 하루 1번). 채택된 답변이 맨 위")
    @GetMapping("/{questionId}")
    public ApiResponse<QuestionWithAnswersResponse> detail(
            @LoginUser Long userId, @PathVariable Long questionId, @RequestParam(required = false) String lang) {
        return ApiResponse.ok("조회 성공", questionService.getDetail(userId, questionId, lang));
    }

    @Operation(summary = "08. 질문 작성 (유학생)", description = "AI 번역 후 저장. 번역 실패해도 저장되고 translationStatus=failed (1분마다 재시도)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<QuestionDetailResponse> create(@LoginUser Long userId, @Valid @RequestBody QuestionCreateRequest request) {
        return ApiResponse.ok("질문 등록 성공", questionService.create(userId, request));
    }

    @Operation(summary = "10-1. 질문 수정 (본인, 답변 달리기 전)",
            description = "작성과 같은 body. 다시 번역해서 저장 (미리보기 결과가 있으면 재사용). "
                    + "403 NOT_CONTENT_OWNER / 409 QUESTION_HAS_ANSWERS / 400 CONTENT_BLOCKED")
    @PatchMapping("/{questionId}")
    public ApiResponse<QuestionDetailResponse> update(@LoginUser Long userId, @PathVariable Long questionId,
                                                      @Valid @RequestBody QuestionCreateRequest request) {
        return ApiResponse.ok("질문 수정 성공", questionService.update(userId, questionId, request));
    }

    @Operation(summary = "10-2. 질문 삭제 (본인, 답변 달리기 전)",
            description = "좋아요·조회 기록·번역도 함께 삭제. 403 NOT_CONTENT_OWNER / 409 QUESTION_HAS_ANSWERS")
    @DeleteMapping("/{questionId}")
    public ApiResponse<Void> delete(@LoginUser Long userId, @PathVariable Long questionId) {
        questionService.delete(userId, questionId);
        return ApiResponse.ok("질문 삭제 성공", null);
    }

    @Operation(summary = "12. 답변 채택 (질문 작성자)", description = "채택 후 변경 불가")
    @PostMapping("/{questionId}/accept")
    public ApiResponse<AcceptResponse> accept(@LoginUser Long userId, @PathVariable Long questionId,
                                              @Valid @RequestBody AcceptRequest request) {
        return ApiResponse.ok("답변 채택 성공", questionService.accept(userId, questionId, request.answerId()));
    }
}
