package com.sungshin.guide.domain.like;

import com.sungshin.guide.domain.like.dto.LikeResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "5. 좋아요")
@RestController
@RequiredArgsConstructor
public class LikeController {

    private final LikeService likeService;

    @Operation(summary = "15. 질문 좋아요")
    @PostMapping("/api/questions/{questionId}/like")
    public ApiResponse<LikeResponse> likeQuestion(@LoginUser Long userId, @PathVariable Long questionId) {
        return ApiResponse.ok("좋아요 성공", likeService.like(userId, Like.QUESTION, questionId));
    }

    @Operation(summary = "16. 질문 좋아요 취소")
    @DeleteMapping("/api/questions/{questionId}/like")
    public ApiResponse<LikeResponse> unlikeQuestion(@LoginUser Long userId, @PathVariable Long questionId) {
        return ApiResponse.ok("좋아요 취소 성공", likeService.unlike(userId, Like.QUESTION, questionId));
    }

    @Operation(summary = "17. 답변 좋아요")
    @PostMapping("/api/answers/{answerId}/like")
    public ApiResponse<LikeResponse> likeAnswer(@LoginUser Long userId, @PathVariable Long answerId) {
        return ApiResponse.ok("좋아요 성공", likeService.like(userId, Like.ANSWER, answerId));
    }

    @Operation(summary = "18. 답변 좋아요 취소")
    @DeleteMapping("/api/answers/{answerId}/like")
    public ApiResponse<LikeResponse> unlikeAnswer(@LoginUser Long userId, @PathVariable Long answerId) {
        return ApiResponse.ok("좋아요 취소 성공", likeService.unlike(userId, Like.ANSWER, answerId));
    }
}
