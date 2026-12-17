# 공통 규칙 · 오류 코드

> BE: Spring Boot + MySQL · **v2 (구현 완료 기준)** · 최종 수정: 2026-12-13
> Swagger: `{Base URL}/swagger-ui/index.html` — 모든 API를 브라우저에서 바로 호출해 볼 수 있습니다.

---

## 1. 공통 규칙

**Base URL**: 로컬 `http://localhost:8080` / 배포 주소는 팀 노션 참고
**CORS 허용**: `http://localhost:5173` + 배포된 FE 주소
**인증**: 로그인 API를 뺀 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 (Google ID 토큰 → BE가 자체 JWT 발급)
**AI 호출**: FE는 AI를 직접 호출하지 않고 BE API를 거칩니다 (Gemini 키는 BE에만 보관)

### 주요 정책
| 항목 | 내용 |
|---|---|
| 조회 수 | 질문 상세 조회 시 +1. 작성자 본인 제외, 같은 사용자는 하루 1회만 |
| 번역 | 글 저장 시 BE가 AI 함수 `translate_content()`를 1번 호출해 4개 언어를 DB에 저장. 조회 시 `?lang=` 언어 하나만 반환. 원문 언어는 AI 자동 감지 |
| 번역 시점 | **질문**: 저장 전에 번역 (최대 10초, 미리보기 결과 재사용) / **답변·댓글**: 먼저 저장·응답하고 BE가 바로 이어서 번역 (`pending` → 보통 몇 초 뒤 `translated`) |
| 번역 실패 | 원문으로 등록하고 `translationStatus: "failed"` → FE는 "번역 준비 중" 표시. BE가 1분 간격 최대 3번 재시도. 질문이 안전 필터(`AI_BLOCKED`)에 걸리면 등록 거부(400) |
| 검색 | 원문 + 번역문(제목·본문)을 함께 검색 |
| 역할 | 최초 1회 설정 후 변경 불가, 권한은 서버 DB 기준으로 판단 |
| 알림 갱신 | 화면 진입 시 조회 + 30초 주기 조회(폴링) |
| 알림 종류 | 답변(`ANSWER`)·댓글(`COMMENT`)·좋아요(`QUESTION_LIKE`/`ANSWER_LIKE`)·수강신청 D-day(`DDAY`, 7일 전·1일 전·당일). 내가 한 일은 알림 없음, 좋아요 취소 시 알림 삭제, 설정에서 끈 종류는 생성 안 함 |
| 호출 제한 | 번역 미리보기 1인당 분당 5회, 챗봇 1인당 분당 10회 (초과 시 429) |
| 수정·삭제 | 질문은 답변 달리기 전, 답변은 채택 전까지만 본인이 수정·삭제 가능. 수정하면 다시 번역. 댓글 수정·삭제는 MVP에서 제외 |

### 값 형식 (FE 기존 값 그대로 사용 → FE 수정 최소화)
| 항목 | 값 |
|---|---|
| role | `"exchange"`(유학생) / `"local"`(재학생) |
| language | `"ko"` / `"en"` / `"zh"` / `"mn"` |
| category | `"학사"` / `"생활"` / `"수강신청"` — FE `data.ts`·AI 명세와 같은 값 (화면 표시는 FE가 i18n으로 번역) |
| 시간 | ISO 8601 (`"2026-12-06T15:00:00+09:00"`) → **"2시간 전" 표시는 FE에서 계산** |
| translationStatus | `"translated"` / `"same-language"` / `"pending"` / `"failed"` |

### 페이지네이션
요청: `?page=0&size=20` (page는 0부터)
```json
{ "content": [ ... ], "page": 0, "size": 20, "totalElements": 42, "hasNext": true }
```

### 공통 응답 형식
```json
// 성공
{ "success": true, "message": "조회 성공", "data": { ... } }
// 실패
{ "success": false, "code": "QUESTION_NOT_FOUND", "message": "질문을 찾을 수 없습니다." }
```
> 아래 예시의 객체들은 성공 응답의 `data` 안에 들어갑니다.
| HTTP | 언제 |
|---|---|
| 400 | 입력값 오류 (글자 수 초과 등) — `code: "INVALID_INPUT"` |
| 401 | 토큰 없음·만료 — FE는 로그인 화면으로 이동 |
| 403 | 권한 없음 (예: 재학생이 질문 작성, 남의 질문 답변 채택) |
| 404 | 대상 없음 |
| 409 | 중복·상태 충돌 (이미 채택됨, 이미 좋아요 누름, 답변 달린 질문 수정) |
| 429 | 호출 횟수 초과 (번역 미리보기·챗봇) |
| 502 | AI 실패 (번역 미리보기·챗봇) — `retryable: true`면 다시 시도 가능 |

