package com.sungshin.guide.domain.translation.client;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * 은재님 AI 서버 호출 (app.ai.mode=http 일 때 사용).
 * 요청: POST {base-url}/translate
 *   { type, category, title, body, source_lang: null, target_langs: [...] }
 * 성공: { source_lang, status, translations: { en: {title, body, notes}, ... } }
 * 실패: { error: { code, message, retryable } }
 * ※ AI 서버 주소·경로가 확정되면 application.yml의 app.ai.base-url과 아래 "/translate"만 맞추면 된다.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "app.ai.mode", havingValue = "http")
public class HttpTranslationClient implements TranslationClient {

    private final RestClient restClient;
    private final JsonMapper jsonMapper;

    public HttpTranslationClient(@Value("${app.ai.base-url}") String baseUrl,
                                 @Value("${app.ai.timeout-seconds:10}") int timeoutSeconds,
                                 JsonMapper jsonMapper) {
        // uvicorn(파이썬 서버)은 HTTP/2 업그레이드를 지원하지 않아서 HTTP/1.1로 고정
        HttpClient httpClient = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(3)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds)); // 10초 넘으면 타임아웃
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
        this.jsonMapper = jsonMapper;
    }

    /** 실패하면 원인을 로그에 남기고 그대로 던진다 (호출하는 쪽은 사용자용 오류로 바꿔서 응답) */
    @Override
    public TranslationResult translate(String type, String category, String title, String body, List<String> targetLangs) {
        try {
            return callAi(type, category, title, body, targetLangs);
        } catch (TranslationException e) {
            log.warn("AI 번역 실패 [{}] code={} retryable={} message={}", type, e.getCode(), e.isRetryable(), e.getMessage());
            throw e;
        }
    }

    private TranslationResult callAi(String type, String category, String title, String body, List<String> targetLangs) {
        Map<String, Object> request = new HashMap<>();
        request.put("type", type);
        request.put("category", category);
        request.put("title", title);
        request.put("body", body);
        request.put("source_lang", null); // null = AI가 언어 자동 감지
        request.put("target_langs", targetLangs);

        String responseBody;
        try {
            responseBody = restClient.post().uri("/translate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(String.class);
        } catch (RestClientResponseException e) {
            throw toException(e.getResponseBodyAsString(), e.getStatusCode().value());
        } catch (ResourceAccessException e) { // 연결 실패·타임아웃
            // e.getMessage()만으로는 원인이 "null"로 찍힐 때가 있어서, 진짜 원인 예외의 이름까지 남긴다
            Throwable cause = e.getMostSpecificCause();
            throw new TranslationException("AI_TIMEOUT",
                    "AI 서버 연결 실패: " + cause.getClass().getSimpleName() + " " + cause.getMessage(), true);
        }
        return parse(responseBody);
    }

    private TranslationResult parse(String responseBody) {
        try {
            JsonNode root = jsonMapper.readTree(responseBody);
            if (root.has("error")) throw toException(responseBody, 200);

            Map<String, TranslationResult.Item> items = new HashMap<>();
            JsonNode translations = root.path("translations");
            for (String lang : translations.propertyNames()) {
                JsonNode node = translations.get(lang);
                List<TranslationResult.Note> notes = node.hasNonNull("notes")
                        ? jsonMapper.convertValue(node.get("notes"),
                            jsonMapper.getTypeFactory().constructCollectionType(List.class, TranslationResult.Note.class))
                        : List.of();
                items.put(lang, new TranslationResult.Item(
                        node.hasNonNull("title") ? node.get("title").asString() : null,
                        node.path("body").asString(), notes));
            }
            String sourceLang = root.path("source_lang").asString();
            if (sourceLang == null || sourceLang.isBlank()) throw new TranslationException("AI_BAD_OUTPUT", "source_lang 없음", true);
            return new TranslationResult(sourceLang, items);
        } catch (TranslationException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new TranslationException("AI_BAD_OUTPUT", "AI 응답을 읽을 수 없습니다.", true);
        }
    }

    private TranslationException toException(String body, int httpStatus) {
        try {
            JsonNode error = jsonMapper.readTree(body).path("error");
            return new TranslationException(error.path("code").asString("AI_BAD_OUTPUT"),
                    error.path("message").asString(""), error.path("retryable").asBoolean(httpStatus >= 500));
        } catch (RuntimeException e) {
            return new TranslationException("AI_BAD_OUTPUT", "HTTP " + httpStatus, true);
        }
    }
}
