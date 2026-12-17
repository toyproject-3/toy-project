-- 이미 운영 중인 DB(EC2)에 알림 설정·댓글/좋아요 알림을 추가하는 변경 (2026-12-18)
-- 새로 만드는 DB는 schema.sql에 이미 반영되어 있어서 이 파일을 실행할 필요가 없어요.
-- 실행: backend 컨테이너를 새로 띄우기 "전에" 한 번만 (JPA가 시작할 때 테이블 모양을 검사하기 때문)
USE sungshin_guide;

-- 1) 사용자 알림 설정 (기본값: 켜짐)
ALTER TABLE users
  ADD COLUMN notify_answer       BOOLEAN NOT NULL DEFAULT TRUE AFTER language,
  ADD COLUMN notify_comment_like BOOLEAN NOT NULL DEFAULT TRUE AFTER notify_answer;

-- 2) 알림 종류·알림을 만든 사람. 질문 좋아요 알림은 답변이 없어서 answer_id를 NULL 허용
ALTER TABLE notification
  ADD COLUMN type     VARCHAR(20) NOT NULL DEFAULT 'ANSWER' AFTER recipient_id,
  ADD COLUMN actor_id BIGINT NULL AFTER type,
  MODIFY COLUMN answer_id BIGINT NULL,
  ADD CONSTRAINT chk_notification_type CHECK (type IN ('ANSWER', 'COMMENT', 'QUESTION_LIKE', 'ANSWER_LIKE')),
  ADD CONSTRAINT fk_notification_actor FOREIGN KEY (actor_id) REFERENCES users (user_id);

-- 3) 기존 답변 알림의 actor = 답변 작성자
UPDATE notification n JOIN answer a ON n.answer_id = a.answer_id
   SET n.actor_id = a.user_id
 WHERE n.actor_id IS NULL;
