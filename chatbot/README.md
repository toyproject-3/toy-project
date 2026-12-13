# 수룡이 챗봇 (ai/chatbot)

성신 가이드 앱의 "수룡이 AI" 챗봇이에요. 앱에 있는 학교 안내 자료 안에서만 답하고, 자료에 없으면 "잘 모르겠어요"라고 한 뒤 QnA 질문하기로 연결해요.
입출력 형식은 노션의 "AI 파트 API 명세 (수룡이 챗봇)"과 같아요.

**답변 언어는 영어(en)·한국어(ko) 2개예요.** (팀 결정)
- `lang="ko"` → 한국어, `lang="en"` → 영어로 답해요.
- 앱 설정이 중국어(`zh`)·몽골어(`mn`)인 사용자는 `lang`을 그대로 넘겨도 돼요. 영어로 답해요.
- `lang=None`(온보딩 전)이면 한국어 질문엔 한국어, 그 밖의 언어 질문엔 영어로 답해요.
- 답변은 문장마다 줄바꿈(`\n`)이 들어가요. FE에서 `white-space: pre-line`으로 보여주세요.

## 폴더 구성

```
ai/chatbot/
  chatbot.py          chat_answer() 함수 (BE가 호출하는 것)
  data/knowledge.json 챗봇이 답할 때 쓰는 학교 자료 (페이지 id별)
  data/suggested_questions.json  CB-01 추천 질문 (en·ko, FE i18n용)
  server.py           (선택) BE가 Python이 아닐 때 함수를 작은 서버로 띄우는 파일
  tests/              가짜 Gemini로 하는 자동 테스트 (키 없이 실행)
  eval/               테스트 질문 30개와 채점 스크립트 (실제 Gemini 사용)
  requirements.txt
  .env.example        API 키 이름 예시 (진짜 키는 .env에만)
```

## 처음 실행하기 (Python 3.10 이상)

```bash
cd ai/chatbot
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Windows: copy .env.example .env
```

`.env`를 열어서 `GEMINI_API_KEY=` 뒤에 키를 넣어요. **`.env`는 절대 GitHub에 올리지 않아요.** (`.gitignore`에 들어 있어요)

`.env`는 `ai/chatbot/.env`를 먼저 찾고, 없으면 `ai/.env`를 찾아요. 번역과 키를 같이 쓰면 `ai/.env` 하나만 두면 돼요. 서버 환경 변수에 이미 값이 있으면 그 값을 우선해요.

```bash
python -m pytest tests -q   # 자동 테스트 (키 없이 돌아가요)
python chatbot.py           # 터미널에서 직접 대화해보기
python eval/run_eval.py     # 테스트 질문 30개로 채점 (키 필요, 1~2분)
```

## BE에서 쓰는 법

```python
from chatbot import chat_answer

result = chat_answer(
    message="Where can I use my laptop in the library?",
    lang="en",            # 사용자 설정 언어(ko/en, zh·mn이면 영어로 답함). 온보딩 전이면 None
    history=[             # FE가 보낸 최근 대화, 없으면 []
        {"role": "user", "content": "…"},
        {"role": "assistant", "content": "…"},
    ],
)
```

성공하면:

```json
{
  "status": "answered",
  "lang": "en",
  "answer": "You can type on your laptop at Central Plaza on the 1st floor. …",
  "sources": [{ "type": "app_page", "page": "library_rules" }]
}
```

실패하면 `status`가 `"error"`예요. FE는 `retryable`로 화면을 나눠요 (`true` → [다시 시도], `false` → [QnA에 질문하기]):

```json
{
  "status": "error",
  "error": { "code": "AI_RATE_LIMIT", "message": "잠시 후 다시 물어봐 주세요", "retryable": true, "detail": "…" },
  "sources": [{ "type": "app_page", "page": "library_rules" }]
}
```

| code | 뜻 | retryable |
| --- | --- | --- |
| `INVALID_INPUT` | 빈 질문, 300자 초과, ko·en·zh·mn이 아닌 언어 코드 | X |
| `AI_TIMEOUT` | 10초 초과, Gemini 서버 오류, 연결 끊김 | O |
| `AI_RATE_LIMIT` | Gemini 호출 한도 초과 (번역과 키를 같이 써요) | O |
| `AI_BAD_OUTPUT` | 답 형식이 2번 연속 틀림(O), 그 밖의 예상 못 한 오류(X) | 경우에 따라 |
| `AI_BLOCKED` | 안전 필터에 걸린 내용 | X |
| `AI_NOT_CONFIGURED` | 키가 없거나 잘못됨(400 API_KEY_INVALID), 키 권한·무료 사용 불가(403), 없어진 모델 이름(404) | X |

- `detail`은 로그 확인용이에요. FE 화면에는 보여주지 않아요.
- BE가 Python이 아니면 `server.py`를 띄워서 `POST http://localhost:8001/chat`으로 같은 JSON을 보내면 돼요. 이 서버는 BE 서버 안에서만 쓰고 밖에 열지 않아요.

## 자료 고치기

챗봇은 `data/knowledge.json`에 있는 내용으로만 답해요.

- 지금 자료는 앱 화면(디자인 v4)에서 옮긴 1차 자료예요. **미배님 FE i18n 원문으로 바꿔 주세요.**
- `page` 값은 FE가 카드를 눌렀을 때 이동할 화면 id예요. FE에서 쓰는 실제 이름과 같아야 해요.
- `keywords`는 Gemini가 실패했을 때 관련 카드를 고르는 데 써요. 너무 흔한 단어(예: "신청")는 넣지 마세요.
- 자료를 추가하면 `eval/run_eval.py`를 다시 돌려 점수가 떨어지지 않았는지 확인해요.

## 아직 남은 일

- [ ] 실제 키로 `eval/run_eval.py` 돌려서 점수 기록하기
- 모델 이름: `gemini-2.5-flash`는 새 사용자에게 막혀서(404) 기본값을 `gemini-3.5-flash-lite`로 바꿨어요. 또 404가 나오면 AI Studio에서 이름을 확인해 `.env`의 `GEMINI_MODEL`을 바꿔요.
- [ ] FE 페이지 id 확인 (`library_rules`, `library_hours`, `library_seat_guide`, `course_practice`)
- [x] 추천 질문을 자료로 답할 수 있는 질문으로 교체 (`data/suggested_questions.json`) → FE 반영 필요
- [ ] (2차) 채택된 QnA 답변을 자료에 추가
