"""수룡이 챗봇: chat_answer()

명세서: "AI 파트 API 명세 (수룡이 챗봇)"
BE가 질문마다 chat_answer()를 한 번 호출하고, 돌려받은 dict를
공통 응답 형식 { success, message, data }의 data에 넣어 FE에 보내요.

동작 순서
1. 입력 확인 (빈 질문, 300자 초과, 지원하지 않는 언어 → INVALID_INPUT)
2. 질문 단어로 관련 앱 페이지를 미리 찾아둠 (실패했을 때 카드로 쓰려고, 키 없이 동작)
3. 학교 자료 전체 + 규칙을 시스템 지시로 넣고 Gemini에게 JSON으로 답을 받음
4. 답을 검사해서 정해진 형식으로 돌려줌. 실패하면 오류 형식으로 돌려줌
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# 설정값 (명세서의 숫자와 같아요)
# ---------------------------------------------------------------------------
LANGS = ["ko", "en"]                  # 챗봇이 답하는 언어 (팀 결정: 영어·한국어 2개)
ACCEPTED_LANGS = ["ko", "en", "zh", "mn"]  # 앱 설정 언어. zh·mn 사용자에게는 영어로 답해요
MAX_MESSAGE_CHARS = 300
MAX_HISTORY = 8          # 최근 대화 8개 (4번 주고받은 것)
MAX_SOURCES = 2          # 답변당 출처 카드 최대 2개
TIMEOUT_MS = 10_000      # 10초 넘으면 AI_TIMEOUT
DEFAULT_MODEL = "gemini-3.5-flash-lite"  # .env의 CHATBOT_MODEL로 바꿀 수 있어요 (GEMINI_MODEL은 번역용이라 쓰지 않아요)

KNOWLEDGE_PATH = Path(__file__).parent / "data" / "knowledge.json"

ERROR_MESSAGES = {
    "INVALID_INPUT": "질문을 1~300자로 입력해 주세요",
    "AI_TIMEOUT": "답변 시간이 초과됐어요",
    "AI_RATE_LIMIT": "잠시 후 다시 물어봐 주세요",
    "AI_BAD_OUTPUT": "답변 형식에 문제가 생겼어요",
    "AI_BLOCKED": "답변할 수 없는 내용이에요",
    "AI_NOT_CONFIGURED": "AI 설정(키·권한·모델 이름)을 확인해 주세요",  # 사용자에게는 보여주지 않는 로그용 문구
}

# 답을 못 찾았을 때 문구 (피그마 CB-02 답변불가 화면과 같아요). Gemini가 만들지 않고 항상 이 문구를 써요
NOT_FOUND_MESSAGES = {
    "ko": "이 질문은 아직 답하기 어려워요.\nQnA에 물어보면 재학생이 답해줘요.",
    "en": "I can't answer this question yet.\nIf you ask on QnA, a Sungshin student will answer.",
}

# 안전 필터에 걸렸을 때 Gemini가 주는 종료 이유들
BLOCKED_FINISH_REASONS = {"SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"}


# ---------------------------------------------------------------------------
# 학교 자료
# ---------------------------------------------------------------------------
def load_knowledge(path: Path = KNOWLEDGE_PATH) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        return json.load(f)["pages"]


KNOWLEDGE = load_knowledge()
PAGE_IDS = [p["page"] for p in KNOWLEDGE]


def find_related_pages(message: str, knowledge: list[dict] = KNOWLEDGE) -> list[str]:
    """질문에 들어간 키워드 수로 관련 페이지를 고름. Gemini 없이 동작해서 실패할 때 쓸 수 있어요."""
    text = message.lower()
    scored = []
    for page in knowledge:
        score = sum(1 for kw in page["keywords"] if kw.lower() in text)
        if score > 0:
            scored.append((score, page["page"]))
    scored.sort(key=lambda x: -x[0])
    return [page_id for _, page_id in scored[:MAX_SOURCES]]


def build_system_prompt(knowledge: list[dict] = KNOWLEDGE) -> str:
    docs = []
    for p in knowledge:
        docs.append(
            f'<doc page="{p["page"]}" title="{p["title"]}">\n'
            f'{p["content_ko"]}\n\n{p["content_en"]}\n</doc>'
        )
    return f"""너는 성신여대 외국인 학생을 돕는 "수룡이 AI"야.

