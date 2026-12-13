# AI 번역 (ai/)

성신 Q&A 앱의 글(질문 · 답변 · 댓글)을 ko · en · zh · mn 으로 번역하는 파이썬 함수입니다.
호출 흐름은 **FE → BE → `translate_content()`** 입니다. BE 가 글을 저장할 때 한 번 부르고, 번역은 DB 에 저장합니다.

## 폴더

```
ai/
├─ translator.py          번역 함수 translate_content()
├─ prompts/system_prompt.md   번역 지시문 ({{DICTIONARY}} 자리에 사전이 들어감)
├─ data/dictionary.csv    성신 은어 사전
├─ data/mock_responses.json   mock 모드 예시 응답 (21문장 실제 번역)
├─ schema.json            Gemini 응답 JSON 스키마
├─ requirements.txt
├─ .env.example
└─ tests/
   ├─ test_cases.json     테스트 문장 21개
   ├─ run_tests.py        자동 테스트
   └─ results/            테스트 결과 CSV (git 에 올리지 않음)
```

## 설치

Python 3.10 이상이 필요합니다. 저장소 루트에서:

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r ai/requirements.txt
```

## .env 설정

`ai/.env.example` 을 복사해 `ai/.env` 를 만들고 값을 채웁니다.

```
GEMINI_API_KEY=발급받은_키
GEMINI_MODEL=사용할_모델_이름
AI_MOCK=false
AI_MOCK_ERROR=
```

- 키는 [Google AI Studio](https://aistudio.google.com/apikey) 에서 발급합니다.
- `ai/.env` 는 `.gitignore` 에 들어 있어 커밋되지 않습니다. **키를 코드나 메시지에 붙여 넣지 마세요.**
- 모델 이름은 코드에 고정하지 않고 여기서만 바꿉니다.

## 사용 예시

```python
from translator import translate_content   # ai/ 폴더를 import 경로에 둘 것

result = translate_content({
    "type": "answer",
    "category": "학사",
    "title": None,
    "body": "정정 기간에 포탈에서 드랍하고 다른 과목 담으면 돼요!",
    "source_lang": None,
    "target_langs": ["ko", "en", "zh", "mn"],
})

if "error" in result:
    # result["error"]["retryable"] 가 True 면 다시 시도해도 됨
    ...
else:
    en = result["translations"]["en"]["body"]
```

언어별 동시 호출(속도 비교용): `translate_content(payload, parallel=True)`

## mock 모드 (BE · FE 연동용)

Gemini 를 부르지 않고 **미리 준비한 응답**을 바로 돌려주는 모드입니다.
API 키 없이, 할당량을 쓰지 않고, 기다림 없이 연동과 오류 화면을 만들 수 있습니다.

### 켜는 법

`ai/.env` 에 아래 한 줄만 있으면 됩니다. (`GEMINI_API_KEY` 는 비워도 됨)

```
AI_MOCK=true
```

환경변수로 직접 줘도 됩니다. 예: `AI_MOCK=true python app.py`

### 어떤 응답이 오나

| 입력 | 응답 |
|---|---|
| 본문이 `tests/test_cases.json` 의 21개 문장 중 하나와 같음 | 실제 Gemini 번역 결과 (`data/mock_responses.json`) |
| 그 밖의 본문 | `"[MOCK en] 원문"` 처럼 자리표시 번역. 원문 언어는 글자 종류로 추측 |
| 입력이 잘못됨 | 진짜와 똑같이 `INVALID_INPUT` |

- 응답 형식 · `target_langs` 처리 · 원문 언어 빼기는 진짜 모드와 같습니다.
- 내 컴퓨터에 `tests/results/` 가 있으면 그 최신 성공 결과도 예시로 씁니다.

### 오류를 일부러 내기

```
AI_MOCK=true
AI_MOCK_ERROR=AI_TIMEOUT
```

`AI_TIMEOUT` · `AI_RATE_LIMIT` · `AI_BAD_OUTPUT` · `AI_BLOCKED` · `INVALID_INPUT` 중 하나를 넣으면
모든 호출이 그 오류를 돌려줍니다. 메시지는 `[MOCK]` 으로 시작합니다. 비워 두면 정상 응답입니다.
(`INVALID_INPUT` 은 입력 검사를 통과한 뒤에 내므로, 진짜 입력 오류와 메시지가 다릅니다)

### BE 에서

```python
from translator import translate_content   # ai/ 폴더를 import 경로에 둘 것

result = translate_content(payload)        # 진짜 · mock 모두 같은 함수
if "error" in result:
    save_error(result["error"])             # retryable 이 true 면 나중에 다시 시도
else:
    save_translations(result["translations"])
