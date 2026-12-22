# 성신 가이드(수룡이랑)

성신여대 **교환학생과 재학생**이 서로 다른 언어로 학교생활 정보를 찾고 나누는 모바일 중심 웹 서비스입니다. 수룡이 챗봇에 학교생활을 물어보고, 안내 자료에서 답을 찾기 어려울 때는 Q&A에서 재학생의 도움을 받을 수 있습니다.

**[배포 웹사이트 열기](https://sungshin-guide.vercel.app)** · [로컬 실행](#로컬-실행) · [팀 공통 안내](#팀원-github-사용-안내)

## 주요 기능

- **학교생활 챗봇** — 학교 안내 자료를 바탕으로 한국어와 영어로 답하고 출처를 표시합니다.
- **다국어 Q&A** — 교환학생은 질문을 올리고 답변을 채택합니다. 재학생은 답변을 작성합니다. 두 역할 모두 질문 검색, 원문과 번역문 확인, 좋아요와 댓글 작성이 가능합니다.
- **로그인과 개인 설정** — Google로 로그인하고 역할과 언어를 선택합니다. 마이페이지에서 내 활동을 확인하고 답변, 댓글·좋아요, 수강신청 D-day 알림을 설정합니다.
- **캠퍼스 이용 안내** — 모의 과목으로 수강신청을 연습하고 도서관 이용 방법을 살펴봅니다. 연습 결과는 실제 수강신청에 반영되지 않습니다.

화면과 Q&A는 한국어·영어·중국어·몽골어를 지원합니다. 중국어·몽골어 사용자는 서비스 언어를 유지한 채 챗봇 언어를 따로 선택할 수 있습니다.

## 구성과 기술 스택

| 파트 | 역할 | 주요 기술 | 상세 문서 |
| --- | --- | --- | --- |
| FE | 모바일 화면, 라우팅, 다국어 UI, API 요청 | React 19, TypeScript, Vite 6, React Router 7, i18next, react-i18next, Lucide React | [FE 상세 README](src/README.md) |
| BE | Google 로그인 검증, JWT 발급, Q&A·알림 관리, 데이터 저장 | Java 17, Spring Boot 4.2, Spring Data JPA, MySQL 8, Swagger UI | [BE README](backend/README.md) · [배포 안내](backend/docs/DEPLOY.md) |
| AI | 질문·답변·댓글 번역, 학교 안내 자료 기반 챗봇 | Python 3.10 이상, FastAPI, Uvicorn, Gemini API | [번역 README](ai/README.md) · [챗봇 README](ai/chatbot/README.md) |

브라우저는 BE에 요청합니다. BE는 MySQL에 데이터를 저장하고, AI 서버를 연결한 경우 번역은 `POST /translate`, 챗봇은 `POST /chat`으로 요청합니다. Gemini API 키는 AI 서버에서만 사용합니다.

## 프로젝트 구조

```text
.
├── src/                  FE 화면, API 클라이언트, 다국어 리소스
├── package.json          FE 의존성과 npm 실행 명령
├── package-lock.json     npm 의존성 버전 고정
├── vite.config.ts        개발 서버와 API 프록시
├── vercel.json           FE 배포 라우팅
├── backend/
│   ├── src/              Spring Boot 애플리케이션
│   ├── build.gradle      BE 의존성과 빌드 설정
│   ├── schema.sql        MySQL 스키마
│   └── docs/             BE 상세 문서
├── ai/
│   ├── server.py         내부 HTTP API
│   ├── translator.py     Q&A 번역
│   └── chatbot/          수룡이 챗봇
├── .env.example          FE 및 Docker Compose 환경변수 예시
├── docker-compose.yml    BE, MySQL, AI, Caddy 구성
└── Caddyfile             HTTPS 및 리버스 프록시 설정
```

## 로컬 실행

각 파트는 저장소 루트에서 별도 터미널을 열어 시작합니다. 기본 구성은 FE와 BE만으로 실행할 수 있습니다.

1. **BE** — JDK 17과 MySQL 8을 준비하고 [BE 로컬 실행 안내](backend/README.md#로컬-실행)에 따라 개발용 DB를 구성합니다. 기존 DB에 초기화 스크립트를 실행하지 마세요. 셸이나 IDE에서 `DB_PASSWORD`와 32자 이상의 `JWT_SECRET`을 설정한 뒤 `backend/`에서 `./gradlew bootRun`을 실행합니다. Windows PowerShell에서는 `.\gradlew.bat bootRun`을 사용합니다. [Swagger UI](http://localhost:8080/swagger-ui/index.html)에서 API를 확인할 수 있습니다.
2. **FE** — Node.js와 npm을 준비하고 [환경변수 예시](.env.example)를 루트 `.env`로 복사합니다. [FE 실행 안내](src/README.md#로컬-실행과-빌드)에 따라 API 주소와 Google 클라이언트 ID를 설정하고 루트에서 `npm ci`, `npm run dev`를 차례로 실행합니다.
3. **AI (선택)** — BE 기본값은 `AI_MODE=mock`입니다. [AI 설치 안내](ai/README.md#설치)에 따라 가상환경을 활성화하고 [예시](ai/.env.example)를 `ai/.env`로 복사합니다. `ai/`에서 `pip install -r requirements.txt -r chatbot/requirements.txt`로 의존성을 설치하고 `uvicorn server:app --port 8000`으로 실행합니다. BE에 `AI_MODE=http`, `AI_BASE_URL=http://localhost:8000`을 설정하고 재시작합니다. AI 서버에서 키 없이 테스트하려면 `AI_MOCK=true`, Gemini를 사용하려면 `AI_MOCK=false`와 API 키 및 모델을 설정합니다.

## 팀원 GitHub 사용 안내

### 1. 브랜치 운영

현재 GitHub 저장소: https://github.com/toyproject-3/toy-project

- `main`: 팀 공용 통합 브랜치
- `frontend`: 프론트엔드 작업 브랜치
- `frontend-integration`: FE 통합 브랜치
- `backend`: 백엔드 작업 브랜치
- AI 작업 브랜치는 팀에서 합의한 이름을 사용합니다.

**각 파트는 자신의 작업 브랜치에 코드를 올리고, `main` 브랜치에는 직접 push하지 않는 것을 권장합니다.**

브랜치 이름과 통합 방식은 팀원들과 협의 후 확정합니다.

### 2. 처음 프로젝트를 가져오는 경우

```bash
git clone https://github.com/toyproject-3/toy-project.git
cd toy-project
```

기존 브랜치 확인:

```bash
git branch -a
```

자신의 파트 브랜치가 아직 없다면:

```bash
git switch -c my-feature origin/main
```

위 명령어의 `my-feature`는 예시입니다. AI 파트라면 합의된 AI 브랜치 이름을 사용합니다.

### 3. 작업 내용 업로드하기

README만 변경한 경우의 예시입니다. 파일명과 브랜치 이름은 작업에 맞게 바꿉니다.

```bash
git add README.md
git commit -m "feat: 작업 내용"
git push -u origin 브랜치이름
```

최초 업로드 이후에는 `git push`만 사용해도 됩니다.

### 4. 주의 사항

- 다른 파트 브랜치의 코드를 임의로 수정하거나 덮어쓰지 않기
- `git push --force` 사용하지 않기
- `.env`, API 키, 비밀번호 등 민감한 정보 업로드 금지
- `node_modules`, `dist`, 가상환경 폴더 등 생성 파일 업로드 금지
- 공통 코드 통합은 팀원들과 협의 후 Pull Request로 진행하기
