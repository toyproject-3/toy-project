## 팀원 GitHub 사용 안내

## 프론트엔드 개발용 로그인

프로젝트 루트의 `.env`에 API 주소와 Google OAuth 웹 클라이언트 ID를 설정합니다. `.env.example`을 복사해 사용할 수 있습니다.

```env
VITE_API_BASE_URL=http://32.237.24.166:8080
VITE_GOOGLE_CLIENT_ID=401390600772-ge7fvgqtd7o216lg53qh9t59sqb9boq3.apps.googleusercontent.com
```

Vite 실행 전에 Google Cloud OAuth 웹 클라이언트의 Authorized JavaScript origins에 실제 개발 origin(기본값 `http://localhost:5173`)을 등록해야 합니다. `.env`를 변경한 뒤에는 Vite 서버를 재시작하세요. 개발 서버는 `/api` 요청을 `VITE_API_BASE_URL`로 프록시합니다.

일반 `/login`은 Google Identity Services의 공식 버튼을 렌더링하고, 반환된 ID 토큰을 `POST /api/auth/google`에 전달한 다음 Bearer 토큰으로 `/api/users/me`를 확인합니다. 신규 사용자는 ON-01/ON-02에서 역할과 언어를 선택하고 `/api/users/me/onboarding`을 완료합니다. 개발 API 회귀 테스트는 `http://localhost:5173/dev/login`에서 할 수 있으며, 이 경로는 개발 모드에서만 제공됩니다.

액세스 토큰은 새로고침 복구를 위해 `sessionStorage`에만 저장하고, 로그아웃 또는 인증 복구·온보딩 중 401 응답 시 제거합니다. 챗봇 요청의 401 응답은 다른 요청 오류와 같이 챗봇의 재시도 UI에 표시합니다. `sessionStorage`는 JavaScript에서 읽을 수 있으므로 XSS에 노출될 수 있으며, BE의 refresh-token/HttpOnly-cookie 계약은 아직 없습니다. 현재 개발 BE 주소는 HTTP이므로 로컬 개발에만 사용하고, 배포 환경에는 HTTPS와 BE의 CORS 허용 origin을 설정해야 합니다.

챗봇은 한국어와 영어만 지원합니다. 서비스 언어가 중국어 또는 몽골어인 사용자는 챗봇에 들어갈 때 사용할 언어를 직접 선택하며, 서비스 및 Q&A 언어 설정은 변경되지 않습니다. 챗봇은 기존 Bearer 토큰과 선택된 챗봇 언어, 완료된 최근 대화 이력을 `POST /api/chatbot/messages`로 전송합니다. 개발 환경에서는 다른 API와 동일한 Vite 프록시를 사용하며, 서버가 반환한 답변과 출처만 표시합니다. 서버가 테스트 응답을 반환하는 경우 실제 AI 응답 여부는 서버의 응답 내용을 확인해야 합니다.

Q&A 목록·검색·상세는 서버에서 읽어오며, 유학생 질문 작성·답변 채택, 재학생 답변 작성, 서버 질문·답변 좋아요 및 답변별 댓글 조회·작성은 서버 API를 사용합니다. 기존 로컬 목업 질문 상세는 서버 ID와 혼동하지 않도록 `/qna/mock/` 경로로 분리했습니다. 댓글 수정·삭제 API는 연결되지 않았습니다.

질문 카드의 답변 미리보기는 서버가 선택한 `answerPreview`를 사용합니다. 내 질문의 답변 완료 필터는 `hasAnswer=true`로 서버에서 조회하며, 채택 여부를 기준으로 하는 `answered` 필터와 구분됩니다.

알림 화면은 서버 목록과 읽음 처리 API를 사용하며, 화면을 여는 동안 읽지 않은 수를 30초마다 조회합니다. 연결된 서버 질문 ID가 없는 알림은 읽음 처리 후에도 이동하지 않습니다.

마이페이지는 서버의 내 정보와 내 질문·답변 목록을 사용하며 언어 변경은 서버에 저장된 후 반영합니다. 내 질문의 답변 완료 필터는 현재 불러온 페이지만 대상으로 합니다.

```bash
npm run dev
```

### 1. 브랜치 운영

현재 GitHub 저장소: https://github.com/toyproject-3/toy-project

- `main`: 팀 공용 통합 브랜치
- `frontend`: 프론트엔드 작업 브랜치 (현재 코드 업로드 완료)
- `backend`: 백엔드 작업 브랜치 (예정)
- `ai`: AI 작업 브랜치 (예정)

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
git switch -c backend origin/main
```

위 명령어의 `backend`는 예시입니다. AI 파트라면 합의된 AI 브랜치 이름을 사용합니다.

### 3. 작업 내용 업로드하기

자신의 작업 브랜치에서 다음 명령어를 실행합니다.

```bash
git add .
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
