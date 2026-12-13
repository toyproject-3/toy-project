package com.sungshin.guide.domain.translation;

/**
 * "답변/댓글이 저장됐다" 이벤트. 저장 트랜잭션이 커밋된 뒤 TranslationWorker가 받아서 번역한다.
 * @param targetType Translation.ANSWER 또는 Translation.COMMENT
 */
public record ContentCreatedEvent(String targetType, Long targetId) {
}