### 오류 코드 전체 목록
| HTTP | code | 메시지 | 언제 |
|---|---|---|---|
| 400 | `INVALID_INPUT` | (상황별 메시지) | 필수값 누락, 글자 수 초과, 잘못된 role·language·category, JSON 형식 오류 |
| 400 | `CONTENT_BLOCKED` | 부적절한 내용이 포함되어 있어 등록할 수 없습니다. | 질문 작성·번역 미리보기에서 AI 안전 필터에 걸림 |
| 400 | `ANSWER_NOT_IN_QUESTION` | 이 질문에 달린 답변이 아닙니다. | 채택 시 다른 질문의 답변 id |
| 401 | `UNAUTHORIZED` | 로그인이 필요합니다. | 토큰 없음·만료·위조 |
| 401 | `INVALID_GOOGLE_TOKEN` | 유효하지 않은 Google 토큰입니다. | Google 로그인 실패 |
| 403 | `ONBOARDING_REQUIRED` | 역할과 언어를 먼저 설정해주세요. | 온보딩 전에 글 작성 |
| 403 | `ROLE_NOT_ALLOWED` | 재학생은 질문을 작성할 수 없습니다. 등 | 역할에 맞지 않는 작성 |
| 403 | `NOT_QUESTION_OWNER` | 질문 작성자만 채택할 수 있습니다. | |
| 403 | `NOT_NOTIFICATION_OWNER` | 내 알림이 아닙니다. | |
| 403 | `DEV_LOGIN_DISABLED` | 개발용 로그인이 꺼져 있습니다. | 배포 서버에서 개발용 로그인 호출 |
| 403 | `NOT_CONTENT_OWNER` | 본인이 작성한 글만 수정·삭제할 수 있습니다. | 남의 질문·답변 수정·삭제 |
| 404 | `USER_NOT_FOUND` · `QUESTION_NOT_FOUND` · `ANSWER_NOT_FOUND` · `NOTIFICATION_NOT_FOUND` | ○○을 찾을 수 없습니다. | |
| 404 | `LIKE_NOT_FOUND` | 좋아요를 누르지 않았습니다. | 누르지 않은 좋아요 취소 |
| 404 | `NOT_FOUND` | 요청한 주소를 찾을 수 없습니다. | 없는 URL |
| 409 | `ROLE_ALREADY_SET` | 이미 역할이 설정되어 있습니다. | 온보딩 두 번 |
| 409 | `ALREADY_ACCEPTED` | 이미 채택된 답변이 있습니다. | |
| 409 | `ALREADY_LIKED` | 이미 좋아요를 눌렀습니다. | |
| 409 | `DUPLICATE_REQUEST` | 이미 처리된 요청입니다. | 같은 요청이 거의 동시에 두 번 |
| 409 | `QUESTION_HAS_ANSWERS` | 답변이 달린 질문은 수정·삭제할 수 없습니다. | 질문 수정·삭제 |
| 409 | `ANSWER_ACCEPTED` | 채택된 답변은 수정·삭제할 수 없습니다. | 답변 수정·삭제 |
| 429 | `TOO_MANY_REQUESTS` | 잠시 후 다시 시도해주세요. | |
| 500 | `INTERNAL_ERROR` | 서버 오류가 발생했습니다. | 예상하지 못한 오류 (BE에 알려주세요) |
| 500 | `GOOGLE_LOGIN_NOT_CONFIGURED` | Google 로그인 설정이 없습니다. | 서버에 Google Client ID 미설정 |
| 502 | `TRANSLATION_FAILED` | 번역에 실패했어요. 원문으로 등록할 수 있어요. | 번역 미리보기 AI 실패 (`retryable: true`) |
| 502 | `CHATBOT_FAILED` | 수룡이가 지금 답변할 수 없어요. 잠시 후 다시 시도해주세요. | 챗봇 AI 실패 (`retryable: true`) |

### 글자 수 제한 (서버에서 검증)
| 항목 | 최대 |
|---|---|
| 질문 제목 | 100자 |
| 질문 본문 | 1,000자 |
| 답변 | 1,000자 |
| 댓글 | 300자 |
| 챗봇 메시지 | 300자 |

---

