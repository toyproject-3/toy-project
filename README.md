# 성신 가이드(수룡이랑)

성신여대 교환학생과 재학생이 언어의 장벽을 줄이고 학교생활 정보를 쉽게 찾도록 만든 모바일 중심 웹 서비스입니다. 챗봇에서 궁금한 내용을 묻고, 추가 도움이 필요하면 Q&A에서 다른 학생과 질문과 답변을 나눌 수 있습니다.

[배포 서비스 열기](https://sungshin-guide.vercel.app)

## 핵심 기능

- Google OAuth로 로그인하고 사용자 역할과 언어를 설정합니다.
- Q&A에서 질문을 검색하고 원문과 번역문을 확인합니다. 질문과 답변에 좋아요를 누르고 답변별로 댓글을 남길 수 있습니다.
- 챗봇에서 답변과 출처를 확인하고, 수강신청 연습과 도서관 안내를 이용합니다.
- 마이페이지에서 내 활동을 확인하고 언어 선택 바텀시트와 알림 설정을 이용합니다.

이 문서는 현재 프론트엔드 구현을 기준으로 합니다. 서버 연동 기능과 모의 기능은 아래에서 구분합니다.

## 기술 스택

- React 19, TypeScript, Vite 6
- React Router 7, i18next / react-i18next, Lucide React
- npm

## 시작하기

Node.js와 npm을 준비한 뒤 프로젝트 루트에서 실행합니다.

```bash
npm ci
```

`.env.example`을 프로젝트 루트의 `.env`로 복사하고 실제 API 주소와 Google OAuth 클라이언트 ID를 입력합니다.

```bash
npm run dev
```

Vite가 출력하는 주소로 접속합니다. 기본 개발 주소는 `http://localhost:5173`이며 포트가 사용 중이면 달라질 수 있습니다.

```bash
npm run build
npm run preview
```

`build`는 TypeScript 검사 후 `dist`에 프로덕션 빌드를 생성합니다. `preview`는 빌드 결과를 미리 보기 위한 명령입니다.

### 백엔드 로컬 실행

1. JDK 17과 MySQL 8을 준비합니다. 로컬 개발 DB에 `backend/schema.sql`의 테이블이 필요합니다. 기존 DB에 초기화 스크립트를 실행하지 마세요.
2. Spring Boot 실행 환경에 `DB_PASSWORD`와 32자 이상의 `JWT_SECRET`을 설정합니다. Gradle로 직접 실행할 때는 루트 `.env`가 자동으로 로드되지 않으므로 셸이나 IDE에 환경변수를 등록하세요.
3. `GOOGLE_CLIENT_ID`는 FE의 `VITE_GOOGLE_CLIENT_ID`와 동일하게, `CORS_ORIGINS`는 실제 Vite 주소로 설정합니다. 로컬 BE를 사용할 때 FE의 `VITE_API_BASE_URL`은 `http://localhost:8080`입니다.
4. 별도 터미널에서 `backend` 폴더로 이동해 `./gradlew bootRun`을 실행합니다. Windows PowerShell에서는 `.\gradlew.bat bootRun`을 사용합니다. 실행 후 [Swagger UI](http://localhost:8080/swagger-ui/index.html)에서 API를 확인할 수 있습니다.

기본 로컬 실행은 AI 모의 응답을 사용합니다. AI 서버 연결과 DB 설정은 [BE 실행 안내](backend/README.md#로컬-실행), Docker Compose와 HTTPS 설정은 [배포 문서](backend/docs/DEPLOY.md)를 참고하세요.

## 환경변수

| 변수 | 용도 |
| --- | --- |
| `VITE_API_BASE_URL` | BE 서버 주소. `/api` 경로를 제외한 주소를 설정합니다. |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 웹 클라이언트 ID |
| `VITE_NOTIFICATION_SETTINGS_ENABLED` | 기존 배포용 플래그입니다. 현재 화면에서는 알림 설정을 항상 표시하므로 값과 무관하게 동작합니다. |

Google Cloud OAuth 설정의 Authorized JavaScript origins에 실제 FE origin을 등록하세요. `.env`를 변경한 뒤에는 Vite를 재시작합니다.

개발 서버는 `/api` 요청을 `VITE_API_BASE_URL`로 프록시합니다. 프로덕션 빌드는 해당 주소로 직접 요청하므로 BE의 CORS 설정이 필요합니다. `npm run preview`는 개발 서버의 프록시 설정을 대신하지 않습니다.

## 역할별 기능

| 기능 | 교환학생 (`exchange`) | 재학생 (`local`) |
| --- | --- | --- |
| Q&A | 질문 작성 및 본인 질문의 답변 채택 | 답변 작성 |
| 공통 | 질문 조회·검색, 좋아요, 답변별 댓글 조회·작성 | 질문 조회·검색, 좋아요, 답변별 댓글 조회·작성 |
| 챗봇 답변 불가 시 | Q&A 질문 작성으로 이동 | Q&A 목록으로 이동 |

로그인 후 홈, 알림, 마이페이지, 수강신청 연습과 도서관 안내를 이용할 수 있습니다.

## 다국어

- UI 및 Q&A: 한국어(`ko`), 영어(`en`), 중국어(`zh`), 몽골어(`mn`). Q&A는 서버 번역 상태에 따라 원문 또는 번역문을 표시합니다.
- 챗봇: 한국어·영어. 서비스 언어가 중국어 또는 몽골어이면 챗봇에서 사용할 언어를 별도로 선택합니다. 이 선택은 서비스 및 Q&A 언어 설정을 변경하지 않습니다.
- 마이페이지의 바텀시트에서 번역 언어를 선택하면 서버 저장에 성공한 뒤 변경 사항이 반영되고 바텀시트가 닫힙니다.

## BE 연동 현황

아래는 FE의 API 호출 구현 현황이며, 배포 환경에서의 정상 동작을 보증하는 종단 테스트 결과는 아닙니다. API 호출은 [src/api.ts](src/api.ts)에 모여 있습니다.

| 기능 | 주요 API 및 현재 구현 |
| --- | --- |
| 인증·사용자 | `POST /api/auth/google`, `GET /api/users/me`, `PATCH /api/users/me/onboarding`, `PATCH /api/users/me/language` |
| 홈·Q&A | `/api/questions`, `/api/questions/unanswered`, `/api/questions/popular` 조회 및 질문·답변 작성·수정·삭제 |
| 번역·반응 | `POST /api/translations/preview`, 질문·답변 좋아요 및 취소, 답변 채택 |
| 답변별 댓글 | `GET`·`POST /api/answers/{answerId}/comments`, 기본 펼침 및 접기·펼치기, 등록 후 목록 재조회 |
| 알림 | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{notificationId}/read`, 질문으로 이동 및 진입 화면 복귀 |
| 알림 설정 | GET·PATCH `/api/users/me/notification-settings`로 답변, 댓글·좋아요, D-day 알림 설정 조회 및 변경 |
| 마이페이지 | `GET /api/users/me/questions`, `GET /api/users/me/answers`, 내 프로필 조회 |
| 챗봇 | `POST /api/chatbot/messages`에 메시지와 최근 완료된 대화 이력을 전송하고 서버 답변·출처를 표시 |

- 질문 카드의 답변 미리보기는 BE가 선택한 `answerPreview`를 사용합니다. 전체 질문과 내 질문의 답변 완료 필터는 서버에 `hasAnswer=true`를 전달하며, 채택 여부를 기준으로 하는 `answered`와 구분됩니다.
- Q&A 목록의 검색창은 기존 목록을 유지한 채 입력하며 300ms 디바운스로 `/api/questions`의 `q`를 갱신합니다. X 버튼으로 검색어를 지우면 카테고리와 답변 완료 필터를 유지한 기본 목록으로 복원합니다.
- 댓글 등록 후 목록 재조회에 실패하면 등록 완료를 안내하고 목록만 재시도합니다. 전송 결과가 불확실할 때는 자동으로 다시 등록하지 않으며 목록 확인 전 재전송을 막습니다. 댓글 초안과 확인 상태는 현재 탭의 앱 메모리에만 유지됩니다.
- 알림 화면이 열려 있는 동안 읽지 않은 수를 30초마다 조회합니다. D-day는 수강신청 연습으로, 질문 관련 알림은 질문 ID가 있을 때만 상세로 이동합니다. 앱 안에서 진입한 경우 화면 내 뒤로가기는 브라우저 이력을 통해 실제 이전 화면으로 복귀하고, 직접 접속한 경우 홈으로 이동합니다.
- 본인 질문은 답변이 달리기 전, 본인 답변은 채택 전에 수정·삭제할 수 있습니다. 질문은 저장 시 재번역하고 답변은 저장 후 번역합니다. 댓글 수정·삭제는 지원하지 않습니다.
- 수정 초안은 현재 탭의 앱 메모리에 보존됩니다. 삭제 결과가 불확실하면 상세를 자동으로 다시 조회합니다. 질문이 404이면 목록으로 이동하고, 답변은 상세에서 사라졌는지 확인합니다. 조회에 실패하면 다시 확인하기 전까지 삭제를 재시도하지 않습니다.
- 챗봇이 답할 수 없는 질문은 교환학생의 질문 작성 본문으로 전체 전달하고, 80자 이하면 제목에도 넣습니다. 기존 질문 초안은 유지하거나 교체할 수 있습니다. 재학생은 Q&A 목록으로 이동합니다. 실제 AI 응답 여부는 서버의 응답에 따라 달라집니다.

### 인증과 초안

일반 로그인은 Google Identity Services 버튼을 사용해 ID 토큰을 `POST /api/auth/google`로 보내고, 발급된 Bearer 토큰으로 `/api/users/me`를 확인합니다. 액세스 토큰은 새로고침 복구를 위해 `sessionStorage`에 저장하고 로그아웃 또는 인증 만료 처리 시 제거합니다. 챗봇 요청의 401은 다른 챗봇 요청 오류처럼 재시도 UI에 표시합니다.

질문 작성 초안은 현재 탭의 앱 메모리에만 보관됩니다. 인증 만료 후 서버 사용자 ID가 확인된 동일 계정으로 다시 로그인하면 복원되며, 명시적 로그아웃이나 다른 계정 로그인 시 삭제됩니다. 새로고침하거나 사용자 ID가 없는 경우에는 복원되지 않습니다. 질문 등록에 성공하면 초안을 지우고 실패하면 유지합니다.

## 모의 데이터와 미지원 기능

- **수강신청 연습:** FE의 모의 과목 데이터, 대기열·타이머 및 성공/실패 결과를 사용합니다. 실제 수강신청이나 서버 저장이 아닙니다.
- **도서관 안내:** 정적 안내 화면이며 이용 규칙과 운영시간의 사실 확인 상태는 아직 `pending`입니다.
- **홈 D-day:** 현재 고정 표시이며 실제 수강신청 일정과 연동되어 있지 않습니다.
- **알림 배너:** Q&A 목업 화면에만 있으며 실제 서버 목록 화면에는 연결되어 있지 않습니다.

## 주요 경로

| 경로 | 화면 |
| --- | --- |
| `/welcome`, `/role`, `/login` | 언어·역할 선택 및 Google 로그인 |
| `/` | 홈 |
| `/qna`, `/qna/search`, `/qna/:id` | 서버 Q&A 목록·검색·상세 |
| `/qna/new`, `/qna/:id/answer` | 질문 작성, 답변 작성 |
| `/chatbot`, `/chatbot/conversation` | 챗봇 |
| `/notifications` | 알림 목록 |
| `/my`, `/my/activity`, `/my/language`, `/my/settings` | 마이페이지, 역할별 내 활동, 언어 설정, 알림 설정 |
| `/course/*` | 수강신청 연습 |
| `/library`, `/library/rules`, `/library/seat-guide` | 도서관 안내 |

인증이 필요한 경로는 로그인 상태에 따라 로그인 또는 온보딩 화면으로 이동합니다.

## 개발용 기능

- `/dev/login`: 개발 모드에서 BE 개발 로그인 API를 호출합니다. BE에서 해당 기능이 활성화되어 있어야 합니다.
- `/qna/mock` 및 `/qna/mock/:id`: 서버 Q&A와 분리된 로컬 목업 화면입니다. 목업 질문·답변의 수정·삭제는 로컬 데이터만 변경합니다. 목업 경로는 개발 모드에서 사용합니다.

## 프로젝트 구조

```text
src/
  api.ts                       BE 요청 및 응답 처리
  App.tsx                      인증, 라우팅 및 주요 화면
  QnaServerPages.tsx           서버 Q&A 목록·상세
  AnswerComments.tsx           답변별 댓글 UI
  GoogleIdentityButton.tsx     Google 로그인 버튼
  NotificationSettings.tsx     알림 설정 조회 및 변경
  MyLanguagePicker.tsx         언어 선택 바텀시트
  ChatbotConversationPage.tsx  챗봇 대화 화면
  i18n.ts                      다국어 초기화
  data.ts                      모의 데이터와 공통 타입
  locales/                     ko/en/zh/mn UI 문구
  assets/                      이미지 및 Figma 에셋
  *.css                        화면별 스타일
vite.config.ts                 Vite 개발 서버 및 API 프록시
vercel.json                    직접 접근 시 index.html로 연결
```

## 배포 및 협업 시 확인

- 프로덕션 API에 HTTPS를 사용하고 BE CORS 허용 origin과 Google OAuth 허용 origin을 배포 주소에 맞춥니다. 기존 개발 BE의 HTTP 주소는 로컬 개발에만 사용합니다.
- React Router의 직접 접근과 새로고침이 동작하도록 호스팅 서버에서 앱 진입점으로 fallback을 설정합니다.
- `sessionStorage`의 토큰은 JavaScript에서 읽을 수 있어 XSS에 노출될 수 있습니다. 현재 FE에는 refresh token / HttpOnly cookie 인증 계약이 없습니다.
- 도서관 안내의 사실 확인, 알림 설정 범위, 서버 미지원 기능과 실제 배포 API의 호환성을 배포 전에 확인합니다.

## 팀원 GitHub 사용 안내

### 1. 브랜치 운영

현재 GitHub 저장소: https://github.com/toyproject-3/toy-project

- `main`: 팀 공용 통합 브랜치
- `frontend`: 프론트엔드 작업 브랜치
- rontend-integration: FE 통합 브랜치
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
