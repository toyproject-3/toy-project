# 성신 선배 통역사 — 수룡이랑 AI 번역 Q&A

> GDGoC SSWU 8기 토이프로젝트 「수룡이랑」(팀 버디즈) · AI/ML 파트 · 2026

외국인 재학생과 한국인 재학생이 **각자의 언어로 묻고 답할 수 있게** 해 주는 Q&A 번역 모듈입니다.
학교 은어·줄임말은 뜻을 풀어서 옮기고, 한국 대학 문화를 알아야 이해되는 용어에는 **문화 설명(notes)** 을 따로 붙입니다.

- 지원 언어: 영어(en) · 중국어(zh) · 몽골어(mn) ↔ 한국어(ko)
- 모델: Gemini 3.1 Flash-Lite (무료 등급). 모델 이름은 코드에 고정하지 않고 `.env` 의 `GEMINI_MODEL` 에서 정합니다
- 평균 응답 2.1초 · 테스트 문장 21개 통과 · 평균 품질 4.7 / 5

---

## 1. 왜 만들었나

번역기로 직역하면 "올클", "학고", "정정 기간" 같은 학교 용어가 그대로 남거나 엉뚱하게 번역됩니다.
지금 유학생은 커뮤니티는 에브리타임, 번역은 파파고를 따로 써야 하고, 그래도 학교 맥락은 알 수 없습니다.

그래서 글자만 바꾸는 번역이 아니라, **선배가 옆에서 "이건 이런 뜻이야" 하고 풀어 주는 번역**을 목표로 했습니다.

| 원문 | 일반 번역기 | 성신 선배 통역사 |
|---|---|---|
| 명수스벅에서 카공하다가 3단언덕 등산해서 수업 가요 | I've been studying at the Starbucks in Myeongsu, and now I'm heading to class—which means trekking up the "three-tier hill." | I'm studying at **Myeongsu Starbucks** and then hiking up the **3-dan hill** to get to class.<br>📌 *Myeongsu Starbucks: A nickname for a specific Starbucks near Sungshin Women's University Station.*<br>📌 *3-dan hill: A steep hill located on the Sujeong Campus.* |

---

## 2. 주요 기능

- **양방향 번역**: 유학생 질문(en·zh·mn) → 한국어, 재학생 답변(ko) → 유학생 언어
- **은어 사전 86개**: 단어마다 처리 방식을 미리 정해 둠
  - `번역+설명` — 번역하고 notes로 문화 설명 추가 (예: 정정 기간)
  - `풀어서 번역` — 줄임말을 원래 뜻으로 풀어서 번역
  - `그대로 유지` — 고유명사 등은 바꾸지 않음
- **구조화된 출력**: 번역문과 문화 설명을 JSON으로 함께 반환 → FE에서 AI 번역 라벨, 원문/번역 토글, 문화 설명을 바로 표시
- **mock 모드**: API 키 없이, 무료 한도를 쓰지 않고 BE·FE가 연동 테스트 가능 (오류 상황 재현 포함)

---

## 3. 동작 방식

```
사용자 글 ──▶ translate_content(payload)
                 │
                 ├─ 입력 검사 · 개인정보 가리기 (전화번호 등 → [가림])
                 ├─ 지시문(system prompt) + 글에 나온 은어만 사전에서 골라 넣기 + JSON 스키마
                 ├─ Gemini 3.1 Flash-Lite 호출 (10초 제한)
                 └─ 출력 검수 필터
                      · 사전에서 "번역+설명"인 용어만 notes 허용
                      · notes가 번역 대상 언어로 쓰였는지 검사
                      · 언어당 notes 최대 2개
                 ▼
          { source_lang, translations: { en, zh, mn ... } }
```

지시문 · 사전 · 스키마는 코드와 분리해 두었습니다. 번역 규칙을 바꿀 때 코드를 건드리지 않고 파일만 수정하면 됩니다.

### 출력 예시

```json
{
  "source_lang": "ko",
  "status": "translated",
  "translations": {
    "en": {
      "title": null,
      "body": "You can just drop the course on the portal during the add-drop period and add a different one!",
      "notes": [
        {
          "term": "add-drop period",
          "original": "정정 기간",
          "explanation": "The period after the semester starts when you can change your registered courses.",
          "source": "dictionary"
        }
      ]
    },
    "zh": { "title": null, "body": "...", "notes": [] },
    "mn": { "title": null, "body": "...", "notes": [] }
  }
}
```