## 2. 데이터 구조 (응답 공통 객체)

### Author (작성자)
```json
{ "id": 3, "name": "An", "role": "exchange" }
```

### 원문·번역 (질문·답변·댓글 공통, AI 파트 명세 기준)
조회 API는 **보는 사람 언어 하나만** 골라서 내려줍니다 (`?lang=en`, 생략 시 사용자 언어 설정).

```json
{
  "sourceLanguage": "ko",
  "original":   { "title": "...", "body": "..." },
  "translated": { "title": "...", "body": "...", "notes": [ ... ] },
  "translationStatus": "translated"
}
```
| translationStatus | 뜻 | FE 표시 |
|---|---|---|
| `translated` | 정상 번역 | "AI 번역" 라벨 + [원문 \| 번역] 토글 |
| `same-language` | 원문 언어 = 보는 사람 언어 (`translated: null`) | 라벨·토글 없이 원문 |
| `pending` | 답변·댓글 작성 직후 번역 중 (`translated: null`) | 원문 + "번역 중" (몇 초 뒤 다시 조회하면 `translated`) |
| `failed` | 번역 실패, BE가 재시도 중 (`translated: null`) | 원문 + "번역 준비 중" |

- 답변·댓글은 `title` 없이 `body`만 있습니다. 목록 API는 `title`만 내려줍니다.

### notes (문화 설명)
```json
"notes": [
  {
    "term": "add/drop period",
    "original": "정정 기간",
    "explanation": "About one week after the semester starts, when you can add or drop courses on the school portal.",
    "source": "dictionary"
  }
]
```
| 필드 | 뜻 | FE 사용처 |
|---|---|---|
| `term` | 번역문 안에 그대로 있는 문자열 | 이 문자열을 찾아 첫 번째에만 밑줄 |
| `original` | 한국어 원문 표현 | 툴팁 제목 옆 괄호 (선택) |
| `explanation` | 보는 사람 언어로 쓴 설명 (1~2문장) | 툴팁 본문 |
| `source` | `dictionary` / `ai` | 표시 안 함 |
- 한국어 글을 외국어로 옮길 때만 붙습니다. 한 글당 최대 3개, 없으면 `[]`.

### Question (질문 상세) — 보는 사람 An(en) 기준
```json
{
  "id": 1,
  "category": "학사",
  "author": { "id": 3, "name": "An", "role": "exchange" },
  "sourceLanguage": "en",
  "original": { "title": "Can I change my courses during the add/drop period?", "body": "I registered for a marketing class..." },
  "translated": null,
  "translationStatus": "same-language",
  "likeCount": 5,
  "likedByMe": false,
  "viewCount": 12,
  "answerCount": 1,
  "acceptedAnswerId": null,
  "isMine": true,
  "createdAt": "2026-12-06T13:00:00+09:00"
}
```

### Answer (답변)
```json
{
  "id": 11,
  "questionId": 1,
  "author": { "id": 7, "name": "김성신", "role": "local" },
  "sourceLanguage": "ko",
  "original": { "body": "정정 기간에 학교 포털에서 기존 과목을 취소하고..." },
  "translated": { "body": "You can cancel the old course... during the add/drop period.", "notes": [ { "term": "add/drop period", "...": "..." } ] },
  "translationStatus": "translated",
  "likeCount": 2,
  "likedByMe": false,
  "isAccepted": false,
  "commentCount": 1,
  "createdAt": "2026-12-06T14:00:00+09:00"
}
```

### Comment (댓글)
```json
{
  "id": 101,
  "answerId": 11,
  "author": { "id": 7, "name": "김성신", "role": "local" },
  "sourceLanguage": "ko",
  "original": { "body": "도움이 됐다니 다행이에요!" },
  "translated": { "body": "Glad it helped!", "notes": [] },
  "translationStatus": "translated",
  "createdAt": "2026-12-06T14:10:00+09:00"
}
```
> 댓글은 **답변에 달립니다.** 유학생·재학생 모두 작성할 수 있습니다.

### Notification (알림) — FE `AnswerNotification`과 같은 모양
```json
{
  "id": 55,
  "questionId": 1,
  "answerId": 11,
  "questionTitle": "Can I change my courses during the add/drop period?",
  "authorName": "김성신",
  "authorRole": "local",
  "isRead": false,
  "createdAt": "2026-12-06T14:00:00+09:00"
}
```
> `questionTitle`은 받는 사람 언어로 번역된 제목입니다 (번역이 없으면 원문).

---
