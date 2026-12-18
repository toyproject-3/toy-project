package com.sungshin.guide.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * @EnableAsync      : @Async 메서드를 별도 스레드에서 실행 (답변·댓글 번역을 응답과 분리)
 * @EnableScheduling : @Scheduled 메서드를 주기적으로 실행 (번역 실패 재시도)
 */
@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {
}
