package com.sungshin.guide.domain.answer;

import com.sungshin.guide.domain.answer.dto.AnswerCreateRequest;
import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "4. 답변·댓글")
@RestController
@RequiredArgsConstructor
public class AnswerController {

    private final AnswerService answerService;

    @Operation(summary = "11. 답변 작성 (재학생)",
            description = "바로 저장하고 translationStatus=pending으로 응답. 번역은 몇 초 뒤 완료 → 상세를 다시 조회하면 translated")
    @PostMapping("/api/questions/{questionId}/answers")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AnswerResponse> create(@LoginUser Long userId, @PathVariable Long questionId,
                                              @Valid @RequestBody AnswerCreateRequest request) {
        return ApiResponse.ok("답변 등록 성공", answerService.create(userId, questionId, request.body()));
    }

    @Operation(summary = "11-1. 답변 수정 (본인, 채택 전)",
            description = "본문만 수정. 수정하면 translationStatus=pending으로 돌아가고 몇 초 뒤 다시 번역된다. "
                    + "403 NOT_CONTENT_OWNER / 409 ANSWER_ACCEPTED")
    @PatchMapping("/api/answers/{answerId}")
    public ApiResponse<AnswerResponse> update(@LoginUser Long userId, @PathVariable Long answerId,
                                              @Valid @RequestBody AnswerCreateRequest request) {
        return ApiResponse.ok("답변 수정 성공", answerService.update(userId, answerId, request.body()));
    }

    @Operation(summary = "11-2. 답변 삭제 (본인, 채택 전)",
            description = "답변에 달린 댓글·좋아요·알림도 함께 삭제. 403 NOT_CONTENT_OWNER / 409 ANSWER_ACCEPTED")
    @DeleteMapping("/api/answers/{answerId}")
    public ApiResponse<Void> delete(@LoginUser Long userId, @PathVariable Long answerId) {
        answerService.delete(userId, answerId);
        return ApiResponse.ok("답변 삭제 성공", null);
    }
}
