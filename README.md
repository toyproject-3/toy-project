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

실패하면 예외 대신 `{"error": {"code": "AI_TIMEOUT", "message": "...", "retryable": true}}` 를 돌려줍니다. 오류 코드는 [ai/README.md](ai/README.md) 의 「출력 형식」 참고.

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

## BE 연동 상세

입력 · 출력 형식, 오류 코드, mock 모드, 테스트 옵션은 [ai/README.md](ai/README.md) 에 있습니다.
