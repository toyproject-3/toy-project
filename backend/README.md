# 수룡이랑 (Suryong-irang) — Backend

성신여대 유학생과 재학생을 잇는 **다국어 Q&A·캠퍼스 가이드** 서비스의 백엔드입니다.
유학생이 모국어로 질문하면 AI가 번역해 재학생에게 보여주고, 재학생의 한국어 답변은 다시 유학생의 언어로 번역됩니다.

> **백엔드 담당** 김수빈 · API 설계·구현, DB 설계, AI 서버 연동, AWS 배포<br>
> **협업** React 프론트엔드와 REST API로 연동하고, AI 팀의 번역·챗봇 함수를 [FastAPI 서버](../ai/server.py)를 통해 호출합니다.

## 시스템 아키텍처

```mermaid
flowchart LR
    FE["React · Vercel"] -->|HTTPS| C
    subgraph EC2["AWS EC2 · Docker Compose"]
        C["Caddy"] --> BE["Spring Boot"]
        BE --> DB[("MySQL 8")]
        BE -->|HTTP| AI["FastAPI"]
    end
    AI --> G["Gemini API"]
```

- **FE → BE**: Vercel에 배포된 FE가 HTTPS로 BE API만 호출합니다. Caddy가 443으로 받아 Spring Boot로 전달하고, Let's Encrypt 인증서를 자동 발급·갱신합니다.
- **BE → AI**: BE가 컨테이너 내부망으로 AI 서버의 `POST /translate`(번역), `POST /chat`(챗봇)을 호출합니다. AI 서버와 MySQL은 외부에 열지 않습니다.
- **AI → Gemini**: Gemini API 키는 서버의 환경변수에만 있어 브라우저에 노출되지 않습니다.
- AWS EC2 한 대에 Docker Compose로 4개 컨테이너(caddy·backend·ai·mysql)를 운영합니다. → [배포 문서](./docs/DEPLOY.md)

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 4.2, Spring Data JPA (Hibernate 7), Bean Validation |
| Database | MySQL 8 |
| Auth | Google 로그인 (ID 토큰 검증) + 자체 JWT (HS256, 7일) |
| API 문서 | springdoc-openapi 3 (Swagger UI) |
| AI 연동 | AI 서버 HTTP 호출 (FastAPI) · Gemini |
| 배포 | AWS EC2, Docker Compose, Caddy 2 (HTTPS) |

## 관련 문서

| 문서 | 내용 |
|---|---|
| [docs/API.md](./docs/API.md) | **API 31개** 한눈에 보기 + API별 요청·응답·실패 |
| [docs/DB.md](./docs/DB.md) | ERD, 테이블 9개 설명, 설계 이유 |
| [docs/ERROR_CODES.md](./docs/ERROR_CODES.md) | 공통 응답 형식, 정책, 오류 코드 전체 |
| [docs/DEPLOY.md](./docs/DEPLOY.md) | 배포 구성, DB 마이그레이션, 시연 데이터 초기화, 환경변수 |

실행 중인 서버에서는 `/swagger-ui/index.html`에서 바로 호출해 볼 수 있습니다.

## 주요 기능

- **로그인·온보딩**: Google 로그인, 최초 1회 역할(유학생/재학생)·언어(ko/en/zh/mn) 설정
- **Q&A**: 질문 목록·검색(원문 + 번역문 검색, 답변 미리보기), 상세, 작성, 답변, 채택, 댓글, 좋아요, 본인 질문·답변 수정/삭제
- **자동 번역**: 한국어·영어·중국어·몽골어를 지원합니다. 질문·답변·댓글의 원문과 최대 3개 언어의 번역문을 저장하고, 사용자 언어에 맞는 번역과 문화 설명(`notes`)을 제공합니다.
- **알림**: 내 질문에 답변, 내 답변에 댓글, 내 글에 좋아요, 수강신청 D-day(7일 전·1일 전·당일). 종류별로 켜고 끄는 알림 설정
- **홈·마이페이지**: 답변을 기다리는 질문, 인기 질문 TOP 3, 내 질문·내 답변
- **AI 챗봇 중계**: 수룡이 챗봇 메시지 전달, 대화 기록 저장

## 설계 포인트

### 1. AI 번역 처리 및 트랜잭션 분리
질문은 등록 직후 다른 언어로도 검색할 수 있도록 먼저 번역하고, 답변·댓글은 작성자가 번역을 기다리지 않도록 먼저 저장합니다. 두 경우 모두 AI를 트랜잭션 밖에서 호출해 응답을 기다리는 동안 DB 연결을 점유하지 않습니다.

