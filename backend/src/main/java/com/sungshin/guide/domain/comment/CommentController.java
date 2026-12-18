package com.sungshin.guide.domain.comment;

import com.sungshin.guide.domain.comment.dto.CommentCreateRequest;
import com.sungshin.guide.domain.comment.dto.CommentResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "4. 답변·댓글")
@RestController
@RequestMapping("/api/answers/{answerId}/comments")
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    @Operation(summary = "13. 댓글 목록", description = "오래된 순")
    @GetMapping
    public ApiResponse<List<CommentResponse>> list(@LoginUser Long userId, @PathVariable Long answerId,
                                                   @RequestParam(required = false) String lang) {
        return ApiResponse.ok("조회 성공", commentService.list(userId, answerId, lang));
    }

    @Operation(summary = "14. 댓글 작성", description = "바로 저장하고 translationStatus=pending으로 응답. 번역은 잠시 뒤 완료")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CommentResponse> create(@LoginUser Long userId, @PathVariable Long answerId,
                                               @Valid @RequestBody CommentCreateRequest request) {
        return ApiResponse.ok("댓글 등록 성공", commentService.create(userId, answerId, request.body()));
    }
}
