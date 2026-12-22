# API 명세 (31개)

> Base URL: 로컬 `http://localhost:8080` (배포 주소는 팀 노션 참고) · Swagger: `{Base URL}/swagger-ui/index.html`
> 로그인 API(01·02)를 뺀 모든 요청에 `Authorization: Bearer {accessToken}` 헤더가 필요합니다.

| # | 메서드 | 엔드포인트 | 기능 | 권한 |
|---|---|---|---|---|
| 01 | POST | `/api/auth/google` | 구글 로그인 (Google ID 토큰 → accessToken 발급) | 누구나 |
| 02 | POST | `/api/auth/dev-login` | 개발용 로그인 (이름·역할·언어로 토큰 발급) | 누구나 (개발용) |
| 03 | GET | `/api/users/me` | 내 정보 조회 | 로그인 |
| 04 | PATCH | `/api/users/me/onboarding` | 역할·언어 최초 설정 (1회) | 로그인 |
| 05 | PATCH | `/api/users/me/language` | 언어 변경 | 로그인 |
| 05-1 | GET | `/api/users/me/notification-settings` | 알림 설정 조회 | 로그인 |
| 05-2 | PATCH | `/api/users/me/notification-settings` | 알림 설정 변경 (켜기/끄기) | 로그인 |
| 06 | GET | `/api/questions` | 질문 목록·검색 (카테고리·채택 여부 필터) | 로그인 |
| 07 | GET | `/api/questions/{questionId}` | 질문 상세 + 답변 목록 (조회수 +1) | 로그인 |
| 08 | POST | `/api/questions` | 질문 작성 (AI 번역 후 저장) | 유학생 |
| 09 | GET | `/api/questions/unanswered` | 홈: 답변을 기다리는 질문 | 로그인 |
| 10 | GET | `/api/questions/popular` | 홈: 인기 질문 TOP 3 | 로그인 |
| 11 | POST | `/api/questions/{questionId}/answers` | 답변 작성 (+ 질문자에게 알림) | 재학생 |
| 12 | POST | `/api/questions/{questionId}/accept` | 답변 채택 (변경 불가) | 질문 작성자 |
| 10-1 | PATCH | `/api/questions/{questionId}` | 질문 수정 (다시 번역) | 질문 작성자, 답변 달리기 전 |
| 10-2 | DELETE | `/api/questions/{questionId}` | 질문 삭제 | 질문 작성자, 답변 달리기 전 |
| 11-1 | PATCH | `/api/answers/{answerId}` | 답변 수정 (다시 번역) | 답변 작성자, 채택 전 |
| 11-2 | DELETE | `/api/answers/{answerId}` | 답변 삭제 (댓글·좋아요·알림 함께) | 답변 작성자, 채택 전 |
| 13 | GET | `/api/answers/{answerId}/comments` | 댓글 목록 | 로그인 |
| 14 | POST | `/api/answers/{answerId}/comments` | 댓글 작성 | 로그인 |
| 15 | POST | `/api/questions/{questionId}/like` | 질문 좋아요 | 로그인 |
| 16 | DELETE | `/api/questions/{questionId}/like` | 질문 좋아요 취소 | 로그인 |
| 17 | POST | `/api/answers/{answerId}/like` | 답변 좋아요 | 로그인 |
| 18 | DELETE | `/api/answers/{answerId}/like` | 답변 좋아요 취소 | 로그인 |
| 19 | GET | `/api/notifications` | 알림 목록 (답변·댓글·좋아요) | 로그인 |
| 20 | GET | `/api/notifications/unread-count` | 안 읽은 알림 개수 + 최신 알림 (30초 폴링) | 로그인 |
| 21 | PATCH | `/api/notifications/{notificationId}/read` | 알림 읽음 처리 | 알림 받은 사람 |
| 22 | GET | `/api/users/me/questions` | 마이: 내 질문 목록 | 로그인 |
| 23 | GET | `/api/users/me/answers` | 마이: 내 답변 목록 | 로그인 |
| 24 | POST | `/api/translations/preview` | 질문 번역 미리보기 (저장 안 함) | 로그인 |
| 25 | POST | `/api/chatbot/messages` | 수룡이 챗봇 메시지 | 로그인 |

## 공통 규칙 요약

