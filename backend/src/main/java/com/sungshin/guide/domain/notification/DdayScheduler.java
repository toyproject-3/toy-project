package com.sungshin.guide.domain.notification;

import com.sungshin.guide.global.common.TimeUtil;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 수강신청 D-day 알림.
 *
 * 일정은 설정 파일(application.yml의 app.dday)에 적는다. 형식: "날짜=이름,날짜=이름"
 *   예) 2027-02-16=본 수강신청
 * 환경변수 DDAY_SCHEDULES가 있으면 그 값을 쓴다 → 시연 때 오늘 날짜로 바꿔서 바로 보여줄 수 있음.
 *
 * 언제 보내나: 일정 7일 전, 1일 전, 당일 (app.dday.days-before)
 * 언제 확인하나: 서버 시작 직후 1번 + 매일 9시~22시 매 정각
 *   → 여러 번 확인해도 UNIQUE 키 때문에 같은 알림은 한 번만 만들어짐
 *   → 낮에 새로 가입하거나 알림을 켠 사람도 1시간 안에 받음
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DdayScheduler {

    private final NotificationRepository notificationRepository;

    @Value("${app.dday.schedules:}")
    private String schedulesOverride;   // 환경변수 DDAY_SCHEDULES (시연용)

    @Value("${app.dday.default-schedules:}")
    private String defaultSchedules;    // 평소 일정

    @Value("${app.dday.days-before:7,1,0}")
    private List<Integer> daysBefore;

    /** 서버가 뜨자마자 한 번 확인 (시연: 날짜 바꾸고 재시작하면 바로 알림) */
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        safeRun();
    }

    @Scheduled(cron = "${app.dday.cron:0 0 9-22 * * *}", zone = "Asia/Seoul")
    public void hourly() {
        safeRun();
    }

    /** D-day 알림이 실패해도 서버 시작이나 다른 기능에는 영향이 없게 */
    private void safeRun() {
        try {
            run();
        } catch (Exception e) {
            log.warn("D-day 알림 생성 실패: {}", e.getMessage());
        }
    }

    /**
     * 오늘 보내야 할 D-day가 있으면 알림을 만든다.
     * 트랜잭션은 insertDdayForAll(레포지토리)에 걸려 있다.
     * (같은 클래스 안에서 부르는 메서드에 @Transactional을 붙이면 프록시를 거치지 않아 적용되지 않음)
     */
    public int run() {
        LocalDate today = LocalDate.now(TimeUtil.SEOUL);
        int created = 0;
        for (Schedule s : schedules()) {
            long left = ChronoUnit.DAYS.between(today, s.date());
            if (!daysBefore.contains((int) left)) continue;
            int n = notificationRepository.insertDdayForAll(s.name(), s.date(), (int) left, TimeUtil.now());
            if (n > 0) log.info("D-day 알림 {}건 생성: {} D-{}", n, s.name(), left);
            created += n;
        }
        return created;
    }

    /** "2027-02-16=본 수강신청,2027-02-09=관심강좌 담기" → 일정 목록. 잘못 적힌 항목은 로그만 남기고 건너뜀 */
    List<Schedule> schedules() {
        String raw = schedulesOverride != null && !schedulesOverride.isBlank() ? schedulesOverride : defaultSchedules;
        List<Schedule> result = new ArrayList<>();
        if (raw == null) return result;
        for (String item : raw.split(",")) {
            String[] kv = item.split("=", 2);
            if (kv.length != 2 || kv[1].isBlank()) continue;
            try {
                result.add(new Schedule(LocalDate.parse(kv[0].trim()), kv[1].trim()));
            } catch (Exception e) {
                log.warn("D-day 일정 형식 오류(무시): {}", item);
            }
        }
        return result;
    }

    record Schedule(LocalDate date, String name) {
        Schedule {
            if (name.length() > 50) name = name.substring(0, 50); // dday_name 컬럼 길이
        }
    }
}
