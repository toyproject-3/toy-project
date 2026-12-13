package com.sungshin.guide.domain.translation;

import com.sungshin.guide.domain.translation.client.TranslationClient;
import com.sungshin.guide.domain.translation.client.TranslationException;
import com.sungshin.guide.domain.translation.client.TranslationResult;
import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.translation.dto.PreviewRequest;
import com.sungshin.guide.domain.translation.dto.PreviewResponse;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.common.RateLimiter;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 번역 미리보기 (DB 저장 X).
 * 결과를 10분 동안 메모리에 보관했다가, 같은 사람이 같은 내용으로 질문을 등록하면 다시 쓴다
 * → 등록할 때 AI를 또 부르지 않아서 빠르고, 미리 본 번역과 저장된 번역이 같다.
 * DB를 안 쓰니 @Transactional도 없다.
 */
@Service
@RequiredArgsConstructor
public class TranslationPreviewService {

    private static final long CACHE_MILLIS = 10 * 60 * 1000L;

    private final TranslationClient translationClient;
    private final RateLimiter rateLimiter;
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(TranslationResult result, long expiresAt) {}

    public PreviewResponse preview(Long userId, PreviewRequest request) {
        rateLimiter.check("preview:" + userId, 5, 60); // 1인당 분당 5회

        TranslationResult result;
        try {
            result = translationClient.translate("question", request.category(), request.title(), request.body(), Codes.LANGUAGES);
        } catch (TranslationException e) {
            throw toBusinessException(e, true);
        }
        removeExpired();
        cache.put(key(userId, request.category(), request.title(), request.body()),
                new Cached(result, System.currentTimeMillis() + CACHE_MILLIS));

        String target = request.targetLanguage() == null ? "ko" : request.targetLanguage();
        if (target.equals(result.sourceLang())) {
            return new PreviewResponse(result.sourceLang(), Codes.STATUS_SAME_LANGUAGE, null);
        }
        TranslationResult.Item item = result.translations().get(target);
        if (item == null) {
            throw new BusinessException(ErrorCode.TRANSLATION_FAILED, ErrorCode.TRANSLATION_FAILED.defaultMessage(), true);
        }
        return new PreviewResponse(result.sourceLang(), Codes.STATUS_TRANSLATED,
                new ContentText(item.title(), item.body(), item.notes() == null ? java.util.List.of() : item.notes()));
    }

    /** 질문 등록 때 호출: 10분 안에 같은 내용으로 미리보기 했으면 그 결과를 꺼낸다 (한 번 쓰면 삭제) */
    public TranslationResult takeCached(Long userId, String category, String title, String body) {
        Cached cached = cache.remove(key(userId, category, title, body));
        if (cached == null || cached.expiresAt() < System.currentTimeMillis()) return null;
        return cached.result();
    }

    /**
     * AI 오류 → 우리 API 오류로 바꾸기
     *  AI_BLOCKED    → 400 CONTENT_BLOCKED
     *  INVALID_INPUT → 400 INVALID_INPUT
     *  나머지        → 502 TRANSLATION_FAILED (retryable)
     */
    public static BusinessException toBusinessException(TranslationException e, boolean retryable) {
        if (e.isBlocked()) return new BusinessException(ErrorCode.CONTENT_BLOCKED);
        if ("INVALID_INPUT".equals(e.getCode())) return new BusinessException(ErrorCode.INVALID_INPUT);
        return new BusinessException(ErrorCode.TRANSLATION_FAILED, ErrorCode.TRANSLATION_FAILED.defaultMessage(), retryable);
    }

    private void removeExpired() {
        long now = System.currentTimeMillis();
        cache.entrySet().removeIf(entry -> entry.getValue().expiresAt() < now);
    }

    private String key(Long userId, String category, String title, String body) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest((category + "\n" + title + "\n" + body).getBytes(StandardCharsets.UTF_8));
            return userId + ":" + HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