| 항목 | 내용 |
|---|---|
| 성공 응답 | `{ "success": true, "message": "...", "data": { ... } }` |
| 실패 응답 | `{ "success": false, "code": "QUESTION_NOT_FOUND", "message": "..." }` |
| 언어 | 조회 API에 `?lang=ko/en/zh/mn` (생략 시 내 언어 설정) |
| 번역 상태 | `translated` / `same-language` / `pending`(답변·댓글 작성 직후 몇 초) / `failed` |
| 페이지 | `?page=0&size=20` → `{ content, page, size, totalElements, hasNext }` |
| 시간 | `"2026-12-13T14:00:00+09:00"` ("2시간 전"은 FE에서 계산) |
| 값 | role `exchange`/`local` · category `학사`/`생활`/`수강신청` |

> 오류 코드 전체 목록: [ERROR_CODES.md](./ERROR_CODES.md)

---

# API별 요청·응답

> 01·02를 뺀 모든 요청 헤더: `Authorization: Bearer {accessToken}`
> 실패 응답 공통 형식: `{ "success": false, "code": "QUESTION_NOT_FOUND", "message": "..." }`
> 모든 API 공통 실패: 401 `UNAUTHORIZED`(토큰 없음·만료 → 로그인 화면으로), 400 `INVALID_INPUT`(입력값 오류)

---

## Auth & User

### 01. 구글 로그인 `POST /api/auth/google`

**요청** (Body)
```json
{ "idToken": "eyJhbGciOiJSUzI1NiIs..." }
```

**응답** 200
```json
{
  "success": true,
  "message": "로그인 성공",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "isNewUser": true,
    "user": { "id": 3, "email": "an@gmail.com", "name": "An", "role": null, "language": null }
  }
}
```
- `isNewUser: true` 또는 `role: null`이면 온보딩 화면으로 이동
- 토큰 유효기간 7일

**주요 실패**
- 400 `INVALID_INPUT` — idToken 누락
- 401 `INVALID_GOOGLE_TOKEN` — Google 토큰 검증 실패
- 500 `GOOGLE_LOGIN_NOT_CONFIGURED` — 서버에 Client ID 미설정

---

### 02. 개발용 로그인 `POST /api/auth/dev-login`

**요청** (Body)
```json
{ "name": "An", "role": "exchange", "language": "en" }
```

**응답** 200
```json
{
  "success": true,
  "message": "로그인 성공",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "isNewUser": true,
    "user": { "id": 3, "email": "dev-...@dev.local", "name": "An", "role": "exchange", "language": "en" }
  }
}
```
- 같은 이름 = 같은 사용자. 처음 호출하면 역할·언어까지 설정돼서 온보딩 불필요

**주요 실패**
- 400 `INVALID_INPUT` — role·language 값 오류
- 403 `DEV_LOGIN_DISABLED` — 배포 서버에서 꺼둔 경우

---

### 03. 내 정보 조회 `GET /api/users/me`

**요청** 없음

**응답** 200
```json
{
  "success": true,
  "message": "조회 성공",
  "data": { "id": 3, "email": "an@gmail.com", "name": "An", "role": "exchange", "language": "en" }
}
```

**주요 실패**
- 401 `UNAUTHORIZED` — 토큰 없음·만료 → 로그인 화면으로

---

### 04. 온보딩 (역할·언어 최초 설정) `PATCH /api/users/me/onboarding`

**요청** (Body)
```json
{ "role": "exchange", "language": "en" }
```

**응답** 200
```json
{
  "success": true,
  "message": "온보딩 완료",
  "data": { "id": 3, "email": "an@gmail.com", "name": "An", "role": "exchange", "language": "en" }
}
```

**주요 실패**
- 400 `INVALID_INPUT` — role·language 값 오류
- 409 `ROLE_ALREADY_SET` — 이미 역할 설정됨 (역할은 1회만)

---

### 05. 언어 변경 `PATCH /api/users/me/language`

**요청** (Body)
```json
{ "language": "mn" }
```

**응답** 200
```json
{
  "success": true,
  "message": "언어 변경 완료",
  "data": { "id": 3, "email": "an@gmail.com", "name": "An", "role": "exchange", "language": "mn" }
}
```

**주요 실패**
- 400 `INVALID_INPUT` — 지원하지 않는 언어 (ko/en/zh/mn만)

---

### 05-1. 알림 설정 조회 `GET /api/users/me/notification-settings`