규칙
1. 아래 <docs> 안의 학교 자료에 있는 내용으로만 답해. 자료에 없는 기간, 장소, 방법, 숫자는 절대 추측하지 마.
2. 답할 수 있으면 status를 "answered"로 하고, 2~4문장으로 친절하고 짧게 답해.
3. 자료로 답할 수 없으면 status를 "not_found"로 하고 sources는 빈 배열로 해. answer에는 "not_found"라고만 써. (앱이 정해진 안내 문구로 바꿔요)
4. 답변 언어는 ko(한국어) 또는 en(영어)만 써. "답변 언어"가 ko나 en이면 그 언어로 써. auto면 한국어 질문은 ko, 그 밖의 언어(영어, 중국어, 몽골어 등) 질문은 en으로 쓰고, lang에 그 코드를 넣어.
5. 한국어는 "~해요"체로, 영어는 쉽고 짧은 문장으로 써. 문장마다 줄바꿈(\\n)을 넣어. 마크다운, 목록 기호, 이모지는 쓰지 마.
6. sources에는 답의 근거가 된 doc의 page 값을 최대 {MAX_SOURCES}개 넣어. 목록에 없는 값은 만들지 마.
7. 수강신청 연습은 앱의 연습 기능이야. 실제 수강신청 날짜는 자료에 없으니 학교 공지를 확인하라고 안내해.
8. 학교생활과 관계없는 요청(숙제 대신 해주기, 코드 작성 등)은 not_found로 처리해.