```

- 코드는 바꿀 필요 없이 `.env` 의 `AI_MOCK` 만 바꾸면 진짜 ↔ mock 전환됩니다.
- 설정은 호출할 때마다 읽으므로 서버를 다시 켜지 않아도 환경변수 변경이 반영됩니다
  (`.env` 파일을 고친 경우는 서버를 다시 켜야 함).

### FE 에서

FE 는 BE API 만 부르므로 **BE 서버를 mock 모드로 켜 두면** 됩니다.

- 번역 결과 화면: `test_cases.json` 의 문장으로 글을 쓰면 실제 번역과 notes 가 나옵니다.
  (예: 답변 "명수스벅에서 카공하다가 3단언덕 등산해서 수업 가요" → notes 가 붙은 번역)
- 오류 화면: BE 를 `AI_MOCK_ERROR=AI_TIMEOUT` 등으로 켜고 글을 써 봅니다.
- mock 은 바로 응답하지만 **진짜 번역은 1~7초** 걸립니다. 로딩 화면은 진짜 모드로도 확인하세요.

## 입력 형식

```json
{
  "type": "question | answer | comment",
  "category": "학사 | 생활 | 수강신청",
  "title": "문자열 또는 null",
  "body": "문자열",
  "source_lang": null,
  "target_langs": ["ko", "en", "zh", "mn"]
}
```

| 검사 | 제한 |
|---|---|
| question title | 100자 |
| question · answer body | 1000자 |
| comment body | 300자 |
| body | 비어 있으면 안 됨 |

## 처리 순서

1. 입력 검사 (실패 → `INVALID_INPUT`)
2. 개인정보 가리기: 전화번호(010-1234-5678 등), 6자리-7자리 번호(주민 · 외국인등록번호) → `[가림]`
3. 사전 매칭: 글에 나온 용어만 `용어 | 뜻 | zh 표기 | mn 표기` 로 지시문에 넣음 (표기가 없으면 `-`). `갓○○` 는 "갓 + 한글" 패턴. 없으면 `(해당 없음)`
   - `dictionary.csv` 열: `term, category, meaning, handling, term_zh, term_mn, verified`
   - `term_zh` · `term_mn` 은 초안이며 `verified=false` 는 아직 원어민 검수 전이라는 뜻
4. Gemini 호출: temperature 0.2 · max_output_tokens 4096 · thinking 최저 · 도구 없음 · 10초 제한
5. 결과 정리
   - JSON 이 깨지면 1번 다시 시도, 또 실패하면 `AI_BAD_OUTPUT`
   - 원문 언어는 결과에서 뺌 (`other` 면 4개 모두)
   - 필요한 언어가 빠지면 `AI_BAD_OUTPUT`
   - ko 번역 notes 는 항상 `[]`, 원문이 ko 가 아니면 모든 notes 는 `[]`
   - notes 걸러내기: term 이 번역문에 없거나, original 이 사전의 "번역+설명" 용어가 아니거나,
     설명이 번역 언어로 쓰이지 않았으면(zh 는 한자, mn 은 키릴 문자 필요, en 은 한글·한자·키릴 없어야 함) 버림. 언어당 최대 2개
   - 걸러진 개수는 `ai.translator` 로거에 DEBUG 로 남음

## 출력 형식

성공:

```json
{
  "source_lang": "ko",
  "status": "translated",
  "translations": {
    "en": {"title": null, "body": "...", "notes": [
      {"term": "...", "original": "...", "explanation": "...", "source": "dictionary | ai"}
    ]},
    "zh": {"title": null, "body": "...", "notes": []},
    "mn": {"title": null, "body": "...", "notes": []}
  }
}
```

실패 (예외 대신 반환):

```json
{"error": {"code": "AI_TIMEOUT", "message": "한국어 설명", "retryable": true}}
```

| code | 뜻 | retryable |
|---|---|---|
| `AI_TIMEOUT` | 10초 초과 | true |
| `AI_RATE_LIMIT` | 요청이 많음 (HTTP 429 · 503) | true |
| `AI_BAD_OUTPUT` | 응답 형식 오류 · 언어 누락 · 그 밖의 서버 오류 | true |
| `AI_BLOCKED` | 안전 필터에 막힘 | false |
| `INVALID_INPUT` | 입력 검사 실패 | false |

## 테스트

저장소 루트에서:

```bash
python ai/tests/run_tests.py              # 한 번에 호출
python ai/tests/run_tests.py --parallel   # 언어별 동시 호출
python ai/tests/run_tests.py --repeat 3   # 문장마다 3번, 평균 시간
python ai/tests/run_tests.py --delay 13   # 호출 사이 13초 쉬기
python ai/tests/run_tests.py --stop-on-limit   # 한도(AI_RATE_LIMIT)에 걸리면 멈춤
```

- 결과: `ai/tests/results/날짜_시간_모델_모드.csv`
- 열: `id, direction, check, seconds, source_lang, notes_count, notes_before, notes_after, error, result_json` + 자동 확인 3개
  (`check_note_term_in_body` · `check_source_removed` · `check_ko_notes_empty`)
- 마지막에 평균 시간, 10초 넘은 개수, 오류 개수를 출력합니다.
- 무료 키는 `gemini-4-hydrogen` 기준 **분당 5회** 제한이 있습니다. 한 번에 호출은 `--delay 13`, `--parallel` 은 문장마다 4번 부르므로 `--delay 50` 정도를 주세요. 쉬는 시간은 걸린 시간에 넣지 않습니다.

## 남은 문제

- 테스트 20번(3단언덕): zh · mn notes 설명에서 수정캠퍼스를 `修井校区` · `Сүжон кампус` 처럼 지어낸 표기로 씀 (사전 뜻풀이에 `Sujeong Campus` 를 붙여도 그대로, flash-lite 기준)
- 같은 문장도 실행마다 표현이 조금씩 달라짐 (예: 명수스벅 → `Myeongsu Starbucks` 또는 `the cafe near the station`)
- `dictionary.csv` 의 `term_zh` · `term_mn` 은 초안 (`verified=false`). 원어민 검수 필요