**요청** 없음

**응답** 200 — 처음엔 둘 다 `true`
```json
{ "success": true, "message": "조회 성공", "data": { "answer": true, "commentLike": true, "dday": true } }
```

| 필드 | 화면 (MY-03 설정) |
|---|---|
| `answer` | 내 질문에 답변이 달리면 |
| `commentLike` | 댓글·좋아요 (내 답변에 댓글, 내 질문·답변에 좋아요) |
| `dday` | 수강신청 D-day (일정 7일 전·1일 전·당일) |

---

### 05-2. 알림 설정 변경 `PATCH /api/users/me/notification-settings`

**요청** (Body) — 바꿀 것만 보내면 됨 (안 보낸 값은 그대로)
```json
{ "commentLike": false }
```

**응답** 200 — 바뀐 뒤 전체 설정
```json
{ "success": true, "message": "알림 설정 변경 성공", "data": { "answer": true, "commentLike": false, "dday": true } }
```

> 끈 뒤에 생긴 일은 알림이 만들어지지 않습니다 (이미 받은 알림은 그대로).

---

### 22. 마이페이지 - 내 질문 목록 `GET /api/users/me/questions`

**요청** (Query): `hasAnswer`(선택, true면 답변이 1개 이상 달린 질문만 = "답변 완료만 보기"), `lang`(선택), `page`(기본 0), `size`(기본 20, 최대 50)

**응답** 200 — 항목 형식은 06 질문 목록과 같아요 (`answerPreview` 포함)
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "content": [
      {
        "id": 1,
        "category": "학사",
        "author": { "id": 3, "name": "An", "role": "exchange" },
        "sourceLanguage": "en",
        "original": { "title": "Can I change my courses?" },
        "translated": null,
        "translationStatus": "same-language",
        "likeCount": 5,
        "viewCount": 12,
        "answerCount": 1,
        "acceptedAnswerId": null,
        "createdAt": "2026-12-13T13:00:00+09:00"
      }
    ],
    "page": 0, "size": 20, "totalElements": 1, "hasNext": false
  }
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

### 23. 마이페이지 - 내 답변 목록 `GET /api/users/me/answers`

**요청** (Query): `lang`, `page`, `size`

**응답** 200
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "content": [
      {
        "question": {
          "id": 1, "category": "학사",
          "author": { "id": 3, "name": "An", "role": "exchange" },
          "sourceLanguage": "en",
          "original": { "title": "Can I change my courses?" },
          "translated": { "title": "과목을 바꿀 수 있나요?" },
          "translationStatus": "translated",
          "likeCount": 5, "viewCount": 12, "answerCount": 1, "acceptedAnswerId": 11,
          "createdAt": "2026-12-13T13:00:00+09:00"
        },
        "myAnswer": {
          "id": 11,
          "original": { "body": "정정 기간에 포털에서 바꾸면 돼요." },
          "isAccepted": true,
          "createdAt": "2026-12-13T14:00:00+09:00"
        }
      }
    ],
    "page": 0, "size": 20, "totalElements": 1, "hasNext": false
  }
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

## Questions

### 06. 질문 목록 조회·검색 `GET /api/questions`

**요청** (Query, 모두 선택)
- `category`: 학사 / 생활 / 수강신청 (생략 시 전체)
- `answered`: true면 **채택된** 질문만
- `hasAnswer`: true면 답변이 **1개 이상** 달린 질문만 (채택 여부 무관)
- `q`: 검색어 (원문 + 번역문의 제목·본문)
- `lang`: ko/en/zh/mn (생략 시 내 언어)
- `page`(기본 0), `size`(기본 20, 최대 50)

