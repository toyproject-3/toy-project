package com.sungshin.guide.global.common;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

/** 시간은 한국 시간으로 저장하고, 응답은 "2026-12-06T15:00:00+09:00" 형식으로 내려준다. */
public final class TimeUtil {
    private TimeUtil() {}

    public static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    public static LocalDateTime now() {
        return LocalDateTime.now(SEOUL).withNano(0);
    }

    public static OffsetDateTime toOffset(LocalDateTime time) {
        return time == null ? null : time.atZone(SEOUL).toOffsetDateTime();
    }
}
