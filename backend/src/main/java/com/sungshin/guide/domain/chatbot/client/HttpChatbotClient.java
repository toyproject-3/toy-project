package com.sungshin.guide.domain.chatbot.client;

import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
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
 * 챗봇 AI 호출 (app.ai.mode=http). ai/server.py의 POST /chat → chat_answer(message, lang, history)
 *  요청: { message, lang, history: [{role, content}] (최근 8개) }
 *  응답: { status: answered|not_found, lang, answer, sources: [{type, page}] }
 *     또는 { status: error, error: {code, message, retryable} }
 */
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "http")
public class HttpChatbotClient implements ChatbotClient {

    private final RestClient restClient;

    public HttpChatbotClient(@Value("${app.ai.chatbot-base-url:${app.ai.base-url}}") String baseUrl,
                             @Value("${app.ai.timeout-seconds:10}") int timeoutSeconds) {
        // uvicorn(파이썬 서버)은 HTTP/2 업그레이드를 지원하지 않아서 HTTP/1.1로 고정
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(3)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    @Override
    public ChatResponse chat(ChatRequest request) {
        List<Map<String, String>> history = request.recentHistory().stream()
                .map(h -> Map.of("role", h.role(), "content", h.content())).toList();
        Map<String, Object> body = Map.of(
                "message", request.message(),
                "lang", request.language(),   // BE는 language, AI는 lang
                "history", history);

        JsonNode root = restClient.post().uri("/chat").contentType(MediaType.APPLICATION_JSON)
                .body(body).retrieve().body(JsonNode.class);
        if (root == null) throw new ChatbotAiException("AI_BAD_OUTPUT", "빈 응답", true);

        String status = root.path("status").asString("");
        if ("error".equals(status)) {
            JsonNode err = root.path("error");
            throw new ChatbotAiException(err.path("code").asString("AI_ERROR"),
                    err.path("message").asString(""), err.path("retryable").asBoolean(true));
        }
        if (!"answered".equals(status) && !"not_found".equals(status)) {
            throw new ChatbotAiException("AI_BAD_OUTPUT", "알 수 없는 status: " + status, true);
        }

        List<ChatResponse.Source> sources = new ArrayList<>();
        for (JsonNode s : root.path("sources")) {
            sources.add(new ChatResponse.Source(s.path("type").asString(), s.path("page").asString()));
        }
        return new ChatResponse(status, root.path("lang").asString(request.language()),
                root.path("answer").asString(""), sources);
    }
}
