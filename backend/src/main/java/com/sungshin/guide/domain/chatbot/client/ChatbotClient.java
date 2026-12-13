package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;

/**
 * 챗봇 AI 호출 창구. 챗봇 담당 팀원 명세가 확정되면 HttpChatbotClient의 요청/응답 모양만 맞추면 된다.
 * 실패하면 RuntimeException을 던진다.
 */
public interface ChatbotClient {

    /** answered=false면 "답을 찾지 못함"(no_answer) */
    record Result(String reply, java.util.List<ChatResponse.Source> sources, boolean answered) {}

    Result chat(ChatRequest request);
}
