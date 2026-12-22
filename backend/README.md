# 수룡이랑 (Suryong-irang) — Backend

성신여대 유학생과 재학생을 잇는 **다국어 Q&A·캠퍼스 가이드** 서비스의 백엔드입니다.
유학생이 모국어로 질문하면 AI가 번역해 재학생에게 보여주고, 재학생의 한국어 답변은 다시 유학생의 언어로 번역됩니다.

> **담당**: 김수빈 (Backend) — API 설계·구현, DB 설계, AI 서버 연동, AWS 배포
> **협업**: FE(React)와 REST API로 연동 · AI 파트의 번역/챗봇 함수를 HTTP 서버(`ai/server.py`)로 감싸 BE가 호출

## 아키텍처

```
                        ┌───────────────────── EC2 (Ubuntu) · Docker Compose ─────────────────────┐
FE (Vercel) ── HTTPS ──▶ caddy (:443, 인증서 자동) ──▶ backend (Spring Boot) ──▶ mysql (MySQL 8)   │
                        │                                    │                                     │
                        │                                    └──▶ ai (FastAPI) ──────────────────────▶ Gemini API
                        └─────────────────────────────────────────────────────────────────────────┘
```

- FE는 BE API만 호출하고, AI(Gemini)는 BE를 거쳐서만 호출됩니다 → API 키가 브라우저에 노출되지 않음
- AWS EC2 한 대에 Docker Compose로 4개 컨테이너 운영, Caddy가 Let's Encrypt 인증서를 자동 발급·갱신
- 자세한 배포 방법: [docs/DEPLOY.md](./docs/DEPLOY.md)

## 문서

| 문서 | 내용 |
|---|---|
| [docs/API.md](./docs/API.md) | API 31개 한눈에 보기 + API별 요청·응답·실패 |
| [docs/ERROR_CODES.md](./docs/ERROR_CODES.md) | 공통 응답 형식, 정책, 오류 코드 전체 |
| [docs/DB.md](./docs/DB.md) | ERD, 테이블 설명, 설계 이유 |
| [docs/DEPLOY.md](./docs/DEPLOY.md) | 배포 구성(EC2 + Docker Compose + HTTPS), DB 마이그레이션, 환경변수, 트러블슈팅 |

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 4.2, Spring Data JPA (Hibernate 7), Bean Validation |
| Database | MySQL 8 |
| Auth | Google 로그인 (ID 토큰 검증) + 자체 JWT (HS256, 7일) |
| API 문서 | springdoc-openapi (Swagger UI) |
| AI 연동 | AI 서버 HTTP 호출 (번역 `POST /translate`, 챗봇 `POST /chat`) · Gemini |
| 배포 | AWS EC2, Docker Compose, Caddy (HTTPS) |

## 주요 기능

- **로그인·온보딩**: Google 로그인, 최초 1회 역할(유학생/재학생)·언어(ko/en/zh/mn) 설정
- **Q&A**: 질문 목록·검색(원문 + 번역문 검색, 답변 미리보기), 상세, 작성, 답변, 채택, 댓글, 좋아요, 본인 질문·답변 수정/삭제
- **자동 번역**: 질문·답변·댓글을 4개 언어로 번역해 저장하고, 보는 사람 언어로 내려줌 (문화 설명 notes 포함)
- **알림**: 내 질문에 답변, 내 답변에 댓글, 내 글에 좋아요가 달리면 알림 (안 읽은 개수 + 최신 알림). 수강신청 D-day 알림(7일 전·1일 전·당일). 종류별로 켜고 끄는 알림 설정
- **홈·마이페이지**: 답변을 기다리는 질문, 인기 질문 TOP 3, 내 질문·내 답변
- **AI 챗봇 중계**: 수룡이 챗봇 메시지 전달, 대화 기록 저장

## API 목록 (31개)

