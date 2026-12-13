package com.sungshin.guide.global.common;

import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * 아주 단순한 요청 횟수 제한 (서버 메모리 사용, 서버 1대 기준).
 * 예) check("preview:3", 5, 60) → 3번 사용자가 60초 안에 5번 넘게 부르면 429
 * AI 호출은 비용·한도가 있어서 번역 미리보기·챗봇에 건다.
 */
@Component
public class RateLimiter {

    private final Map<String, Deque<Long>> history = new ConcurrentHashMap<>();

    public void check(String key, int maxRequests, int windowSeconds) {
        long now = System.currentTimeMillis();
        long from = now - windowSeconds * 1000L;
        Deque<Long> times = history.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() < from) times.pollFirst();
            if (times.size() >= maxRequests) {
                throw new BusinessException(ErrorCode.TOO_MANY_REQUESTS);
            }
            times.addLast(now);
        }
    }
}
