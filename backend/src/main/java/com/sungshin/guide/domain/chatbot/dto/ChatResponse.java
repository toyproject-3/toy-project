package com.sungshin.guide.domain.chatbot.dto;

import java.util.List;

/**
 * BE → FE 챗봇 응답 (= AI chat_answer 결과 형식 그대로).
 *  status : answered(답변함) | not_found(모르는 질문 → "QnA에 물어보세요" 안내 문구가 answer에 들어 있음)
 *  lang   : 실제 답변 언어 (zh/mn 요청은 현재 en으로 답함)
 *  sources: 근거 앱 페이지. type="app_page", page = library_rules 같은 페이지 id → FE가 해당 화면 링크로 연결
 */
public record ChatResponse(String status, String lang, String answer, List<Source> sources) {
    public record Source(String type, String page) {}
}