| # | Method | URL | 설명 |
|---|---|---|---|
| 01 | POST | `/api/auth/google` | Google 로그인 |
| 02 | POST | `/api/auth/dev-login` | 개발용 로그인 |
| 03 | GET | `/api/users/me` | 내 정보 |
| 04 | PATCH | `/api/users/me/onboarding` | 역할·언어 최초 설정 |
| 05 | PATCH | `/api/users/me/language` | 언어 변경 |
| 05-1 | GET | `/api/users/me/notification-settings` | 알림 설정 조회 |
| 05-2 | PATCH | `/api/users/me/notification-settings` | 알림 설정 변경 |
| 06 | GET | `/api/questions` | 질문 목록·검색 |
| 07 | GET | `/api/questions/{questionId}` | 질문 상세 + 답변 |
| 08 | POST | `/api/questions` | 질문 작성 (유학생) |
| 09 | GET | `/api/questions/unanswered` | 답변을 기다리는 질문 |
| 10 | GET | `/api/questions/popular` | 인기 질문 TOP 3 |
| 11 | POST | `/api/questions/{questionId}/answers` | 답변 작성 (재학생) |
| 12 | POST | `/api/questions/{questionId}/accept` | 답변 채택 |
| 10-1 | PATCH | `/api/questions/{questionId}` | 질문 수정 (답변 달리기 전) |
| 10-2 | DELETE | `/api/questions/{questionId}` | 질문 삭제 (답변 달리기 전) |
| 11-1 | PATCH | `/api/answers/{answerId}` | 답변 수정 (채택 전) |
| 11-2 | DELETE | `/api/answers/{answerId}` | 답변 삭제 (채택 전) |
| 13 | GET | `/api/answers/{answerId}/comments` | 댓글 목록 |
| 14 | POST | `/api/answers/{answerId}/comments` | 댓글 작성 |
| 15·16 | POST·DELETE | `/api/questions/{questionId}/like` | 질문 좋아요·취소 |
| 17·18 | POST·DELETE | `/api/answers/{answerId}/like` | 답변 좋아요·취소 |
| 19 | GET | `/api/notifications` | 알림 목록 |
| 20 | GET | `/api/notifications/unread-count` | 안 읽은 알림 개수 |
| 21 | PATCH | `/api/notifications/{notificationId}/read` | 알림 읽음 |
| 22 | GET | `/api/users/me/questions` | 내 질문 |
| 23 | GET | `/api/users/me/answers` | 내 답변 |
| 24 | POST | `/api/translations/preview` | 번역 미리보기 |
| 25 | POST | `/api/chatbot/messages` | 수룡이 챗봇 |

상세 명세: [docs/API.md](./docs/API.md) / 실행 중인 서버의 `/swagger-ui/index.html`

## 설계 포인트

### 1. 번역 흐름 — AI 호출은 트랜잭션 밖에서
- **질문**: AI 번역(최대 10초)을 먼저 하고, 질문 + 번역 4개를 **한 트랜잭션**으로 저장. 번역 미리보기 결과가 있으면 재사용해 AI를 다시 부르지 않음.
- **답변·댓글**: 답변 + 질문자 알림을 한 트랜잭션으로 저장하고 바로 응답(`pending`). 커밋 후(`@TransactionalEventListener(AFTER_COMMIT)`) 별도 스레드(`@Async`)에서 번역.
- **실패 대비**: 번역이 실패해도 원문은 저장되고(`failed`), 스케줄러가 1분마다 최대 3번 재시도.
- **번역 중 수정**: AI가 번역하는 몇 초 사이에 글이 수정되면, 번역 결과를 저장하기 직전에 원문을 다시 확인해 옛 번역은 버림 (옛 번역이 새 글을 덮어쓰지 않게).
- AI 호출을 트랜잭션 밖에 두어, AI를 기다리는 동안 DB 연결을 붙잡지 않도록 했습니다.

### 2. 동시성 — 같은 요청이 동시에 와도 결과가 꼬이지 않게
| 상황 | 방법 |
|---|---|
| 조회수 | `view_count = view_count + 1` (DB가 한 번에 계산) |
| 하루 1회 조회수 | `question_view` UNIQUE(질문, 사용자, 날짜) + `INSERT IGNORE` |
| 답변 채택 | `UPDATE ... WHERE accepted_answer_id IS NULL` → 0건이면 409 |
| 온보딩 1회 | `UPDATE ... WHERE role IS NULL` |
| 좋아요 중복 | 사전 확인 + DB UNIQUE 제약 (동시 8건 요청 → 1건만 성공 확인) |
| D-day 알림 중복 | UNIQUE(받는 사람, 날짜, 남은 날, 일정) + `INSERT IGNORE` → 스케줄러가 여러 번 돌거나 서버가 재시작돼도 1번만 |

