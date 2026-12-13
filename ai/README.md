# AI 번역 (ai/)

성신 Q&A 앱의 글(질문 · 답변 · 댓글)을 ko · en · zh · mn 으로 번역하는 파이썬 함수입니다.
호출 흐름은 **FE → BE → `translate_content()`** 입니다. BE 가 글을 저장할 때 한 번 부르고, 번역은 DB 에 저장합니다.

## 폴더

```
ai/
├─ translator.py          번역 함수 translate_content()
├─ prompts/system_prompt.md   번역 지시문 ({{DICTIONARY}} 자리에 사전이 들어감)
├─ data/dictionary.csv    성신 은어 사전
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
