package com.sungshin.guide.domain.notification;

import com.sungshin.guide.domain.notification.dto.NotificationResponse;
import com.sungshin.guide.domain.notification.dto.ReadResponse;
import com.sungshin.guide.domain.notification.dto.UnreadCountResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import com.sungshin.guide.global.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "6. 알림")
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @Operation(summary = "19. 알림 목록", description = "내 질문에 달린 답변 알림, 최신순")
    @GetMapping
    public ApiResponse<PageResponse<NotificationResponse>> list(@LoginUser Long userId,
                                                                @RequestParam(defaultValue = "0") int page,
                                                                @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok("조회 성공", notificationService.list(userId, page, size));
    }

    @Operation(summary = "20. 안 읽은 알림 개수 (+ 최신 알림)", description = "30초 주기 폴링용")
    @GetMapping("/unread-count")
    public ApiResponse<UnreadCountResponse> unreadCount(@LoginUser Long userId) {
        return ApiResponse.ok("조회 성공", notificationService.unreadCount(userId));
    }

    @Operation(summary = "21. 알림 읽음 처리")
    @PatchMapping("/{notificationId}/read")
    public ApiResponse<ReadResponse> read(@LoginUser Long userId, @PathVariable Long notificationId) {
        return ApiResponse.ok("읽음 처리 성공", notificationService.markRead(userId, notificationId));
    }
}
