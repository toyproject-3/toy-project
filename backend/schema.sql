-- 성신 가이드 DB 스키마 (MySQL 8)
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS sungshin_guide DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sungshin_guide;

CREATE TABLE users (
  user_id     BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  google_sub  VARCHAR(255) NOT NULL UNIQUE,
  email       VARCHAR(255) NOT NULL UNIQUE,
  name        VARCHAR(50)  NOT NULL,
  role        VARCHAR(20)  NULL CHECK (role IN ('exchange', 'local')),
  language    VARCHAR(5)   NULL CHECK (language IN ('ko', 'en', 'zh', 'mn')),
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE question (
  question_id         BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id             BIGINT        NOT NULL,
  category            VARCHAR(30)   NOT NULL CHECK (category IN ('학사', '생활', '수강신청')),
  source_language     VARCHAR(5)    NOT NULL,
  title               VARCHAR(100)  NOT NULL,
  body                VARCHAR(1000) NOT NULL,
  view_count          INT           NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  accepted_answer_id  BIGINT        NULL,
  translation_status  VARCHAR(20)   NOT NULL CHECK (translation_status IN ('translated', 'failed')),
  translation_retry_count INT       NOT NULL DEFAULT 0,
  created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_question_created (created_at),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE answer (
  answer_id           BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question_id         BIGINT        NOT NULL,
  user_id             BIGINT        NOT NULL,
  source_language     VARCHAR(5)    NOT NULL,
  body                VARCHAR(1000) NOT NULL,
  translation_status  VARCHAR(20)   NOT NULL DEFAULT 'pending' CHECK (translation_status IN ('pending', 'translated', 'failed')),
  translation_retry_count INT       NOT NULL DEFAULT 0,
  created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (question_id) REFERENCES question (question_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);

-- question ↔ answer 서로 참조하므로 answer 생성 후 추가
ALTER TABLE question
  ADD CONSTRAINT fk_question_accepted_answer FOREIGN KEY (accepted_answer_id) REFERENCES answer (answer_id);

CREATE TABLE comment (
  comment_id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  answer_id           BIGINT       NOT NULL,
  user_id             BIGINT       NOT NULL,
  source_language     VARCHAR(5)   NOT NULL,
  body                VARCHAR(300) NOT NULL,
  translation_status  VARCHAR(20)  NOT NULL DEFAULT 'pending' CHECK (translation_status IN ('pending', 'translated', 'failed')),
  translation_retry_count INT      NOT NULL DEFAULT 0,
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (answer_id) REFERENCES answer (answer_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE translation (
  translation_id  BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  target_type     VARCHAR(20)  NOT NULL CHECK (target_type IN ('QUESTION', 'ANSWER', 'COMMENT')),
  target_id       BIGINT       NOT NULL,
  language        VARCHAR(5)   NOT NULL,
  title           VARCHAR(300) NULL,
  body            TEXT         NOT NULL,
  notes           JSON         NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_translation (target_type, target_id, language)
);

CREATE TABLE likes (
  like_id      BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id      BIGINT      NOT NULL,
  target_type  VARCHAR(20) NOT NULL CHECK (target_type IN ('QUESTION', 'ANSWER')),
  target_id    BIGINT      NOT NULL,
  created_at   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_like (user_id, target_type, target_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE question_view (
  view_id      BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question_id  BIGINT NOT NULL,
  user_id      BIGINT NOT NULL,
  view_date    DATE   NOT NULL,
  UNIQUE KEY uk_view (question_id, user_id, view_date),
  FOREIGN KEY (question_id) REFERENCES question (question_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE notification (
  notification_id  BIGINT   NOT NULL AUTO_INCREMENT PRIMARY KEY,
  recipient_id     BIGINT   NOT NULL,
  question_id      BIGINT   NOT NULL,
  answer_id        BIGINT   NOT NULL,
  is_read          BOOLEAN  NOT NULL DEFAULT FALSE,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notification_recipient (recipient_id, is_read),
  FOREIGN KEY (recipient_id) REFERENCES users (user_id),
  FOREIGN KEY (question_id) REFERENCES question (question_id),
  FOREIGN KEY (answer_id) REFERENCES answer (answer_id)
);

CREATE TABLE chat_log (
  chat_id      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id      BIGINT       NOT NULL,
  message      VARCHAR(500) NOT NULL,
  language     VARCHAR(5)   NOT NULL CHECK (language IN ('ko', 'en', 'zh', 'mn')),
  reply        TEXT         NULL,
  status       VARCHAR(20)  NOT NULL CHECK (status IN ('answered', 'no_answer', 'failed')),
  sources      JSON         NULL,
  response_ms  INT          NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chat_user (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users (user_id)
);