| 대상 | 처리 방식 |
|---|---|
| 질문 | AI 번역을 먼저 하고, 질문 + 번역문을 **한 트랜잭션**으로 저장. 번역 미리보기 결과(10분 캐시)가 있으면 재사용해 AI를 다시 부르지 않음 |
| 답변·댓글 | 원문(`pending`)과 사용자 설정에 따른 알림을 한 트랜잭션으로 저장하고 바로 응답. 커밋 후 `@TransactionalEventListener(AFTER_COMMIT)` + `@Async`로 별도 스레드에서 번역 → 작성자가 번역을 기다리지 않음 |
| 조회 | 번역문은 `translation` 테이블에 언어별로 저장해 두고 조회 시 AI를 다시 부르지 않음 |

코드: [질문 등록](./src/main/java/com/sungshin/guide/domain/question/QuestionService.java) · [비동기 번역](./src/main/java/com/sungshin/guide/domain/translation/TranslationWorker.java) · [번역 저장](./src/main/java/com/sungshin/guide/domain/translation/TranslationStore.java)

### 2. 동시성 제어 및 데이터 정합성
| 상황 | 방법 |
|---|---|
| 조회수 | `view_count = view_count + 1` (DB가 한 번에 계산) |
| 작성자 제외 하루 1회 조회수 | `question_view` UNIQUE(질문, 사용자, 날짜) + `INSERT IGNORE` → 새로 기록된 경우에만 +1 |
| 답변 채택 | `UPDATE ... WHERE accepted_answer_id IS NULL` → 0건이면 409 `ALREADY_ACCEPTED` |
| 온보딩 1회 | `UPDATE ... WHERE role IS NULL` |
| 좋아요 중복 | 사전 확인 + DB UNIQUE 제약 (동시 요청 8건 중 1건만 성공 확인) |
| 번역 중 글 수정 | 비동기 번역 결과를 저장하기 직전에 원문을 다시 비교해, 바뀌었으면 옛 번역을 버림 |
| 수정·삭제 | 질문은 답변 전, 답변은 채택 전까지만 허용. 삭제 시 번역·좋아요·댓글·알림·조회 기록을 **한 트랜잭션**에서 정리 |

코드: [답변 채택 쿼리](./src/main/java/com/sungshin/guide/domain/question/QuestionRepository.java) · [테이블과 제약 조건](./schema.sql)

### 3. 번역 실패 복구 및 재시도
- 번역이 시간 초과로 실패하면 **원문을 보존**하고 번역 상태를 `failed`로 기록합니다. 번역문이 없어도 원문을 읽을 수 있습니다.
- 스케줄러가 1분 간격으로 번역 실패 건(`translation_retry_count < 3`)과 작성 후 2분이 지난 `pending` 상태의 답변·댓글을 찾아 다시 번역합니다.
- 안전 필터에 걸린 질문(`CONTENT_BLOCKED`)이나 잘못된 입력은 재시도하지 않고 등록을 거절합니다.

### 4. 알림 시스템 설계
- 답변·댓글·좋아요·D-day 알림을 `type`으로 구분하고, 사용자가 켜 둔 종류의 알림만 생성합니다.
- 본인의 활동에는 알림을 보내지 않으며, 좋아요를 취소하면 해당 알림도 삭제합니다.
- D-day 알림은 온보딩을 마치고 알림을 켠 사용자에게 **일정당 쿼리 한 번**(`INSERT IGNORE ... SELECT`)으로 생성합니다. UNIQUE(받는 사람, 날짜, 남은 날, 일정)로 스케줄러가 여러 번 돌거나 서버가 재시작돼도 한 번만 생깁니다.
- FE는 30초마다 안 읽은 개수를 조회(폴링)합니다. `INDEX(recipient_id, is_read)`로 개수 조회를 빠르게 했습니다.

코드: [알림 생성 쿼리](./src/main/java/com/sungshin/guide/domain/notification/NotificationRepository.java) · [D-day 스케줄러](./src/main/java/com/sungshin/guide/domain/notification/DdayScheduler.java)

### 5. 조회 성능 최적화
- 목록의 좋아요·답변 수는 질문 ID를 모아 **한 번에 집계**해 N+1 쿼리를 막았습니다.
- 목록의 답변 미리보기도 질문별 최신 답변 ID를 `GROUP BY` 한 번으로 찾아 일괄 조회합니다.
- 알림 목록은 질문·답변·알림을 만든 사람을 `fetch join`으로 함께 가져옵니다.
- 번역은 저장된 결과를 읽기만 하므로 조회에서 AI 비용이 들지 않습니다.

### 6. 외부 AI 서버 연동 및 호출 제한
- AI 클라이언트를 인터페이스로 분리해, `AI_MODE=mock`이면 AI 서버 없이도 개발·연동할 수 있습니다.
- AI 호출은 10초 타임아웃을 두고, 시간 초과·차단·입력 오류를 구분해 응답합니다.
- Gemini 무료 등급 한도를 고려해 번역 미리보기는 1인당 분당 5회, 챗봇은 분당 10회로 제한합니다 (초과 시 429).

코드: [AI 번역 클라이언트](./src/main/java/com/sungshin/guide/domain/translation/client/HttpTranslationClient.java)

