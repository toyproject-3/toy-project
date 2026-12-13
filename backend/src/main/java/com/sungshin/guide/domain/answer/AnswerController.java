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
}
