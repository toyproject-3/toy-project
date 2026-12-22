-- 시연 전 DB 비우기: 테이블 구조는 그대로 두고 데이터만 전부 삭제 (되돌릴 수 없음!)
-- 실행: sudo docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' < backend/scripts/reset_demo.sql
USE sungshin_guide;
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notification;
TRUNCATE TABLE likes;
TRUNCATE TABLE question_view;
TRUNCATE TABLE translation;
TRUNCATE TABLE comment;
TRUNCATE TABLE answer;
TRUNCATE TABLE question;
TRUNCATE TABLE chat_log;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;
