package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** AI 서버 없이 FE 연동을 위한 가짜 챗봇. 메시지에 "FAIL_CHAT"이 있으면 실패를 흉내 낸다 */
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "mock", matchIfMissing = true)
public class MockChatbotClient implements ChatbotClient {

    private static final Map<String, String> REPLIES = Map.of(
            "ko", "(테스트 응답) 수룡이예요! \"%s\"에 대한 답변은 AI 연결 후 제공돼요.",
            "en", "(Test reply) Hi, I'm Suryong! A real answer to \"%s\" will come once the AI is connected.",
            "zh", "（测试回复）我是水龙！关于“%s”的回答将在连接 AI 后提供。",
            "mn", "(Туршилтын хариу) Би Сүрён! \"%s\" асуултын хариу AI холбогдсоны дараа гарна.");

    @Override
    public Result chat(ChatRequest request) {
        if (request.message().contains("FAIL_CHAT")) throw new IllegalStateException("mock chatbot failure");
        String reply = String.format(REPLIES.getOrDefault(request.language(), REPLIES.get("en")), request.message());
        return new Result(reply, List.of(new ChatResponse.Source("성신여자대학교", "https://www.sungshin.ac.kr")), true);
    }
}
