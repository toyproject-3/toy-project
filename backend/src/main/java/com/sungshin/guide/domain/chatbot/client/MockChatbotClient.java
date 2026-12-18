package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * AI 서버 없이 FE 연동용 가짜 챗봇 (AI chat_answer와 같은 모양).
 *  - 메시지에 "FAIL_CHAT"  → AI 오류 흉내 (502)
 *  - 메시지에 "모르는" 또는 "unknown" → not_found 흉내
 *  - zh/mn 요청은 실제 AI처럼 en으로 답함
 */
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "mock", matchIfMissing = true)
public class MockChatbotClient implements ChatbotClient {

    private static final Map<String, String> ANSWERS = Map.of(
            "ko", "(테스트 응답) 수룡이예요! \"%s\"에 대한 답변은 AI 연결 후 제공돼요.",
            "en", "(Test reply) Hi, I'm Suryong! A real answer to \"%s\" will come once the AI is connected.");
    private static final Map<String, String> NOT_FOUND = Map.of(
            "ko", "이 질문은 아직 답하기 어려워요.\nQnA에 물어보면 재학생이 답해줘요.",
            "en", "I can't answer this yet.\nAsk in QnA and current students will help.");

    @Override
    public ChatResponse chat(ChatRequest request) {
        String msg = request.message();
        if (msg.contains("FAIL_CHAT")) throw new ChatbotAiException("AI_TIMEOUT", "mock chatbot failure", true);

        String lang = "ko".equals(request.language()) ? "ko" : "en";
        if (msg.contains("모르는") || msg.toLowerCase().contains("unknown")) {
            return new ChatResponse("not_found", lang, NOT_FOUND.get(lang), List.of());
        }
        return new ChatResponse("answered", lang, String.format(ANSWERS.get(lang), msg),
                List.of(new ChatResponse.Source("app_page", "library_rules")));
    }
}