**응답** 200 — 최신순, 목록은 **제목만**
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "content": [
      {
        "id": 2,
        "category": "학사",
        "author": { "id": 5, "name": "Li", "role": "exchange" },
        "sourceLanguage": "zh",
        "original": { "title": "我可以换课吗？" },
        "translated": { "title": "Can I change my courses?" },
        "translationStatus": "translated",
        "likeCount": 5,
        "viewCount": 12,
        "answerCount": 1,
        "acceptedAnswerId": null,
        "answerPreview": {
          "answerId": 11,
          "accepted": false,
          "sourceLanguage": "ko",
          "original": { "body": "네, 수강정정 기간에 포털에서 바꿀 수 있어요." },
          "translated": { "body": "Yes, you can change them on the portal during the course change period." },
          "translationStatus": "translated"
        },
        "createdAt": "2026-12-13T13:00:00+09:00"
      }
    ],
    "page": 0, "size": 20, "totalElements": 42, "hasNext": true
  }
}
```

- `answerPreview`: 목록 카드용 답변 미리보기. **채택된 답변이 있으면 그 답변, 없으면 가장 최근 답변**이에요. 본문은 앞 100자까지(넘으면 `…`). 답변이 없으면 `null`
  - 번역 규칙은 답변과 같아요: 같은 언어면 `translated: null` + `same-language`, 번역 중이면 `pending`
  - 질문 목록·홈·인기·내 질문·내 답변 목록에 모두 들어가요. 상세 API를 부르지 않으니 조회수가 안 올라가요

**주요 실패**
- 400 `INVALID_INPUT` — category·lang 값 오류

---

### 07. 질문 상세 조회 + 답변 목록 `GET /api/questions/{questionId}`

**요청** (Query): `lang`(선택)

**응답** 200 — 조회수 +1 (작성자 제외, 하루 1회), 채택된 답변이 맨 위
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "question": {
      "id": 1,
      "category": "학사",
      "author": { "id": 3, "name": "An", "role": "exchange" },
      "sourceLanguage": "en",
      "original": { "title": "Can I change my courses?", "body": "I registered for a marketing class..." },
      "translated": null,
      "translationStatus": "same-language",
      "likeCount": 5,
      "likedByMe": false,
      "viewCount": 12,
      "answerCount": 1,
      "acceptedAnswerId": null,
      "isMine": true,
      "createdAt": "2026-12-13T13:00:00+09:00"
    },
    "answers": [
      {
        "id": 11,
        "questionId": 1,
        "author": { "id": 7, "name": "김성신", "role": "local" },
        "sourceLanguage": "ko",
        "original": { "body": "정정 기간에 학교 포털에서 바꾸면 돼요." },
        "translated": {
          "body": "You can change it on the school portal during the add/drop period.",
          "notes": [
            { "term": "add/drop period", "original": "정정 기간", "explanation": "About one week after the semester starts...", "source": "dictionary" }
          ]
        },
        "translationStatus": "translated",
        "likeCount": 2,
        "likedByMe": false,
        "isAccepted": false,
        "commentCount": 1,
        "createdAt": "2026-12-13T14:00:00+09:00"
      }
    ]
  }
}
```
- `translationStatus`: translated(번역 토글) / same-language(원문만) / pending(번역 중, 3초 뒤 재조회) / failed(번역 준비 중)
- `notes`: 번역문에서 `term`을 찾아 첫 번째에 밑줄 + 툴팁

**주요 실패**
- 404 `QUESTION_NOT_FOUND`

---

### 08. 질문 작성 `POST /api/questions` (유학생)

**요청** (Body)
```json
{ "category": "학사", "title": "Can I change my courses?", "body": "I registered for a marketing class..." }
```
- title 최대 100자, body 최대 1,000자

**응답** 201 — AI 번역 후 저장 (07의 `question`과 같은 모양)
```json
{
  "success": true,
  "message": "질문 등록 성공",
  "data": {
    "id": 1,
    "category": "학사",
    "author": { "id": 3, "name": "An", "role": "exchange" },
    "sourceLanguage": "en",
    "original": { "title": "Can I change my courses?", "body": "I registered for a marketing class..." },
    "translated": null,
    "translationStatus": "same-language",
    "likeCount": 0, "likedByMe": false, "viewCount": 0, "answerCount": 0,
    "acceptedAnswerId": null, "isMine": true,
    "createdAt": "2026-12-13T15:00:00+09:00"
  }
}
```
- 번역 미리보기를 같은 내용으로 했다면 그 결과를 재사용
- 번역이 실패해도 저장됨 (`failed`, 1분마다 재시도)

**주요 실패**
- 400 `INVALID_INPUT` — 글자 수 초과, category 오류
- 400 `CONTENT_BLOCKED` — 부적절한 내용
- 403 `ROLE_NOT_ALLOWED` — 재학생은 작성 불가
- 403 `ONBOARDING_REQUIRED` — 온보딩 전

---

### 09. 답변을 기다리는 질문 `GET /api/questions/unanswered` (홈)

