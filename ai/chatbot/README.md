# 수룡이 챗봇 (ai/chatbot/)

성신 가이드 앱의 "수룡이 AI" 챗봇 함수입니다. 앱에 있는 학교 안내 자료 안에서만 답하고, 자료에 없으면 QnA 질문하기로 연결해요.
호출 흐름은 **FE → BE `/api/chat` → `chat_answer()` → Gemini** 입니다. 번역(`ai/translator.py`)과 같은 방식이에요.

- 답변 언어: 한국어(ko)·영어(en). 설정이 zh·mn인 사용자는 영어로 답해요.
- 답변에는 문장마다 줄바꿈(`\n`)이 들어가요. FE는 `white-space: pre-line`으로 보여주세요.

## 폴더

```
ai/
├─ translator.py ...          (번역, 은재)
├─ .env                       번역·챗봇 공용 설정 (git에 올리지 않음)
└─ chatbot/                   (챗봇, 예담)
   ├─ __init__.py             from chatbot import chat_answer
   ├─ chatbot.py              chat_answer() 함수
   ├─ data/knowledge.json     챗봇이 답할 때 쓰는 학교 자료 (앱 화면 id별)
   ├─ data/suggested_questions.json   CB-01 추천 질문 (en·ko)
   ├─ tests/test_chatbot.py   자동 테스트 (키 없이 실행)
   ├─ eval/                   테스트 질문 30개 채점 (실제 Gemini 사용)
   ├─ server.py               (선택) BE가 파이썬이 아닐 때 작은 서버로 띄우기
   └─ requirements.txt
```

## 설치

번역과 같은 가상환경을 써요. 저장소 루트에서:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r ai/requirements.txt -r ai/chatbot/requirements.txt
```

## .env 설정

번역과 같은 **`ai/.env`** 를 써요. 챗봇은 아래 한 줄만 추가하면 돼요.

```
GEMINI_API_KEY=발급받은_키          # 번역과 같은 키
GEMINI_MODEL=번역_모델               # 번역용 (챗봇은 이 값을 쓰지 않아요)
CHATBOT_MODEL=gemini-3.5-flash-lite  # 챗봇용 ← 추가
AI_MOCK=false
AI_MOCK_ERROR=
```

- 챗봇은 `CHATBOT_MODEL`을 따로 써요. 번역(3.1 Flash Lite)과 모델이 달라서 무료 한도가 겹치지 않아요. 비워 두면 `gemini-3.5-flash-lite`를 써요.
- `ai/chatbot/.env`가 있으면 그걸 먼저 읽고, 없으면 `ai/.env`를 읽어요. 서버 환경 변수가 있으면 그 값이 우선이에요.
- `.env`는 저장소 루트 `.gitignore`에 들어 있어 커밋되지 않아요. **키를 코드나 메시지에 붙여 넣지 마세요.**

## BE에서 쓰는 법

```python
from chatbot import chat_answer      # ai/ 폴더를 import 경로에 둘 것 (번역과 같음)

result = chat_answer(
    message="Where can I use my laptop in the library?",
    lang="en",          # 사용자 설정 언어 (ko/en/zh/mn). 온보딩 전이면 None
    history=[],         # FE가 보낸 최근 대화 [{role: "user"|"assistant", content}], 최대 8개
)
# result를 /api/chat 공통 응답 { success, message, data }의 data에 그대로 넣어 주세요
```

응답에는 항상 `status`가 있어요. FE는 이 값 하나로 화면을 골라요.

| status | 예시 | FE 화면 (피그마) |
| --- | --- | --- |
| `answered` | `{"status":"answered","lang":"en","answer":"…","sources":[{"type":"app_page","page":"library_rules"}]}` | CB-02 대화: 답변 + 출처 카드 |
| `not_found` | `{"status":"not_found","lang":"ko","answer":"이 질문은 아직 답하기 어려워요.\nQnA에 물어보면 재학생이 답해줘요.","sources":[]}` | CB-02 답변불가 + [QnA에 질문하기] |
| `error` | `{"status":"error","error":{"code":"AI_RATE_LIMIT","message":"…","retryable":true},"sources":[…]}` | CB-02 오류 + [다시 시도] (오류 종류와 상관없이 같은 화면) |

- 출처 `page` 값: `library_rules`, `library_hours`, `library_seat_guide`, `course_practice` (FE 화면 id와 맞춰야 해요)
- 오류 코드(`error.code`)는 로그용이에요: `INVALID_INPUT`, `AI_TIMEOUT`, `AI_RATE_LIMIT`, `AI_BAD_OUTPUT`, `AI_BLOCKED`, `AI_NOT_CONFIGURED`(키 없음·잘못된 키·권한·없어진 모델)
- 분당 한도(무료 15번)에 걸리면 `AI_RATE_LIMIT`로 와요. BE에서 사용자당 호출 제한을 두면 좋아요.

## mock 모드 (BE · FE 연동용)

번역과 같은 설정이에요. `ai/.env`에 `AI_MOCK=true`만 있으면 Gemini를 부르지 않고 예시 답을 바로 돌려줘요. 키와 한도가 필요 없어요.

| 입력 | 응답 |
| --- | --- |
| 도서관·수강신청 관련 질문 | 그 앱 화면의 예시 답 + 출처 카드 (`answered`) |
| 그 밖의 질문 (예: 기숙사) | `not_found` |
| 빈 질문, 300자 초과 | 진짜와 같이 `INVALID_INPUT` |

`AI_MOCK_ERROR=AI_RATE_LIMIT`처럼 오류 코드를 넣으면 모든 질문이 그 오류를 돌려줘요 (`error.detail`이 `[MOCK]`으로 시작해요). 오류 화면을 만들 때 써요.

## 테스트

```bash
cd ai/chatbot
python -m pytest tests -q   # 자동 테스트 37개 (키 없이 실행)
python chatbot.py           # 터미널에서 직접 대화해보기 (키 필요)
python eval/run_eval.py     # 테스트 질문 30개 채점 (키 필요, 2~3분)
```

## 자료 고치기

챗봇은 `data/knowledge.json`에 있는 내용으로만 답해요. 지금 자료는 앱 화면(디자인 v4)에서 옮긴 거라, FE i18n 원문으로 바꾸면 좋아요. 자료를 바꾸면 `eval/run_eval.py`로 점수가 떨어지지 않았는지 확인해요.
