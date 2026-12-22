-- V3: 수강신청 D-day 알림 (V2 다음에 실행)
-- 실행: sudo docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' < backend/migrations/V3__dday_notification.sql
USE sungshin_guide;

-- 알림 설정에 D-day 토글 추가 (기본 켜짐)
ALTER TABLE users
  ADD COLUMN notify_dday BOOLEAN NOT NULL DEFAULT TRUE AFTER notify_comment_like;

-- D-day 알림은 질문이 없으므로 question_id를 NULL 허용, 일정 정보 컬럼 추가
ALTER TABLE notification DROP CONSTRAINT chk_notification_type;

ALTER TABLE notification
  MODIFY COLUMN question_id BIGINT NULL,
  ADD COLUMN dday_name VARCHAR(50) NULL AFTER answer_id,
  ADD COLUMN dday_date DATE NULL AFTER dday_name,
  ADD COLUMN days_left INT NULL AFTER dday_date,
  ADD CONSTRAINT chk_notification_type CHECK (type IN ('ANSWER','COMMENT','QUESTION_LIKE','ANSWER_LIKE','DDAY')),
  -- 같은 사람에게 같은 D-day 알림이 두 번 생기지 않게 (다른 알림은 이 컬럼들이 NULL이라 영향 없음)
  ADD UNIQUE KEY uk_notification_dday (recipient_id, dday_date, days_left, dday_name);