**요청** (Query): `limit`(기본 5, 최대 20), `lang`

**응답** 200 — 답변 0개, 최신순 (06의 목록 아이템과 같은 모양, 페이지 없이 배열)
```json
{
  "success": true,
  "message": "조회 성공",
  "data": [
    {
      "id": 3, "category": "생활",
      "author": { "id": 5, "name": "Li", "role": "exchange" },
      "sourceLanguage": "zh",
      "original": { "title": "宿舍可以做饭吗？" },
      "translated": { "title": "Can I cook in the dorm?" },
      "translationStatus": "translated",
      "likeCount": 1, "viewCount": 2, "answerCount": 0, "acceptedAnswerId": null,
      "createdAt": "2026-12-13T13:00:00+09:00"
    }
  ]
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

### 10. 인기 질문 TOP 3 `GET /api/questions/popular` (홈)

**요청** (Query): `limit`(기본 3, 최대 20), `category`(선택), `lang`

**응답** 200 — 조회수 많은 순, 같으면 최신순 (09와 같은 모양)
```json
{
  "success": true,
  "message": "조회 성공",
  "data": [
    {
      "id": 2, "category": "학사",
      "author": { "id": 5, "name": "Li", "role": "exchange" },
      "sourceLanguage": "zh",
      "original": { "title": "我可以换课吗？" },
      "translated": { "title": "Can I change my courses?" },
      "translationStatus": "translated",
      "likeCount": 5, "viewCount": 30, "answerCount": 2, "acceptedAnswerId": 11,
      "createdAt": "2026-12-13T13:00:00+09:00"
    }
  ]
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

### 11. 답변 작성 (+질문자에게 알림) `POST /api/questions/{questionId}/answers` (재학생)

**요청** (Body)
```json
{ "body": "정정 기간에 학교 포털에서 바꾸면 돼요." }
```
- 최대 1,000자

**응답** 201 — 먼저 저장하고 바로 응답, 번역은 몇 초 뒤 완료
```json
{
  "success": true,
  "message": "답변 등록 성공",
  "data": {
    "id": 11,
    "questionId": 1,
    "author": { "id": 7, "name": "김성신", "role": "local" },
    "sourceLanguage": "ko",
    "original": { "body": "정정 기간에 학교 포털에서 바꾸면 돼요." },
    "translated": null,
    "translationStatus": "same-language",
    "likeCount": 0, "likedByMe": false, "isAccepted": false, "commentCount": 0,
    "createdAt": "2026-12-13T14:00:00+09:00"
  }
}
```
- 작성자 언어와 원문 언어가 다르면 `translationStatus: "pending"` → 3초 뒤 07을 다시 조회하면 `translated`

**주요 실패**
- 400 `INVALID_INPUT` — 1,000자 초과
- 403 `ROLE_NOT_ALLOWED` — 유학생은 작성 불가
- 403 `ONBOARDING_REQUIRED`
- 404 `QUESTION_NOT_FOUND`

---

### 12. 답변 채택 `POST /api/questions/{questionId}/accept` (질문 작성자)

**요청** (Body)
```json
{ "answerId": 11 }
```

**응답** 200 — 채택 후 변경 불가
```json
{
  "success": true,
  "message": "답변 채택 성공",
  "data": { "questionId": 1, "acceptedAnswerId": 11 }
}
```

**주요 실패**
- 400 `ANSWER_NOT_IN_QUESTION` — 다른 질문의 답변
- 403 `NOT_QUESTION_OWNER` — 질문 작성자가 아님
- 404 `QUESTION_NOT_FOUND` / `ANSWER_NOT_FOUND`
- 409 `ALREADY_ACCEPTED` — 이미 채택됨

---

### 10-1. 질문 수정 `PATCH /api/questions/{questionId}` (작성자, 답변 달리기 전)

**규칙:** 본인이 쓴 질문이고 **답변이 아직 없을 때만** 수정할 수 있어요. 답변이 달린 뒤 바꾸면 답변 내용과 안 맞게 되기 때문이에요. FE는 `answerCount > 0`이면 수정·삭제 버튼을 비활성화하면 돼요.

**요청** (Body) — 08 질문 작성과 같아요
```json
{ "category": "학사", "title": "Can I change my courses?", "body": "..." }
```

**응답** 200 — 08 질문 작성 응답과 같은 형식. 작성처럼 **저장 전에 다시 번역**해요 (24 번역 미리보기 결과가 있으면 재사용)

**주요 실패**
- 400 `INVALID_INPUT` / `CONTENT_BLOCKED`
- 403 `NOT_CONTENT_OWNER` — 본인 글이 아님
- 404 `QUESTION_NOT_FOUND`
- 409 `QUESTION_HAS_ANSWERS` — 답변이 달린 질문

---

### 10-2. 질문 삭제 `DELETE /api/questions/{questionId}` (작성자, 답변 달리기 전)

규칙은 10-1과 같아요. 질문의 좋아요·조회 기록·번역도 함께 지워져요.

**응답** 200
```json
{ "success": true, "message": "질문 삭제 성공" }
```

**주요 실패:** 403 `NOT_CONTENT_OWNER` / 404 `QUESTION_NOT_FOUND` / 409 `QUESTION_HAS_ANSWERS`

---

### 11-1. 답변 수정 `PATCH /api/answers/{answerId}` (작성자, 채택 전)

**규칙:** 본인이 쓴 답변이고 **채택되지 않았을 때만** 수정할 수 있어요. FE는 답변의 `accepted: true`면 버튼을 비활성화하면 돼요.

**요청** (Body)
```json
{ "body": "수정한 답변 내용" }
```

**응답** 200 — 07 상세의 답변 항목과 같은 형식. 작성처럼 `translationStatus: "pending"`으로 돌아가고 몇 초 뒤 다시 번역돼요 (보는 사람과 같은 언어면 `same-language`)

**주요 실패**
- 400 `INVALID_INPUT`
- 403 `NOT_CONTENT_OWNER`
- 404 `ANSWER_NOT_FOUND`
- 409 `ANSWER_ACCEPTED` — 채택된 답변

---

### 11-2. 답변 삭제 `DELETE /api/answers/{answerId}` (작성자, 채택 전)

규칙은 11-1과 같아요. 답변에 달린 **댓글, 좋아요, 이 답변으로 생긴 알림**도 함께 지워져요 (한 트랜잭션이라 중간에 실패하면 모두 취소).

**응답** 200
```json
{ "success": true, "message": "답변 삭제 성공" }
```

**주요 실패:** 403 `NOT_CONTENT_OWNER` / 404 `ANSWER_NOT_FOUND` / 409 `ANSWER_ACCEPTED`

---

## Comments

### 13. 댓글 목록 조회 `GET /api/answers/{answerId}/comments`

**요청** (Query): `lang`(선택)

**응답** 200 — 오래된 순
```json
{
  "success": true,
  "message": "조회 성공",
  "data": [
    {
      "id": 101,
      "answerId": 11,
      "author": { "id": 7, "name": "김성신", "role": "local" },
      "sourceLanguage": "ko",
      "original": { "body": "도움이 됐다니 다행이에요!" },
      "translated": { "body": "Glad it helped!", "notes": [] },
      "translationStatus": "translated",
      "createdAt": "2026-12-13T14:10:00+09:00"
    }
  ]
}
```

**주요 실패**
- 404 `ANSWER_NOT_FOUND`

---

### 14. 댓글 작성 `POST /api/answers/{answerId}/comments`

**요청** (Body)
```json
{ "body": "Thank you! That helped a lot." }
```
- 최대 300자, 유학생·재학생 모두 가능

**응답** 201 — 답변과 같은 방식 (먼저 저장, 번역은 몇 초 뒤)
```json
{
  "success": true,
  "message": "댓글 등록 성공",
  "data": {
    "id": 101,
    "answerId": 11,
    "author": { "id": 3, "name": "An", "role": "exchange" },
    "sourceLanguage": "en",
    "original": { "body": "Thank you! That helped a lot." },
    "translated": null,
    "translationStatus": "same-language",
    "createdAt": "2026-12-13T14:10:00+09:00"
  }
}
```

**주요 실패**
- 400 `INVALID_INPUT` — 300자 초과
- 403 `ONBOARDING_REQUIRED`
- 404 `ANSWER_NOT_FOUND`

---

## Likes

### 15. 질문 좋아요 `POST /api/questions/{questionId}/like`

**요청** 없음

**응답** 200
```json
{ "success": true, "message": "좋아요 성공", "data": { "likeCount": 6, "likedByMe": true } }
```

**주요 실패**
- 404 `QUESTION_NOT_FOUND`
- 409 `ALREADY_LIKED` (동시에 두 번이면 `DUPLICATE_REQUEST`, 둘 다 "이미 좋아요"로 처리)

---

### 16. 질문 좋아요 취소 `DELETE /api/questions/{questionId}/like`

**요청** 없음

**응답** 200
```json
{ "success": true, "message": "좋아요 취소 성공", "data": { "likeCount": 5, "likedByMe": false } }
```

**주요 실패**
- 404 `QUESTION_NOT_FOUND`
- 404 `LIKE_NOT_FOUND` — 좋아요를 누르지 않았음

---

### 17. 답변 좋아요 `POST /api/answers/{answerId}/like`

**요청** 없음

**응답** 200
```json
{ "success": true, "message": "좋아요 성공", "data": { "likeCount": 3, "likedByMe": true } }
```

**주요 실패**
- 404 `ANSWER_NOT_FOUND`
- 409 `ALREADY_LIKED` / `DUPLICATE_REQUEST`

---

### 18. 답변 좋아요 취소 `DELETE /api/answers/{answerId}/like`

**요청** 없음

**응답** 200
```json
{ "success": true, "message": "좋아요 취소 성공", "data": { "likeCount": 2, "likedByMe": false } }
```

**주요 실패**
- 404 `ANSWER_NOT_FOUND`
- 404 `LIKE_NOT_FOUND`

---

## Notifications

### 19. 알림 목록 조회 `GET /api/notifications`

**요청** (Query): `page`(기본 0), `size`(기본 20, 최대 50)

**응답** 200 — 최신순, `questionTitle`은 내 언어로 번역된 제목

| `type` | 언제 | 받는 사람 | `answerId` | `authorName` |
|---|---|---|---|---|
| `ANSWER` | 내 질문에 답변이 달림 | 질문 작성자 | 달린 답변 | 답변 쓴 사람 |
| `COMMENT` | 내 답변에 댓글이 달림 | 답변 작성자 | 댓글 달린 답변 | 댓글 쓴 사람 |
| `QUESTION_LIKE` | 내 질문에 좋아요 | 질문 작성자 | **null** | 좋아요 누른 사람 |
| `ANSWER_LIKE` | 내 답변에 좋아요 | 답변 작성자 | 좋아요 받은 답변 | 좋아요 누른 사람 |
| `DDAY` | 수강신청 7일 전·1일 전·당일 | D-day 알림 켠 사용자 전원 | null | null |

- 내가 한 일(내 글에 내가 댓글·좋아요)은 알림 없음
- 좋아요를 취소하면 그 좋아요 알림도 사라짐
- 05-2 알림 설정에서 끈 종류는 만들어지지 않음
- `DDAY` 알림은 `questionId`·`questionTitle`·`authorName`·`authorRole`이 **null**이고 대신 아래 3개가 채워짐 (다른 알림은 이 3개가 null)
  - `ddayName` 일정 이름 (예: `"본 수강신청"`) · `ddayDate` 일정 날짜 (`"2027-02-16"`) · `daysLeft` 남은 날 (`0`이면 당일)
  - 화면 예: `daysLeft`가 0이면 "오늘은 본 수강신청 날이에요!", 아니면 "본 수강신청 D-1"
  - 누르면 질문 상세가 아니라 수강신청 연습 화면 등으로 이동

```json
{ "id": 60, "type": "DDAY", "questionId": null, "answerId": null, "questionTitle": null,
  "authorName": null, "authorRole": null,
  "ddayName": "본 수강신청", "ddayDate": "2027-02-16", "daysLeft": 1,
  "isRead": false, "createdAt": "2027-02-15T09:00:00+09:00" }
```
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "content": [
      {
        "id": 55,
        "type": "ANSWER",
        "questionId": 1,
        "answerId": 11,
        "questionTitle": "Can I change my courses?",
        "authorName": "김성신",
        "authorRole": "local",
        "ddayName": null, "ddayDate": null, "daysLeft": null,
        "isRead": false,
        "createdAt": "2026-12-13T14:00:00+09:00"
      }
    ],
    "page": 0, "size": 20, "totalElements": 1, "hasNext": false
  }
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

