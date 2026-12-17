# DB 설계

MySQL 8 · 테이블 9개 · 스키마 파일: [`../schema.sql`](../schema.sql)
JPA는 `ddl-auto: validate`라서 테이블은 **schema.sql로만** 만들고, 서버는 시작할 때 엔티티와 테이블이 맞는지만 검사합니다.

## ERD

```mermaid
erDiagram
    users ||--o{ question : "작성"
    users ||--o{ answer : "작성"
    users ||--o{ comment : "작성"
    users ||--o{ likes : "누름"
    users ||--o{ question_view : "조회"
    users ||--o{ notification : "받음"
    users ||--o{ chat_log : "대화"
    question ||--o{ answer : "답변"
    question |o--o| answer : "채택 답변"
    answer ||--o{ comment : "댓글"
    question ||--o{ question_view : ""
    question ||--o{ notification : ""
    answer ||--o{ notification : ""

    users {
        BIGINT user_id PK
        VARCHAR google_sub UK "구글 계정 고유 ID"
        VARCHAR email UK
        VARCHAR name
        VARCHAR role "exchange | local (최초 1회)"
        VARCHAR language "ko | en | zh | mn"
        BOOLEAN notify_answer "답변 알림 켜기"
        BOOLEAN notify_comment_like "댓글·좋아요 알림 켜기"
        BOOLEAN notify_dday "수강신청 D-day 알림 켜기"
        DATETIME created_at
        DATETIME updated_at
    }
    question {
        BIGINT question_id PK
        BIGINT user_id FK
        VARCHAR category "학사 | 생활 | 수강신청"
        VARCHAR source_language "원문 언어 (AI 감지)"
        VARCHAR title "100자"
        VARCHAR body "1000자"
        INT view_count
        BIGINT accepted_answer_id FK "NULL = 미채택"
        VARCHAR translation_status "translated | failed"
        INT translation_retry_count
        DATETIME created_at
    }
    answer {
        BIGINT answer_id PK
        BIGINT question_id FK
        BIGINT user_id FK
        VARCHAR source_language
        VARCHAR body "1000자"
        VARCHAR translation_status "pending | translated | failed"
        INT translation_retry_count
        DATETIME created_at
    }
    comment {
        BIGINT comment_id PK
        BIGINT answer_id FK
        BIGINT user_id FK
        VARCHAR source_language
        VARCHAR body "300자"
        VARCHAR translation_status "pending | translated | failed"
        INT translation_retry_count
        DATETIME created_at
    }
    translation {
        BIGINT translation_id PK
        VARCHAR target_type "QUESTION | ANSWER | COMMENT"
        BIGINT target_id
        VARCHAR language
        VARCHAR title
        TEXT body
        JSON notes "용어 설명"
        DATETIME created_at
    }
    likes {
        BIGINT like_id PK
        BIGINT user_id FK
        VARCHAR target_type "QUESTION | ANSWER"
        BIGINT target_id
        DATETIME created_at
    }
    question_view {
        BIGINT view_id PK
        BIGINT question_id FK
        BIGINT user_id FK
        DATE view_date
    }
    notification {
        BIGINT notification_id PK
        BIGINT recipient_id FK
        VARCHAR type "ANSWER | COMMENT | QUESTION_LIKE | ANSWER_LIKE | DDAY"
        BIGINT actor_id FK "알림을 만든 사람"
        BIGINT question_id FK "DDAY는 NULL"
        BIGINT answer_id FK "QUESTION_LIKE·DDAY는 NULL"
        VARCHAR dday_name "DDAY: 일정 이름"
        DATE dday_date "DDAY: 일정 날짜"
        INT days_left "DDAY: 남은 날"
        BOOLEAN is_read
        DATETIME created_at
    }
    chat_log {
        BIGINT chat_id PK
        BIGINT user_id FK
        VARCHAR message
        VARCHAR language
        TEXT reply
        VARCHAR status "answered | no_answer | failed"
        JSON sources
        INT response_ms
        DATETIME created_at
    }
```

