# 배포

## 구성

```
                     ┌──────────────── EC2 (Ubuntu, t3.small) ─────────────────┐
FE ──── HTTP :8080 ──▶ backend (Spring Boot) ──▶ mysql (MySQL 8, 볼륨에 데이터) │
                     │        │                                                 │
                     │        └──▶ ai (FastAPI: translate_content / chat_answer) ──▶ Gemini API
                     └──────────────────────────────────────────────────────────┘
```

- 서버 한 대에 **Docker Compose**로 컨테이너 3개를 띄웁니다 ([`../../docker-compose.yml`](../../docker-compose.yml)).
- 외부에 열린 포트는 backend(8080)뿐입니다. ai와 mysql은 컨테이너 내부망에서만 접근합니다.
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