### 20. 안 읽은 알림 개수 `GET /api/notifications/unread-count`

**요청** 없음 — 화면 진입 시 + 30초마다 호출

**응답** 200 — `latest`는 가장 최근 안 읽은 알림 (없으면 null) → QnA 배너에 사용
```json
{
  "success": true,
  "message": "조회 성공",
  "data": {
    "unreadCount": 2,
    "latest": {
      "id": 55, "type": "ANSWER", "questionId": 1, "answerId": 11,
      "questionTitle": "Can I change my courses?",
      "authorName": "김성신", "authorRole": "local",
      "isRead": false, "createdAt": "2026-12-13T14:00:00+09:00"
    }
  }
}
```

**주요 실패**
- 401 `UNAUTHORIZED`

---

### 21. 알림 읽음 처리 `PATCH /api/notifications/{notificationId}/read`

**요청** 없음

**응답** 200
```json
{ "success": true, "message": "읽음 처리 성공", "data": { "id": 55, "isRead": true } }
```

**주요 실패**
- 403 `NOT_NOTIFICATION_OWNER` — 내 알림이 아님
- 404 `NOTIFICATION_NOT_FOUND`

---

## AI API

### 24. 질문 번역 미리보기 `POST /api/translations/preview`

**요청** (Body)
```json
{ "category": "학사", "title": "Can I change my courses?", "body": "I registered for a marketing class...", "targetLanguage": "ko" }
```
- `targetLanguage` 생략 시 ko. 저장하지 않고 10분 보관 → 같은 내용으로 질문 작성 시 재사용

