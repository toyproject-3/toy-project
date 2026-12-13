package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

/**
 * 챗봇 AI 서버 호출 (app.ai.mode=http). [임시] 챗봇 담당 명세 확정 전 가정:
 *  POST {base-url}/chat  { message, language, history: [{role, content}] }
 *  → { reply, sources: [{title, url}], status: "answered" | "no_answer" }
 */
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "http")
public class HttpChatbotClient implements ChatbotClient {

    private final RestClient restClient;

    public HttpChatbotClient(@Value("${app.ai.chatbot-base-url:${app.ai.base-url}}") String baseUrl,
                             @Value("${app.ai.timeout-seconds:10}") int timeoutSeconds) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    @Override
    public Result chat(ChatRequest request) {
        Map<String, Object> body = new HashMap<>();
        body.put("message", request.message());
        body.put("language", request.language());
        body.put("history", request.history() == null ? List.of() : request.history());

        JsonNode root = restClient.post().uri("/chat").contentType(MediaType.APPLICATION_JSON)
                .body(body).retrieve().body(JsonNode.class);
        if (root == null || !root.hasNonNull("reply")) throw new IllegalStateException("챗봇 응답에 reply가 없습니다.");

        List<ChatResponse.Source> sources = new ArrayList<>();
        for (JsonNode s : root.path("sources")) {
            sources.add(new ChatResponse.Source(s.path("title").asString(), s.path("url").asString()));
        }
        boolean answered = !"no_answer".equals(root.path("status").asString("answered"));
        return new Result(root.get("reply").asString(), sources, answered);
    }
}
