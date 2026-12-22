package com.sungshin.guide.domain.translation.client;

import java.util.List;

/**
 * AI 번역 호출 창구. 구현체 두 개 중 설정(app.ai.mode)으로 하나를 쓴다.
 *  - mock : AI 서버 없이 가짜 번역 (FE 연동·개발용)
 *  - http : 은재님 AI 서버를 HTTP로 호출
 * 인터페이스로 나눠두면 AI가 완성돼도 서비스 코드는 고칠 필요가 없다.
 */
public interface TranslationClient {

    /**
     * @param type        question | answer | comment
     * @param title       질문 제목 (답변·댓글은 null)
     * @param targetLangs 번역할 언어들
     * @throws TranslationException AI가 실패한 경우
     */
    TranslationResult translate(String type, String category, String title, String body, List<String> targetLangs);
}
