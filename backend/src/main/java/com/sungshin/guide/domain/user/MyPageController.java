package com.sungshin.guide.domain.user;

import com.sungshin.guide.domain.question.QuestionService;
import com.sungshin.guide.domain.question.dto.MyAnswerItemResponse;
import com.sungshin.guide.domain.question.dto.QuestionSummaryResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import com.sungshin.guide.global.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "2. 사용자")
@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class MyPageController {

    private final QuestionService questionService;

    @Operation(summary = "22. 내 질문 목록", description = "hasAnswer=true면 답변이 달린 질문만 (답변 완료만 보기)")
    @GetMapping("/questions")
    public ApiResponse<PageResponse<QuestionSummaryResponse>> myQuestions(
            @LoginUser Long userId,
            @Parameter(description = "true면 답변이 1개 이상 달린 질문만 (채택 여부 무관)") @RequestParam(required = false) Boolean hasAnswer,
            @RequestParam(required = false) String lang,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok("조회 성공", questionService.myQuestions(userId, hasAnswer, lang, page, size));
    }

    @Operation(summary = "23. 내 답변 목록", description = "내가 답변 단 질문 + 내 답변")
    @GetMapping("/answers")
    public ApiResponse<PageResponse<MyAnswerItemResponse>> myAnswers(
            @LoginUser Long userId, @RequestParam(required = false) String lang,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok("조회 성공", questionService.myAnswers(userId, lang, page, size));
    }
}
