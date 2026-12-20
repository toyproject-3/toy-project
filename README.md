# 성신 가이드

성신여대 유학생과 재학생을 위한 모바일 중심 학교생활 가이드입니다. Q&A, AI 챗봇, 수강신청 연습, 도서관 안내를 제공합니다.

이 문서는 현재 프론트엔드 구현을 기준으로 합니다. 서버 연동 기능과 모의 기능은 아래에서 구분합니다.

## 기술 스택

- React 19, TypeScript, Vite 6
- React Router, i18next / react-i18next, Lucide React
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

## 환경변수

| 변수 | 용도 |
| --- | --- |
| `VITE_API_BASE_URL` | BE 서버 주소. `/api` 경로를 제외한 주소를 설정합니다. |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 웹 클라이언트 ID |
| `VITE_NOTIFICATION_SETTINGS_ENABLED` | 기존 배포용 플래그입니다. MY-03 최종 디자인에서는 알림 설정을 항상 표시하므로 값과 무관하게 동작합니다. |

```env
VITE_API_BASE_URL=https://api.example.com
VITE_GOOGLE_CLIENT_ID=your-google-oauth-web-client-id
VITE_NOTIFICATION_SETTINGS_ENABLED=false
```

위 값은 예시이므로 실제 환경에 맞게 바꿔야 합니다. Google Cloud OAuth 설정의 Authorized JavaScript origins에 실제 FE origin을 등록하세요. `.env`를 변경한 뒤에는 Vite를 재시작합니다.

개발 서버는 `/api` 요청을 `VITE_API_BASE_URL`로 프록시합니다. 프로덕션 빌드는 해당 주소로 직접 요청하므로 BE의 CORS 설정이 필요합니다. `npm run preview`는 개발 서버의 프록시 설정을 대신하지 않습니다.

## 역할별 기능

| 기능 | 유학생 (`exchange`) | 재학생 (`local`) |
| --- | --- | --- |
| Q&A | 질문 작성 및 본인 질문의 답변 채택 | 답변 작성 |
| 공통 | 질문 조회·검색, 좋아요, 답변별 댓글 조회·작성 | 질문 조회·검색, 좋아요, 답변별 댓글 조회·작성 |
| 챗봇 답변 불가 시 | Q&A 질문 작성으로 이동 | Q&A 목록으로 이동 |

실제 작성·채택 권한은 서버에서도 확인합니다. 로그인 후 홈, 알림, 마이페이지, 수강신청 연습과 도서관 안내를 이용할 수 있습니다.

## 다국어

- UI 및 Q&A: 한국어(`ko`), 영어(`en`), 중국어(`zh`), 몽골어(`mn`). Q&A는 서버 번역 상태에 따라 원문 또는 번역문을 표시합니다.
- 챗봇: 한국어·영어. 서비스 언어가 중국어 또는 몽골어이면 챗봇에서 사용할 언어를 별도로 선택합니다. 이 선택은 서비스 및 Q&A 언어 설정을 변경하지 않습니다.
- 마이페이지의 번역 언어 변경은 서버에 저장된 후 반영됩니다.

## BE 연동 현황

아래는 FE의 API 호출 구현 현황이며, 배포 환경에서의 정상 동작을 보증하는 종단 테스트 결과는 아닙니다. API 호출은 [src/api.ts](src/api.ts)에 모여 있습니다.

