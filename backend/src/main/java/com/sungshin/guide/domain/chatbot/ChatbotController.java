package com.sungshin.guide.domain.chatbot;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "8. 챗봇")
@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
public class ChatbotController {

    private final ChatbotService chatbotService;

    @Operation(summary = "25. 수룡이 챗봇 메시지", description = "BE가 AI를 중계. 1인당 분당 10회")
    @PostMapping("/messages")
    public ApiResponse<ChatResponse> chat(@LoginUser Long userId, @Valid @RequestBody ChatRequest request) {
        return ApiResponse.ok("응답 성공", chatbotService.chat(userId, request));
    }
}