`translation`과 `likes`는 여러 테이블의 글을 가리켜서(`target_type` + `target_id`) DB 외래키 대신 애플리케이션에서 관계를 관리합니다.

## 테이블 설명

| 테이블 | 역할 | 핵심 제약 |
|---|---|---|
| `users` | 사용자. 구글 로그인 시 생성 | `google_sub`, `email` UNIQUE. `role`·`language`는 온보딩 전 NULL |
| `question` | 질문 (유학생만 작성) | `accepted_answer_id` → 채택된 답변 (1개, 변경 불가) |
| `answer` | 답변 (재학생만 작성) | 작성 직후 `pending`, 번역되면 `translated` |
| `comment` | 답변에 달리는 댓글 | 300자 |
| `translation` | 글 1개당 언어별 번역 (최대 4행) | UNIQUE(`target_type`, `target_id`, `language`) |
| `likes` | 질문·답변 좋아요 | UNIQUE(`user_id`, `target_type`, `target_id`) |
| `question_view` | "하루 1회" 조회수 기록 | UNIQUE(`question_id`, `user_id`, `view_date`) |
| `notification` | 답변·댓글·좋아요·D-day 알림 (`type`으로 구분, `actor_id` = 알림을 만든 사람) | UNIQUE(`recipient_id`, `dday_date`, `days_left`, `dday_name`) → D-day 알림 중복 방지 | INDEX(`recipient_id`, `is_read`) → 안 읽은 개수 빠르게 |
| `chat_log` | 챗봇 대화 기록 (실패 포함) | INDEX(`user_id`, `created_at`) |

## 설계 이유

### 1. 번역을 별도 테이블(`translation`)로 분리
- 원문은 `question`/`answer`/`comment`에, 번역문은 `translation`에 언어별 1행씩 저장합니다.
- 조회할 때 `?lang=en`이면 해당 언어 1행만 붙여서 반환 → 언어가 늘어도 테이블 구조를 바꿀 필요가 없습니다.
- 번역은 **글을 쓸 때 한 번만** AI로 만들고 저장합니다. 조회할 때마다 AI를 부르지 않아서 빠르고, Gemini 무료 한도를 아낄 수 있습니다.
- 검색은 원문과 번역문을 함께 찾아서, 다른 언어로 쓴 질문도 검색됩니다.

### 2. 번역 상태와 재시도 횟수를 글 테이블에 저장
- `translation_status`: `pending`(답변·댓글 작성 직후) → `translated` / `failed`
- `translation_retry_count`: 실패하면 스케줄러가 1분마다 최대 3번 재시도. 이 값으로 무한 재시도를 막습니다.
- 질문은 저장 전에 번역하므로 `pending`이 없습니다.

### 3. 동시 요청에도 값이 꼬이지 않게 DB 제약을 활용
| 상황 | 방법 |
|---|---|
| 좋아요 중복 | `likes` UNIQUE → 동시에 두 번 눌러도 1건만 저장, 나머지는 409 |
| 조회수 하루 1회 | `question_view` UNIQUE + `INSERT IGNORE` → 처음 1번만 `view_count + 1` |
| 조회수 증가 | `UPDATE ... SET view_count = view_count + 1` (읽고 더해서 쓰는 방식 X) |
| 답변 채택 1회 | `UPDATE ... WHERE accepted_answer_id IS NULL` → 영향받은 행이 0이면 이미 채택됨(409) |
| 온보딩 1회 | `UPDATE users ... WHERE role IS NULL` |

### 4. 값 검사는 DB에서도 한 번 더 (`CHECK`)
`role`, `language`, `category`, `translation_status`, `status` 같은 값은 애플리케이션에서 검사하고, DB `CHECK` 제약으로도 한 번 더 막아서 잘못된 값이 저장되지 않게 했습니다.

### 5. 문자셋과 시간
- `utf8mb4`: 한국어·중국어·몽골어(키릴 문자)·이모지까지 저장
- 시간은 `Asia/Seoul` 기준으로 저장·응답 (서버가 해외 리전이어도 동일)