| 기능 | 주요 API 및 현재 구현 |
| --- | --- |
| 인증·사용자 | `POST /api/auth/google`, `GET /api/users/me`, `PATCH /api/users/me/onboarding`, `PATCH /api/users/me/language` |
| 홈·Q&A | `/api/questions`, `/api/questions/unanswered`, `/api/questions/popular` 조회 및 질문·답변 작성·수정·삭제 |
| 번역·반응 | `POST /api/translations/preview`, 질문·답변 좋아요 및 취소, 답변 채택 |
| 답변별 댓글 | `GET`·`POST /api/answers/{answerId}/comments`, 기본 펼침 및 접기·펼치기, 등록 후 목록 재조회 |
| 알림 | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{notificationId}/read`, 질문으로 이동 및 진입 화면 복귀 |
| 마이페이지 | `GET /api/users/me/questions`, `GET /api/users/me/answers`, 내 프로필 조회 |
| 챗봇 | `POST /api/chatbot/messages`에 메시지와 최근 완료된 대화 이력을 전송하고 서버 답변·출처를 표시 |

- 질문 카드의 답변 미리보기는 BE가 선택한 `answerPreview`를 사용합니다. 전체 질문과 내 질문의 답변 완료 필터는 서버에 `hasAnswer=true`를 전달하며, 채택 여부를 기준으로 하는 `answered`와 구분됩니다.
- Q&A 목록의 검색창은 기존 목록을 유지한 채 입력하며 300ms 디바운스로 `/api/questions`의 `q`를 갱신합니다. X 버튼으로 검색어를 지우면 카테고리와 답변 완료 필터를 유지한 기본 목록으로 복원합니다.
- 댓글 등록 후 목록 재조회에 실패하면 등록 완료를 안내하고 목록만 재시도합니다. 전송 결과가 불확실할 때는 자동으로 다시 등록하지 않으며 목록 확인 전 재전송을 막습니다. 댓글 초안과 확인 상태는 현재 탭의 앱 메모리에만 유지됩니다.
- 알림 화면이 열려 있는 동안 읽지 않은 수를 30초마다 조회합니다. D-day는 수강신청 연습으로, 질문 관련 알림은 질문 ID가 있을 때만 상세로 이동합니다. 앱 안에서 진입한 경우 화면 내 뒤로가기는 브라우저 이력을 통해 실제 이전 화면으로 복귀하고, 직접 접속한 경우 홈으로 이동합니다.
- 본인 질문은 답변이 달리기 전, 본인 답변은 채택 전에 수정·삭제할 수 있습니다. 질문은 저장 시 재번역하고 답변은 저장 후 번역합니다. 댓글 수정·삭제는 지원하지 않습니다.
- 수정 초안은 현재 탭의 앱 메모리에 보존됩니다. 삭제 결과가 불확실하면 상세를 자동으로 다시 조회합니다. 질문이 404이면 목록으로 이동하고, 답변은 상세에서 사라졌는지 확인합니다. 조회에 실패하면 다시 확인하기 전까지 삭제를 재시도하지 않습니다.
- 알림 설정은 최신 MY-03 최종 디자인에 따라 항상 표시되며 서버 GET·PATCH에 연결되어 있습니다. 기존 `VITE_NOTIFICATION_SETTINGS_ENABLED` 값은 하위 호환을 위해 환경에 남아 있을 수 있지만 표시 여부에 사용하지 않습니다.
- 챗봇이 답할 수 없는 질문은 유학생의 질문 작성 본문으로 전체 전달하고, 80자 이하면 제목에도 넣습니다. 기존 질문 초안은 유지하거나 교체할 수 있습니다. 재학생은 Q&A 목록으로 이동합니다. 실제 AI 응답 여부는 서버의 응답에 따라 달라집니다.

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
  data.ts                      모의 데이터와 공통 타입
  locales/                     ko/en/zh/mn UI 문구
  assets/                      이미지 및 Figma 에셋
  *.css                        화면별 스타일
vite.config.ts                 Vite 개발 서버 및 API 프록시
```

## 배포 및 협업 시 확인

- 프로덕션 API에 HTTPS를 사용하고 BE CORS 허용 origin과 Google OAuth 허용 origin을 배포 주소에 맞춥니다. 기존 개발 BE의 HTTP 주소는 로컬 개발에만 사용합니다.
- React Router의 직접 접근과 새로고침이 동작하도록 호스팅 서버에서 앱 진입점으로 fallback을 설정합니다.
- `sessionStorage`의 토큰은 JavaScript에서 읽을 수 있어 XSS에 노출될 수 있습니다. 현재 FE에는 refresh token / HttpOnly cookie 인증 계약이 없습니다.
- 도서관 안내의 사실 확인, 알림 설정 범위, 서버 미지원 기능과 실제 배포 API의 호환성을 배포 전에 확인합니다.
- 저장소: https://github.com/toyproject-3/toy-project. 팀 공용 `main`에 직접 push하기보다 각 작업 브랜치에서 작업하고 Pull Request로 통합합니다. 브랜치 이름과 통합 방식은 팀과 협의합니다.
- 다른 파트의 작업을 임의로 덮어쓰거나 강제 push하지 않습니다. `.env`, API 키, 비밀번호와 `node_modules`, `dist` 등 생성 파일은 커밋하지 않습니다.