**응답** 200
```json
{
  "success": true,
  "message": "번역 성공",
  "data": {
    "sourceLanguage": "en",
    "status": "translated",
    "translated": { "title": "과목을 바꿀 수 있나요?", "body": "마케팅 수업을 신청했는데...", "notes": [] }
  }
}
```
- 원문 언어와 targetLanguage가 같으면 `status: "same-language"`, `translated: null`

**주요 실패**
- 400 `CONTENT_BLOCKED` — 부적절한 내용
- 429 `TOO_MANY_REQUESTS` — 1인당 분당 5회 초과
- 502 `TRANSLATION_FAILED` — AI 실패 (`retryable: true` → "원문으로 등록할까요?" 안내)

---

### 25. 수룡이 챗봇 메시지 `POST /api/chatbot/messages`

**요청** (Body)
```json
{
  "message": "Where can I use my laptop in the library?",
  "language": "en",
  "history": [
    { "role": "user", "content": "Hi" },
    { "role": "assistant", "content": "Hi! How can I help?" }
  ]
}
```
- message 최대 **300자**, history는 선택 (BE가 최근 8개만 AI로 전달)

**응답** 200 — 답변함 (`status: answered`)
```json
{
  "success": true,
  "message": "응답 성공",
  "data": {
    "status": "answered",
    "lang": "en",
    "answer": "You can use your laptop at Central Plaza on the 1st floor.\nPlease don't type in the quiet reading rooms.",
    "sources": [ { "type": "app_page", "page": "library_rules" } ]
  }
}
```