실패하면 예외 대신 `{"error": {"code": "AI_TIMEOUT", "message": "...", "retryable": true}}` 를 돌려줍니다. 오류 코드는 아래 [BE 연동 상세](#be-연동-상세) 참고.

---

## 4. 시작하기

### 요구 사항
- Python 3.10 이상
- Gemini API 키 ([Google AI Studio](https://aistudio.google.com/apikey)에서 무료 발급)

### 설치

```bash
git clone https://github.com/toyproject-3/toy-project.git
cd toy-project
pip install -r ai/requirements.txt
```

### 환경 변수

`ai/.env.example` 을 복사해 `ai/.env` 를 만들고 값을 채웁니다. `ai/.env` 는 커밋되지 않습니다.

```
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=사용할_모델_이름
```

### 사용 예시

```python
from translator import translate_content   # ai/ 폴더를 import 경로에 둘 것

result = translate_content({
    "type": "answer",                  # question | answer | comment
    "category": "학사",
    "title": None,
    "body": "정정 기간에 포탈에서 드랍하고 다른 과목 담으면 돼요!",
    "source_lang": None,               # 원문 언어는 Gemini 가 감지해서 결과에 넣어 줌
    "target_langs": ["ko", "en", "zh", "mn"],
})

if "error" in result:
    print(result["error"])
else:
    print(result["translations"]["en"]["body"])
    print(result["translations"]["en"]["notes"])
```

### mock 모드

`ai/.env` 에 아래 한 줄을 넣으면 Gemini 를 부르지 않고 미리 준비한 응답을 돌려줍니다. (API 키 없어도 됨)

```
AI_MOCK=true
AI_MOCK_ERROR=AI_TIMEOUT   # 오류 화면을 만들 때만. 비워 두면 정상 응답
```

### 자동 테스트

21개 테스트 문장을 한 번에 돌리고 응답 시간을 측정합니다. 저장소 루트에서:

```bash
python ai/tests/run_tests.py
```

결과는 `ai/tests/results/` 에 CSV 로 저장됩니다 (git 에 올리지 않음).

---

## 5. 폴더 구조

```
ai/
├── translator.py              # translate_content()
├── prompts/system_prompt.md   # system prompt (v2.2)
├── data/dictionary.csv        # 86개 용어 + 처리 방식 + zh/mn 표기
├── data/mock_responses.json   # mock 모드 예시 응답 (21문장 실제 번역)
├── schema.json                # 출력 JSON 스키마
├── tests/test_cases.json      # 테스트 문장 21개
├── tests/run_tests.py         # 21문장 자동 테스트
├── .env.example
└── requirements.txt
```

---

## 6. 개발 과정

모델을 새로 학습시키지 않고, 이미 똑똑한 LLM에게 **업무 매뉴얼(지시문) · 단어장(은어 사전) · 모의고사(테스트 문장)** 를 주고 점수가 오를 때까지 고쳐 가는 방식으로 개발했습니다.

### ① 방향 정하기
| 결정 | 이유 |
|---|---|
| 고정 UI는 FE i18n, Q&A 글만 AI가 번역 | 크롬 자동번역은 앱이 통제할 수 없고 React 화면을 깨뜨림 |
| 구글 번역 API 대신 Gemini(LLM) | 은어 풀이와 문화 설명을 JSON으로 함께 받을 수 있음 |
| 에타 크롤링 대신 직접 수집·공개 자료·팀원 인터뷰 | 에브리타임 약관이 봇 접근을 금지함 |
| API 명세 초안을 먼저 작성 → BE가 반영 | 데이터 모양을 먼저 맞춰야 팀이 같이 움직일 수 있음 |

### ② 재료 만들기
- **은어 사전 86개**: 단어만 메모하고 뜻·예문은 새로 작성
- **테스트 문장 21개**: 4개 방향(en·zh·mn → ko, ko → 외국어) + 짧은 댓글 + 프롬프트 인젝션 보안 테스트
- 교수님 실명, 연예인 소문 등 앱에 들어가면 안 되는 정보는 처음부터 제외

### ③ 프롬프트 다듬기 (AI Studio)
21문장을 하나씩 돌리며 점수(1~5)와 시간을 기록하고, 원인별로 고쳤습니다.
- 단어를 모름 → 사전에 추가
- 규칙을 안 지킴 → 지시문 수정 (v1 → v2 → v2.1 → v2.2)

대표 개선: notes가 과하게 붙던 문장이 **14.6초 → 5.8초**, 점수 **3점 → 5점**

### ④ 모델 선택 (실측)
| 모델 | 결과 | 결정 |
|---|---|---|
| hydrogen | 품질 좋음, 평균 4.6초, 하루 20회 한도 | 무료로는 서비스 불가 |
| flash | 6문장 모두 10초 초과 | 제외 |
| **3.1 flash-lite** | **평균 2.1초, 시간 초과 0, 하루 500회** | ✅ 채택 |

flash-lite의 약점(notes 남발, 설명 언어 섞임)은 코드 필터로 보완했고,
중국어·몽골어 표기를 사전에 추가해 본문에 영어가 섞이던 문제를 **16건 → 0건**으로 줄였습니다.

---

## 7. 결과

| 항목 | 수치 |
|---|---|
| 평균 품질 점수 | 4.7 / 5 |
| 평균 응답 시간 | 2.1초 |
| 시간 초과 | 0건 |
| 테스트 문장 | 21 / 21 통과 (보안 테스트 포함) |
| 본문 영어 혼입 | 16건 → 0건 |

---

## 8. 협업 · 운영

- **한도 관리**: 번역(3.1 flash-lite)과 챗봇(3.5 flash-lite)이 서로 다른 모델을 써서 무료 한도가 겹치지 않음
- **보안**: push 전 `.env`, API 키, 테스트 결과 파일이 올라가지 않는지 확인
- **브랜치**: backend 기준으로 `ai/` 폴더만 담은 브랜치에서 PR #1 생성 (충돌 0)

---

## 담당

| 이름 | 역할 |
|---|---|
| 유은재 | AI 번역 Q&A (프롬프트·은어 사전·테스트·번역 모듈) |
| 예담 | AI 챗봇 「수룡이」 |

---

# BE 연동 상세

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

- 같은 문장도 실행마다 표현이 조금씩 달라짐 (예: 명수스벅 → `Myeongsu Starbucks` 또는 `the cafe near the station`)
- `dictionary.csv` 의 `term_zh` · `term_mn` 은 초안 (`verified=false`). 원어민 검수 필요