### 3. 알림
- 답변·댓글·좋아요·수강신청 D-day 알림을 `type`으로 구분, 종류별로 켜고 끄는 설정 (끈 종류는 아예 만들지 않음)
- 내가 한 일은 알림 없음, 좋아요를 취소하면 그 알림도 삭제
- D-day 알림은 알림 켠 사용자 전원에게 **쿼리 한 번**(`INSERT ... SELECT`)으로 생성 → 사용자 수만큼 INSERT를 반복하지 않음
- FE는 30초마다 안 읽은 개수를 조회(폴링)

### 4. 수정·삭제
- 질문은 답변이 달리기 전, 답변은 채택 전까지만 본인이 수정·삭제 (이미 답을 받은 글이 바뀌지 않게)
- 수정하면 다시 번역, 삭제하면 번역·좋아요·댓글·알림·조회 기록을 **한 트랜잭션**에서 함께 정리

### 5. 기타
- 목록 조회 시 좋아요·답변 수를 id 목록으로 한 번에 집계해 N+1 쿼리 방지
- 번역 미리보기 1인당 분당 5회, 챗봇 분당 10회 호출 제한
- 공통 응답 형식 `{ success, message, data }` / 실패 `{ success, code, message }`
- AI 클라이언트를 인터페이스로 분리해 AI 서버 없이도 mock으로 개발·연동 가능

## DB

테이블 9개: `users`, `question`, `answer`, `comment`, `translation`, `likes`, `question_view`, `notification`, `chat_log`
스키마: [`schema.sql`](./schema.sql) · ERD와 설계 이유: [docs/DB.md](./docs/DB.md)
운영 중인 DB 변경: [`migrations/`](./migrations) (V2 알림 설정, V3 D-day 알림)

## 프로젝트 구조

```
src/main/java/com/sungshin/guide
├── global/          공통 (응답 형식, 예외 처리, JWT 인증, CORS·Swagger 설정)
└── domain/
    ├── auth/        로그인
    ├── user/        내 정보·온보딩·마이페이지
    ├── question/    질문·채택 (+ 응답 조립 QnaAssembler)
    ├── answer/      답변
    ├── comment/     댓글
    ├── like/        좋아요
    ├── notification/ 알림
    ├── translation/ 번역 미리보기·저장·재시도, AI 번역 클라이언트
    └── chatbot/     챗봇 중계
```

## 로컬 실행

1. MySQL 8에서 `schema.sql` 실행 (DB `sungshin_guide`와 테이블 9개 생성)
2. 환경변수 `DB_PASSWORD` 설정 후 실행
   ```bash
   ./gradlew bootRun
   ```
3. http://localhost:8080/swagger-ui/index.html 접속 → `02 개발용 로그인`으로 토큰 발급 → Authorize

### AI와 같이 실행 (실제 번역·챗봇)

AI 함수(번역 `translate_content`, 챗봇 `chat_answer`)는 파이썬이라 `ai/server.py`가 HTTP로 열어 줍니다.

```bash
cd ai
pip install -r requirements.txt -r chatbot/requirements.txt
uvicorn server:app --port 8000     # ai/.env의 GEMINI 키 사용 (AI_MOCK=true면 키 없이 가짜 응답)
```
그 다음 BE를 `AI_MODE=http`로 실행합니다. AI 서버는 외부에 열지 않고 BE만 호출합니다.

### 환경변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/sungshin_guide...` | DB 주소 |
| `DB_USERNAME` | `root` | DB 사용자 |
| `DB_PASSWORD` | (필수) | DB 비밀번호 |
| `JWT_SECRET` | 개발용 값 | JWT 서명 키 (32자 이상, 배포 시 필수 변경) |
| `GOOGLE_CLIENT_ID` | 없음 | Google OAuth Client ID (FE와 동일) |
| `DEV_LOGIN_ENABLED` | `true` | 개발용 로그인 사용 여부 |
| `CORS_ORIGINS` | `http://localhost:5173` | 허용할 FE 주소 (쉼표 구분) |
| `AI_MODE` | `mock` | `mock` 가짜 응답 / `http` AI 서버 호출 |
| `AI_BASE_URL` | `http://localhost:8000` | AI 서버 주소 |
| `SHOW_SQL` | `true` | SQL 로그 출력 |
| `DDAY_SCHEDULES` | 없음 (`application.yml` 기본 일정) | 수강신청 D-day 일정 `날짜=이름,날짜=이름` (시연용으로 덮어쓰기) |
| `API_DOMAIN` | 없음 | HTTPS 도메인, Caddy가 사용 (docker-compose 전용) |