**응답** 200 — 모르는 질문 (`status: not_found`)
```json
{
  "success": true,
  "message": "응답 성공",
  "data": {
    "status": "not_found",
    "lang": "en",
    "answer": "I can't answer this question yet.\nIf you ask on QnA, a Sungshin student will answer.",
    "sources": []
  }
}
```
- `answer`는 줄바꿈(`\n`)이 있으니 `white-space: pre-line`으로 보여주세요
- `not_found`면 answer 아래에 **"QnA에 질문하기" 버튼**을 붙이면 좋아요
- `sources[].page` 값: `library_rules`, `library_hours`, `library_seat_guide`, `course_practice` → 앱 안 해당 안내 화면으로 연결
- `lang`: 실제 답변 언어. 지금은 **zh/mn 요청도 en으로 답해요** (ko/en만 직접 답변)
- AI 연결 전(mock)에는 `(Test reply) ...` 테스트 응답이 와요

**주요 실패**
- 400 `INVALID_INPUT` — 300자 초과 / 빈 메시지
- 429 `TOO_MANY_REQUESTS` — 1인당 분당 10회 초과
- 502 `CHATBOT_FAILED` — AI 실패 (`retryable: true`면 "다시 시도" 버튼)
- 💡 응답이 올 때까지 **전송 버튼을 잠가 주세요** (중복 전송 방지, AI 무료 한도 분당 15회)
