# 배포

## 구성

```
                        ┌───────────────────── EC2 (Ubuntu) · Docker Compose ─────────────────────┐
FE (Vercel) ── HTTPS ──▶ caddy (:443, 인증서 자동) ──▶ backend (Spring Boot) ──▶ mysql (MySQL 8)   │
                        │                                    │                                     │
                        │                                    └──▶ ai (FastAPI) ──────────────────────▶ Gemini API
                        └─────────────────────────────────────────────────────────────────────────┘
```

- 서버 한 대에 **Docker Compose**로 컨테이너 4개(caddy·backend·ai·mysql)를 띄웁니다 ([`../../docker-compose.yml`](../../docker-compose.yml)).
- 외부 요청은 caddy(80·443)가 HTTPS로 받아 backend로 넘깁니다. ai와 mysql은 컨테이너 내부망에서만 접근합니다.
- Gemini API 키는 서버의 `.env`에만 있고, FE는 AI를 직접 호출하지 않습니다.
- 각 서비스의 Dockerfile: [`backend/Dockerfile`](../Dockerfile), [`ai/Dockerfile`](../../ai/Dockerfile)

## 처음 배포

```bash
git clone -b backend https://github.com/toyproject-3/toy-project.git
cd toy-project
cp .env.example .env      # 값 채우기 (아래 표)
sudo docker compose up -d --build
```
mysql 컨테이너가 처음 만들어질 때 `backend/schema.sql`이 자동 실행되어 테이블 9개가 생성됩니다.

## 업데이트

```bash
cd ~/toy-project && git pull && sudo docker compose up -d --build
```
DB 데이터는 `mysql-data` 볼륨에 남아 있어 재빌드해도 유지됩니다. (`docker compose down -v`는 DB까지 삭제하니 주의)

### DB 구조가 바뀐 업데이트 (`backend/migrations/`)
`schema.sql`은 DB를 **처음 만들 때만** 실행되므로, 이미 있는 DB에는 마이그레이션 파일을 **재빌드 전에** 한 번 실행합니다.
(먼저 실행하지 않으면 새 백엔드가 `ddl-auto: validate`에서 컬럼이 없다며 시작되지 않음)
```bash
cd ~/toy-project && git pull
sudo docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' < backend/migrations/V2__notification_settings.sql
sudo docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' < backend/migrations/V3__dday_notification.sql
sudo docker compose up -d --build
```
| 파일 | 내용 |
|---|---|
| `V2__notification_settings.sql` | 알림 설정 컬럼(`users.notify_*`) + 알림 종류(`notification.type`, `actor_id`) 추가 |
| `V3__dday_notification.sql` | 수강신청 D-day 알림 (`users.notify_dday`, `notification.dday_*`). V2 다음에 실행 |

마이그레이션은 파일마다 **한 번만** 실행합니다 (두 번 실행하면 "Duplicate column" 오류, 데이터는 그대로).

## 수강신청 D-day 알림 일정 바꾸기
- 평소 일정: `backend/src/main/resources/application.yml`의 `app.dday.default-schedules` (형식 `날짜=이름,날짜=이름`)
- 시연처럼 잠깐 바꿀 때: `.env`에 `DDAY_SCHEDULES=2026-12-23=본 수강신청` 추가 → `sudo docker compose up -d` (컨테이너가 다시 만들어지며 서버 시작 직후 알림 생성)
- 알림은 일정 7일 전·1일 전·당일에, 서버 시작 직후 + 매일 9~22시 정각에 확인해서 만듭니다. 여러 번 확인해도 같은 알림은 한 번만 생깁니다.
- 시연이 끝나면 `.env`에서 `DDAY_SCHEDULES` 줄을 지우고 다시 `sudo docker compose up -d`

## 시연 전 데이터 초기화 (`backend/scripts/`)
테이블 구조는 두고 데이터만 비운 뒤, API를 호출해 시연용 질문·답변·댓글을 넣습니다 (번역도 실제 AI로 생성).
`docker compose down -v`는 HTTPS 인증서 볼륨까지 지우므로 쓰지 않습니다.
```bash
sudo docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' < backend/scripts/reset_demo.sql
python3 backend/scripts/seed_demo.py     # DEV_LOGIN_ENABLED=true 일 때, 2~3분
```
- 사용자도 모두 지워지므로, 팀원은 다시 Google 로그인 + 온보딩을 해야 합니다.

## HTTPS (Caddy)
Vercel(https) 페이지에서 http API를 부르면 브라우저가 막기 때문에(Mixed Content) BE도 https가 필요합니다.
- `caddy` 컨테이너가 443으로 받아 `backend:8080`으로 넘겨주고, Let's Encrypt 인증서를 자동 발급·갱신합니다.
- 도메인이 없어서 [sslip.io](https://sslip.io)를 사용: `1-2-3-4.sslip.io` → IP `1.2.3.4`로 연결되는 무료 주소
- 설정: `.env`에 `API_DOMAIN=서버IP(점→-).sslip.io`, EC2 보안 그룹에 80·443 인바운드 허용
- 확인: `https://{API_DOMAIN}/swagger-ui/index.html`
- 문제 시 로그: `sudo docker compose logs caddy --tail 30`

## 환경변수 (`.env`, GitHub에 올리지 않음)

| 이름 | 설명 |
|---|---|
| `DB_PASSWORD` | MySQL root 비밀번호 (랜덤 생성) |
| `JWT_SECRET` | JWT 서명 키, 32자 이상 랜덤 |
| `GEMINI_API_KEY` | Gemini API 키 |
| `GEMINI_MODEL` | 번역 모델 이름 |
| `AI_MOCK` | `true`면 Gemini 없이 예시 응답 (개발용) |
| `DEV_LOGIN_ENABLED` | 개발용 로그인 사용 여부 (**제출 전 `false`**) |
| `CORS_ORIGINS` | 허용할 FE 주소 (쉼표로 여러 개) |
| `GOOGLE_CLIENT_ID` | Google OAuth 클라이언트 ID (FE와 같은 값) |

## 자주 쓰는 명령어

| 목적 | 명령어 |
|---|---|
| 상태 확인 | `sudo docker compose ps` |
| backend 로그 | `sudo docker compose logs -f backend` |
| AI 로그 | `sudo docker compose logs --tail 50 ai` |
| `.env` 바꾼 뒤 적용 | `sudo docker compose up -d` |
| DB 백업 | `sudo docker compose exec mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" sungshin_guide' > backup.sql` |

## 트러블슈팅 기록

| 증상 | 원인 | 해결 |
|---|---|---|
| BE → AI 호출이 `I/O error ... null`로 실패 | AI 서버를 `--host ::`로 열면 파이썬이 IPv6 전용으로 열고, Java는 IPv4로 접속 | AI 서버를 `--host 0.0.0.0`으로 실행 |
| BE → AI 호출 시 HTTP/2 업그레이드 문제 | Java HttpClient 기본값이 HTTP/2 업그레이드 시도, uvicorn은 미지원 | BE의 AI 클라이언트를 HTTP/1.1로 고정 |