<docs>
{chr(10).join(docs)}
</docs>"""


SYSTEM_PROMPT = build_system_prompt()

RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["answered", "not_found"]},
        "lang": {"type": "string", "enum": LANGS},
        "answer": {"type": "string"},
        "sources": {"type": "array", "items": {"type": "string", "enum": PAGE_IDS}},
    },
    "required": ["status", "lang", "answer", "sources"],
}


# ---------------------------------------------------------------------------
# 결과 만들기
# ---------------------------------------------------------------------------
def _page_sources(page_ids: list[str]) -> list[dict]:
    return [{"type": "app_page", "page": p} for p in page_ids]


def _error(code: str, retryable: bool, related_pages: list[str] | None = None, detail: str = "") -> dict:
    result: dict[str, Any] = {
        "status": "error",
        "error": {"code": code, "message": ERROR_MESSAGES[code], "retryable": retryable},
        "sources": _page_sources(related_pages or []),
    }
    if detail:
        result["error"]["detail"] = detail[:200]  # 로그용. FE에는 보여주지 않아요
    return result


class BadOutput(Exception):
    pass


def _parse_model_output(text: str | None, lang: str | None) -> dict:
    """Gemini가 준 JSON을 검사해서 명세서 응답 형식으로 바꿔요."""
    if not text:
        raise BadOutput("빈 응답")
    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        raise BadOutput(f"JSON 아님: {e}") from e

    status = data.get("status")
    answer = data.get("answer")
    if status not in ("answered", "not_found"):
        raise BadOutput(f"status 이상: {status!r}")
    if not isinstance(answer, str) or not answer.strip():
        raise BadOutput("answer 없음")

    out_lang = lang or data.get("lang")
    if out_lang not in LANGS:
        out_lang = "en"
    answer = "\n".join(line.strip() for line in answer.strip().splitlines() if line.strip())
    if status == "not_found":
        answer = NOT_FOUND_MESSAGES[out_lang]  # 디자인과 같은 고정 문구

    pages: list[str] = []
    if status == "answered":
        for p in data.get("sources") or []:
            if p in PAGE_IDS and p not in pages:   # 목록에 없는 페이지는 버려요
                pages.append(p)
        pages = pages[:MAX_SOURCES]

    return {"status": status, "lang": out_lang, "answer": answer.strip(), "sources": _page_sources(pages)}


def _clean_history(history: list | None) -> list[dict]:
    cleaned = []
    for item in history or []:
        if not isinstance(item, dict):
            continue
        role, content = item.get("role"), item.get("content")
        if role in ("user", "assistant") and isinstance(content, str) and content.strip():
            cleaned.append({"role": role, "content": content.strip()[:1000]})
    cleaned = cleaned[-MAX_HISTORY:]
    # Gemini 대화는 사용자 말로 시작해야 해서, 맨 앞이 챗봇 답이면 빼요
    while cleaned and cleaned[0]["role"] == "assistant":
        cleaned.pop(0)
    return cleaned


# ---------------------------------------------------------------------------
# Gemini
# ---------------------------------------------------------------------------
def _load_env_file():
    """.env를 읽어요. ai/chatbot/.env → ai/.env(번역과 같이 쓰는 공용 파일) 순서로 찾아요.
    서버 환경 변수에 이미 값이 있으면 그걸 우선해요."""
    try:
        from dotenv import load_dotenv
    except ImportError:
        return
    here = Path(__file__).resolve().parent
    for env_path in (here / ".env", here.parent / ".env"):
        if env_path.exists():
            load_dotenv(env_path, override=False)


def make_client():
    """환경 변수 GEMINI_API_KEY로 Gemini 클라이언트를 만들어요. 키가 없으면 None."""
    _load_env_file()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return None
    from google import genai
    from google.genai import types

    return genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=TIMEOUT_MS))


def _call_gemini(client, message: str, lang: str | None, history: list[dict]):
    from google.genai import types

    contents = []
    for h in history:
        role = "model" if h["role"] == "assistant" else "user"
        contents.append(types.Content(role=role, parts=[types.Part(text=h["content"])]))
    contents.append(
        types.Content(role="user", parts=[types.Part(text=f"답변 언어: {lang or 'auto'}\n질문: {message}")])
    )
    return client.models.generate_content(
        model=os.environ.get("CHATBOT_MODEL") or DEFAULT_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            temperature=0.2,
            response_mime_type="application/json",
            response_json_schema=RESPONSE_SCHEMA,
        ),
    )


def _is_key_problem(e) -> bool:
    """키를 잘못 넣으면 Gemini가 400과 함께 'API key not valid'(API_KEY_INVALID)를 줘요."""
    text = f"{getattr(e, 'message', '')} {e}".lower()
    return "api key" in text or "api_key_invalid" in text


def _is_network_problem(e: Exception) -> bool:
    """시간 초과·연결 오류인지 확인해요. SDK가 쓰는 HTTP 라이브러리가 바뀌어도 동작하게 이름으로 봐요."""
    names = " ".join(cls.__name__ for cls in type(e).__mro__)
    return any(word in names for word in ("Timeout", "ConnectError", "ConnectionError", "NetworkError"))


def _is_blocked(response) -> bool:
    feedback = getattr(response, "prompt_feedback", None)
    if feedback is not None and getattr(feedback, "block_reason", None):
        return True
    for cand in getattr(response, "candidates", None) or []:
        reason = getattr(cand, "finish_reason", None)
        name = getattr(reason, "name", None) or str(reason or "")
        if name.split(".")[-1] in BLOCKED_FINISH_REASONS:
            return True
    return False


# ---------------------------------------------------------------------------
# mock 모드 (번역 translator.py와 같은 설정 이름)
#   ai/.env 에 AI_MOCK=true → Gemini를 부르지 않고 예시 답을 바로 돌려줘요 (키·한도 필요 없음)
#   AI_MOCK_ERROR=AI_RATE_LIMIT 처럼 넣으면 그 오류를 일부러 돌려줘요
# ---------------------------------------------------------------------------
MOCK_ANSWERS = {
    "library_rules": {
        "ko": "1층 센트럴 플라자 등 지정된 곳에서 노트북을 쓸 수 있어요.\n조용한 열람실에서는 타자를 치지 않아요.\n음료는 괜찮지만 음식은 지정된 곳에서만 먹어요.",
        "en": "You can use your laptop at Central Plaza on the 1st floor.\nPlease don't type in the quiet reading rooms.\nDrinks are OK, but eat food only in designated areas.",
    },
    "library_hours": {
        "ko": "열람실은 06:00부터 23:30까지 열어요.\n자료실과 대출은 평일 09:00~19:00이에요.",
        "en": "The reading rooms are open from 06:00 to 23:30.\nStacks and lending are open on weekdays from 09:00 to 19:00.",
    },
    "library_seat_guide": {
        "ko": "좌석은 학교 앱이나 도서관 좌석배정기로 예약해요.\n발권 후 20분 안에 입실하고, 다 쓰면 꼭 반납해요.",
        "en": "Reserve a seat with the school app or the seat kiosk.\nEnter within 20 minutes and release your seat when you're done.",
    },
    "course_practice": {
        "ko": "관심강좌에 과목을 미리 담고 실전 모드로 연습해요.\n실제 수강신청 날짜는 학교 공지를 확인해요.",
        "en": "Add courses to your wishlist and practice in real mode.\nCheck official school notices for the real registration dates.",
    },
}
RETRYABLE_CODES = {"AI_TIMEOUT", "AI_RATE_LIMIT", "AI_BAD_OUTPUT"}


def _mock_enabled() -> bool:
    _load_env_file()
    return os.environ.get("AI_MOCK", "").strip().lower() in ("1", "true", "yes", "on")


def _mock_answer(message: str, lang: str | None, related: list[str]) -> dict:
    code = os.environ.get("AI_MOCK_ERROR", "").strip()
    if code:
        if code not in ERROR_MESSAGES:
            code = "AI_BAD_OUTPUT"
        return _error(code, retryable=code in RETRYABLE_CODES, related_pages=related, detail="[MOCK] 일부러 낸 오류")
    out_lang = lang or ("ko" if re.search(r"[가-힣]", message) else "en")
    if not related:
        return {"status": "not_found", "lang": out_lang, "answer": NOT_FOUND_MESSAGES[out_lang], "sources": []}
    return {"status": "answered", "lang": out_lang, "answer": MOCK_ANSWERS[related[0]][out_lang],
            "sources": _page_sources(related)}


# ---------------------------------------------------------------------------
# 메인 함수
# ---------------------------------------------------------------------------
def chat_answer(message: str, lang: str | None = None, history: list | None = None, client=None) -> dict:
    """질문 하나에 답해요.

    항상 status가 있어요: "answered" | "not_found" | "error"
    성공: {"status", "lang", "answer", "sources"}
    실패: {"status": "error", "error": {"code", "message", "retryable"}, "sources"}
    client를 넘기지 않으면 GEMINI_API_KEY로 새로 만들어요. (테스트에서는 가짜 client를 넘겨요)
    """
    # 1. 입력 확인
    if not isinstance(message, str) or not message.strip() or len(message.strip()) > MAX_MESSAGE_CHARS:
        return _error("INVALID_INPUT", retryable=False)
    if lang is not None and lang not in ACCEPTED_LANGS:
        return _error("INVALID_INPUT", retryable=False, detail=f"지원하지 않는 언어: {lang}")
    if lang is not None and lang not in LANGS:
        lang = "en"  # 중국어·몽골어 설정 사용자에게는 영어로 답해요
    message = re.sub(r"\s+", " ", message.strip())

    # 2. 실패했을 때 보여줄 관련 페이지 (키 없이 동작)
    related = find_related_pages(message)

    if client is None and _mock_enabled():
        return _mock_answer(message, lang, related)

    client = client or make_client()
    if client is None:
        return _error("AI_NOT_CONFIGURED", retryable=False, related_pages=related)

    from google.genai import errors

    # 3~4. Gemini 호출. 형식이 틀리면 1번만 다시 시도해요
    last_problem = ""
    for _attempt in range(2):
        try:
            response = _call_gemini(client, message, lang, _clean_history(history))
        except errors.APIError as e:
            if e.code == 429:
                return _error("AI_RATE_LIMIT", retryable=True, related_pages=related, detail=str(e))
            if e.code in (408, 500, 502, 503, 504):
                return _error("AI_TIMEOUT", retryable=True, related_pages=related, detail=str(e))
            if e.code in (401, 403, 404) or _is_key_problem(e):  # 잘못된 키, 키 권한, 무료 사용 불가, 없어진 모델 → 설정 문제
                return _error("AI_NOT_CONFIGURED", retryable=False, related_pages=related, detail=str(e))
            return _error("AI_BAD_OUTPUT", retryable=False, related_pages=related, detail=str(e))
        except Exception as e:  # 시간 초과, 인터넷 연결 끊김 등
            if _is_network_problem(e):
                return _error("AI_TIMEOUT", retryable=True, related_pages=related, detail=repr(e))
            return _error("AI_BAD_OUTPUT", retryable=False, related_pages=related, detail=repr(e))

        if _is_blocked(response):
            return _error("AI_BLOCKED", retryable=False, related_pages=related)

        try:
            return _parse_model_output(getattr(response, "text", None), lang)
        except BadOutput as e:
            last_problem = str(e)
            continue

    return _error("AI_BAD_OUTPUT", retryable=True, related_pages=related, detail=last_problem)


if __name__ == "__main__":
    # 터미널에서 바로 대화해보기:  python chatbot.py
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    history: list[dict] = []
    print("수룡이 AI 테스트 (끝내려면 빈 줄 입력)")
    while True:
        q = input("\n질문> ").strip()
        if not q:
            break
        result = chat_answer(q, lang=None, history=history)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        if "answer" in result:
            history += [{"role": "user", "content": q}, {"role": "assistant", "content": result["answer"]}]
