package com.sungshin.guide.domain.chatbot;

import com.sungshin.guide.domain.chatbot.client.ChatbotClient;
import com.sungshin.guide.domain.chatbot.client.ChatbotClient.ChatbotAiException;
import com.sungshin.guide.domain.chatbot.dto.ChatRequest;
import com.sungshin.guide.domain.chatbot.dto.ChatResponse;
import com.sungshin.guide.global.common.RateLimiter;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

/**
 * 챗봇 중계. @Transactional을 걸지 않은 이유:
 *  - AI 호출(수 초)을 트랜잭션 안에 넣으면 그동안 DB 연결을 붙잡는다
 *  - 대화 기록 저장은 "있으면 좋은 것" → 저장이 실패해도 사용자에게는 답변을 돌려준다
 *
 * AI 결과 → chat_log.status / 응답
 *  answered          → answered  / 200
 *  not_found         → no_answer / 200 (answer에 "QnA에 물어보세요" 안내가 들어 있음)
 *  error(INVALID_INPUT) → failed / 400 INVALID_INPUT
 *  error(그 외)·통신 실패 → failed / 502 CHATBOT_FAILED (retryable은 AI가 준 값)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatbotService {

    private final ChatbotClient chatbotClient;
    private final ChatLogRepository chatLogRepository;
    private final RateLimiter rateLimiter;
    private final JsonMapper jsonMapper;

    public ChatResponse chat(Long userId, ChatRequest request) {
        rateLimiter.check("chat:" + userId, 10, 60); // 1인당 분당 10회 (Gemini 무료: 모델당 분당 15회)

        long start = System.currentTimeMillis();
        ChatResponse result;
        try {
            result = chatbotClient.chat(request);                 // ① AI 호출 (트랜잭션 밖)
        } catch (ChatbotAiException e) {
            log.warn("챗봇 AI 오류: {}", e.getMessage());
            saveLog(userId, request, null, ChatLog.FAILED, null, start); // ② 실패도 기록
            if ("INVALID_INPUT".equals(e.code())) throw new BusinessException(ErrorCode.INVALID_INPUT);
            throw new BusinessException(ErrorCode.CHATBOT_FAILED, ErrorCode.CHATBOT_FAILED.defaultMessage(), e.retryable());
        } catch (RuntimeException e) {                           // 연결 거부, 타임아웃 등
            Throwable cause = org.springframework.core.NestedExceptionUtils.getMostSpecificCause(e);
            log.warn("챗봇 AI 통신 실패: {} / 원인: {} {}", e.getMessage(), cause.getClass().getSimpleName(), cause.getMessage());
            saveLog(userId, request, null, ChatLog.FAILED, null, start);
            throw new BusinessException(ErrorCode.CHATBOT_FAILED, ErrorCode.CHATBOT_FAILED.defaultMessage(), true);
        }

        String status = "answered".equals(result.status()) ? ChatLog.ANSWERED : ChatLog.NO_ANSWER;
        saveLog(userId, request, result.answer(), status, jsonMapper.writeValueAsString(result.sources()), start);
        return result;
    }

    /** 기록 저장 실패는 로그만 남기고 넘어간다 (save 하나라 자체 트랜잭션으로 실행됨) */
    private void saveLog(Long userId, ChatRequest request, String answer, String status, String sources, long start) {
        try {
            chatLogRepository.save(new ChatLog(userId, request.message(), request.language(), answer, status, sources,
                    (int) (System.currentTimeMillis() - start)));
        } catch (RuntimeException e) {
            log.error("챗봇 기록 저장 실패 (응답은 정상 반환)", e);
        }
    }
}