## 트러블슈팅

| 문제 | 원인 | 해결 |
|---|---|---|
| BE → AI 서버 호출 실패 | Java HTTP 클라이언트의 HTTP/2 전환 시도를 Uvicorn(FastAPI)이 처리하지 못함 | 번역 클라이언트를 HTTP/1.1로 고정 |
| 배포한 FE에서 API 호출이 막힘 | https 페이지에서 http API 호출 (Mixed Content) | Caddy로 BE에 HTTPS 적용, 인증서 자동 발급 |
| 새 버전 배포 후 서버가 시작되지 않음 | `ddl-auto: validate`가 새 컬럼이 없는 기존 DB를 거부 | [마이그레이션 파일](./migrations)을 재빌드 **전에** 실행하는 배포 절차 마련 |
| D-day 알림 생성 시 서버 시작 실패 | 같은 클래스 안에서 호출한 메서드의 `@Transactional`은 프록시를 거치지 않아 적용되지 않음 | 트랜잭션을 레포지토리 메서드로 옮기고, 알림 실패가 서버 시작을 막지 않도록 예외 처리 |

## 프로젝트 구조

```
backend/
├── src/main/java/com/sungshin/guide
│   ├── global/           공통 (응답 형식, 예외 처리, JWT 인증, CORS·Swagger 설정)
│   └── domain/
│       ├── auth/         로그인
│       ├── user/         내 정보·온보딩·마이페이지·알림 설정
│       ├── question/     질문·채택 (+ 응답 조립 QnaAssembler)
│       ├── answer/       답변
│       ├── comment/      댓글
│       ├── like/         좋아요
│       ├── notification/ 알림·D-day 스케줄러
│       ├── translation/  번역 미리보기·저장·재시도, AI 번역 클라이언트
│       └── chatbot/      챗봇 중계
├── schema.sql            테이블 9개 (새 DB용)
├── migrations/           운영 중인 DB 변경 (V2 알림 설정, V3 D-day 알림)
├── scripts/              시연 전 DB 초기화·시연 데이터
└── docs/                 API·DB·오류 코드·배포 문서
```

## 로컬 실행 방법

JDK 17과 MySQL 8이 필요합니다. 아래 명령은 저장소 루트에서 Bash로 실행합니다.

```bash
cd backend
mysql -u root -p < schema.sql  # 새 DB를 구성할 때만 실행
read -rsp "MySQL password: " DB_PASSWORD && echo
export DB_PASSWORD
bash gradlew bootRun
```

[Swagger UI](http://localhost:8080/swagger-ui/index.html)에서 `02 개발용 로그인`으로 토큰을 발급받고 **Authorize**에 `data.accessToken` 값만 입력합니다.

기본값 `AI_MODE=mock`에서는 AI 서버 없이 가짜 번역으로 동작합니다.

<details>
<summary>AI 서버와 같이 실행 (실제 번역·챗봇)</summary>

별도 터미널에서 저장소 루트로 이동합니다. 실제 번역을 사용하려면 `ai/.env`에 `GEMINI_API_KEY`와 `GEMINI_MODEL`을 설정합니다. 키 없이 연동만 확인하려면 `AI_MOCK=true`로 설정합니다.

```bash
cd ai
pip install -r requirements.txt -r chatbot/requirements.txt
uvicorn server:app --port 8000
```

기존 백엔드 프로세스를 종료하고 `DB_PASSWORD`를 설정한 터미널의 `backend/`에서 `AI_MODE=http bash gradlew bootRun`으로 다시 실행합니다.

</details>

<details>
<summary>환경변수</summary>

| 이름 | 기본값 | 설명 |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/sungshin_guide...` | DB 주소 |
| `DB_USERNAME` | `root` | DB 사용자 |
| `DB_PASSWORD` | (필수) | DB 비밀번호 |
| `JWT_SECRET` | 개발용 값 | JWT 서명 키 (32자 이상, 배포 시 필수 변경) |
| `GOOGLE_CLIENT_ID` | 없음 | Google OAuth Client ID (FE와 동일) |
| `DEV_LOGIN_ENABLED` | `true` | 개발용 로그인 사용 여부 (공개 배포 시 `false`) |
| `CORS_ORIGINS` | `http://localhost:5173` | 허용할 FE 주소 (쉼표 구분) |
| `AI_MODE` | `mock` | `mock` 가짜 응답 / `http` AI 서버 호출 |
| `AI_BASE_URL` | `http://localhost:8000` | AI 서버 주소 |
| `SHOW_SQL` | `true` | SQL 로그 출력 |
| `DDAY_SCHEDULES` | 없음 (`application.yml` 기본 일정) | 수강신청 D-day 일정 `날짜=이름,날짜=이름` |
| `API_DOMAIN` | 없음 | HTTPS 도메인, Caddy가 사용 (docker-compose 전용) |

</details>
