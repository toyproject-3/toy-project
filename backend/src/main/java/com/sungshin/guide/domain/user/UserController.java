package com.sungshin.guide.domain.user;

import com.sungshin.guide.domain.user.dto.LanguageRequest;
import com.sungshin.guide.domain.user.dto.NotificationSettingsRequest;
import com.sungshin.guide.domain.user.dto.NotificationSettingsResponse;
import com.sungshin.guide.domain.user.dto.OnboardingRequest;
import com.sungshin.guide.domain.user.dto.UserResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * 컨트롤러 = "어떤 URL로 오면 어떤 서비스를 부를지"만 정하는 곳.
 * 실제 일(검증, DB 저장)은 서비스가 한다.
 */
@Tag(name = "2. 사용자")
@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @Operation(summary = "03. 내 정보 조회")
    @GetMapping
    public ApiResponse<UserResponse> me(@LoginUser Long userId) {
        return ApiResponse.ok("조회 성공", userService.getMe(userId));
    }

    @Operation(summary = "04. 온보딩 (역할·언어 최초 설정)", description = "역할은 최초 1회만. 이미 있으면 409 ROLE_ALREADY_SET")
    @PatchMapping("/onboarding")
    public ApiResponse<UserResponse> onboarding(@LoginUser Long userId, @Valid @RequestBody OnboardingRequest request) {
        return ApiResponse.ok("온보딩 완료", userService.completeOnboarding(userId, request.role(), request.language()));
    }

    @Operation(summary = "05. 언어 변경")
    @PatchMapping("/language")
    public ApiResponse<UserResponse> changeLanguage(@LoginUser Long userId, @Valid @RequestBody LanguageRequest request) {
        return ApiResponse.ok("언어 변경 완료", userService.changeLanguage(userId, request.language()));
    }

    @Operation(summary = "05-1. 알림 설정 조회", description = "answer: 내 질문에 답변 / commentLike: 댓글·좋아요")
    @GetMapping("/notification-settings")
    public ApiResponse<NotificationSettingsResponse> notificationSettings(@LoginUser Long userId) {
        return ApiResponse.ok("조회 성공", userService.getNotificationSettings(userId));
    }

    @Operation(summary = "05-2. 알림 설정 변경", description = "바꿀 항목만 보내면 된다. 끈 종류의 알림은 새로 만들어지지 않는다")
    @PatchMapping("/notification-settings")
    public ApiResponse<NotificationSettingsResponse> changeNotificationSettings(
            @LoginUser Long userId, @RequestBody NotificationSettingsRequest request) {
        return ApiResponse.ok("알림 설정 변경 성공",
                userService.changeNotificationSettings(userId, request.answer(), request.commentLike(), request.dday()));
    }
}
