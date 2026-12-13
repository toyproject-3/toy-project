"""성신 Q&A 앱 AI 번역 함수.

BE 가 글을 저장할 때 translate_content(payload) 를 한 번 부르고,
돌려받은 번역을 DB 에 저장한다. 오류도 예외가 아니라 dict 로 돌려준다.
"""

import csv
import json
import logging
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor, FIRST_COMPLETED, wait
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

# ---------------------------------------------------------------
# 기본 설정
# ---------------------------------------------------------------
AI_DIR = Path(__file__).resolve().parent
logger = logging.getLogger("ai.translator")  # notes 필터 결과를 DEBUG 로 남김
load_dotenv(AI_DIR / ".env")  # ai/.env 에서 GEMINI_API_KEY, GEMINI_MODEL 읽기

PROMPT_PATH = AI_DIR / "prompts" / "system_prompt.md"
DICT_PATH = AI_DIR / "data" / "dictionary.csv"
SCHEMA_PATH = AI_DIR / "schema.json"
MOCK_PATH = AI_DIR / "data" / "mock_responses.json"  # mock 모드 예시 응답 (git 에 포함)
RESULTS_DIR = AI_DIR / "tests" / "results"  # 내 컴퓨터의 테스트 결과 (git 에 없음)

TIME_LIMIT_SEC = 10  # BE 가 정한 시간 제한
ALL_LANGS = ["ko", "en", "zh", "mn"]
TYPES = {"question", "answer", "comment"}
CATEGORIES = {"학사", "생활", "수강신청"}
MAX_NOTES = 2

# 글자 수 제한 (type 별)
TITLE_LIMIT = {"question": 100}
BODY_LIMIT = {"question": 1000, "answer": 1000, "comment": 300}

# 프롬프트 · 사전 · 스키마는 처음 한 번만 읽어 둔다
SYSTEM_PROMPT_TEMPLATE = PROMPT_PATH.read_text(encoding="utf-8")
RESPONSE_SCHEMA = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))


def _load_dictionary():
    """dictionary.csv 를 (term, meaning, 매칭용 정규식, handling, zh 표기, mn 표기) 목록으로 읽는다."""
    entries = []
    with open(DICT_PATH, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            term = row["term"].strip()
            meaning = row["meaning"].strip()
            handling = row["handling"].strip()
            term_zh = (row.get("term_zh") or "").strip()
            term_mn = (row.get("term_mn") or "").strip()
            if "○" in term:
                # "갓○○" → "갓" 뒤에 한글이 1자 이상 붙은 패턴
                prefix = term.split("○")[0]
                pattern = re.compile(re.escape(prefix) + r"[가-힣]+")
            else:
                pattern = re.compile(re.escape(term), re.IGNORECASE)
            entries.append((term, meaning, pattern, handling, term_zh, term_mn))
    return entries


DICTIONARY = _load_dictionary()

# 개인정보 패턴. 주민·외국인등록번호를 먼저 가린 뒤 전화번호를 가린다
RRN_RE = re.compile(r"(?<!\d)\d{6}\s*-\s*\d{7}(?!\d)")
PHONE_RE = re.compile(r"(?<!\d)01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)")
MASK = "[가림]"

_client = None


# ---------------------------------------------------------------
# 결과 · 오류 모양
# ---------------------------------------------------------------
class TranslateError(Exception):
    """내부에서만 쓰는 예외. 밖으로는 error dict 로 바꿔서 내보낸다."""

    def __init__(self, code, message):
        super().__init__(message)
        self.code = code
        self.message = message


RETRYABLE = {
    "AI_TIMEOUT": True,
    "AI_RATE_LIMIT": True,
    "AI_BAD_OUTPUT": True,
    "AI_BLOCKED": False,
    "INVALID_INPUT": False,
}


def _error(code, message):
    return {"error": {"code": code, "message": message, "retryable": RETRYABLE[code]}}


# ---------------------------------------------------------------
# 1. 입력 검사
# ---------------------------------------------------------------
def _validate(payload):
    if not isinstance(payload, dict):
        raise TranslateError("INVALID_INPUT", "입력이 JSON 객체가 아니에요.")

    post_type = payload.get("type")
    category = payload.get("category")
    title = payload.get("title")
    body = payload.get("body")
    target_langs = payload.get("target_langs")

    if post_type not in TYPES:
        raise TranslateError("INVALID_INPUT", "type 은 question · answer · comment 중 하나여야 해요.")
    if category not in CATEGORIES:
        raise TranslateError("INVALID_INPUT", "category 는 학사 · 생활 · 수강신청 중 하나여야 해요.")
    if not isinstance(body, str) or not body.strip():
        raise TranslateError("INVALID_INPUT", "본문(body)이 비어 있어요.")
    if title is not None and not isinstance(title, str):
        raise TranslateError("INVALID_INPUT", "title 은 문자열이거나 null 이어야 해요.")
    if (
        not isinstance(target_langs, list)
        or not target_langs
        or any(lang not in ALL_LANGS for lang in target_langs)
    ):
        raise TranslateError("INVALID_INPUT", "target_langs 는 ko · en · zh · mn 중에서 골라야 해요.")

    title_limit = TITLE_LIMIT.get(post_type)
    if title and title_limit and len(title) > title_limit:
        raise TranslateError("INVALID_INPUT", f"제목은 {title_limit}자를 넘을 수 없어요.")
    body_limit = BODY_LIMIT[post_type]
    if len(body) > body_limit:
        raise TranslateError("INVALID_INPUT", f"본문은 {body_limit}자를 넘을 수 없어요.")


# ---------------------------------------------------------------
# 2. 개인정보 가리기
# ---------------------------------------------------------------
def mask_personal_info(text):
    if not text:
        return text
    text = RRN_RE.sub(MASK, text)
    text = PHONE_RE.sub(MASK, text)
    return text


# ---------------------------------------------------------------
# 3. 사전 매칭
# ---------------------------------------------------------------
def build_dictionary_text(text):
    """글에 실제로 나온 용어만 '용어 | 뜻 | zh 표기 | mn 표기' 줄로 만든다. 표기가 없으면 '-'."""
    lines = [
        f"{term} | {meaning} | {term_zh or '-'} | {term_mn or '-'}"
        for term, meaning, pattern, _handling, term_zh, term_mn in DICTIONARY
        if pattern.search(text)
    ]
    return "\n".join(lines) if lines else "(해당 없음)"


# ---------------------------------------------------------------
# 4. Gemini 호출
# ---------------------------------------------------------------
def _get_client():
    global _client
    if _client is None:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY 가 없어요. ai/.env 를 확인하세요.")
        # 네트워크 단에서도 10초가 지나면 끊기도록 (밀리초 단위)
        _client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=TIME_LIMIT_SEC * 1000),
        )
    return _client


def _get_model():
    model = os.environ.get("GEMINI_MODEL")
    if not model:
        raise RuntimeError("GEMINI_MODEL 이 없어요. ai/.env 를 확인하세요.")
    return model


# thinking 을 낮은 것부터 차례로 시도할 후보. 모델이 거절(400)하면 다음 후보로 넘어간다
THINKING_CANDIDATES = [
    {"thinking_level": "minimal"},
    {"thinking_level": "low"},
    {"thinking_budget": 0},
    {"thinking_budget": 128},
    None,  # thinking 설정 없이 (모델 기본값)
]
_thinking_index = {}  # 모델별로 통과한 후보 번호를 기억


def _thinking_config(index):
    candidate = THINKING_CANDIDATES[index]
    return types.ThinkingConfig(**candidate) if candidate else None


def _build_config(system_instruction, thinking_index):
    kwargs = dict(
        system_instruction=system_instruction,
        response_mime_type="application/json",
        response_schema=RESPONSE_SCHEMA,
        temperature=0.2,
        max_output_tokens=4096,
        # tools 는 넣지 않는다 (Google Search 등 사용 안 함)
    )
    thinking = _thinking_config(thinking_index)
    if thinking is not None:
        kwargs["thinking_config"] = thinking
    return types.GenerateContentConfig(**kwargs)


BLOCK_REASONS = {"SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "IMAGE_SAFETY", "OTHER"}


def _call_gemini_once(user_message, system_instruction):
    """Gemini 를 한 번 부르고 JSON(dict)을 돌려준다. 파싱 실패는 ValueError."""
    client = _get_client()
    model = _get_model()
    index = _thinking_index.get(model, 0)
    while True:
        try:
            config = _build_config(system_instruction, index)
        except ValueError:
            # 설치된 SDK 가 이 thinking 값을 모르면 다음 후보로
            index += 1
            continue
        try:
            response = client.models.generate_content(
                model=model,
                contents=user_message,
                config=config,
            )
            _thinking_index[model] = index
            break
        except genai_errors.ClientError as e:
            # 모델이 이 thinking 설정을 받아주지 않으면 다음(더 높은) 후보로
            is_thinking_error = e.code == 400 and "thinking" in str(e).lower()
            if is_thinking_error and index < len(THINKING_CANDIDATES) - 1:
                index += 1
                _thinking_index[model] = index  # 거절된 설정은 다음 호출부터 건너뛴다
                continue
            raise

    # 안전 필터에 막혔는지 확인
    feedback = getattr(response, "prompt_feedback", None)
    if feedback is not None and getattr(feedback, "block_reason", None):
        raise TranslateError("AI_BLOCKED", "안전 필터 때문에 번역할 수 없는 글이에요.")
    candidates = response.candidates or []
    if candidates:
        reason = candidates[0].finish_reason
        reason_name = getattr(reason, "name", str(reason))
        if reason_name in BLOCK_REASONS:
            raise TranslateError("AI_BLOCKED", "안전 필터 때문에 번역할 수 없는 글이에요.")

    text = response.text
    if not text:
        raise ValueError("빈 응답")
    data = json.loads(text)  # 실패하면 json.JSONDecodeError (ValueError 의 한 종류)
    if not isinstance(data, dict) or "source_lang" not in data or not isinstance(
        data.get("translations"), list
    ):
        raise ValueError("스키마와 다른 응답")
    return data


def _call_with_retry(user_message, system_instruction, deadline):
    """JSON 파싱 실패면 1번만 다시 시도. 두 번 모두 deadline 안에서."""
    for attempt in range(2):
        try:
            return _call_gemini_once(user_message, system_instruction)
        except ValueError:
            if attempt == 1 or time.monotonic() >= deadline:
                raise TranslateError("AI_BAD_OUTPUT", "AI 응답 형식이 올바르지 않아요.")
    raise TranslateError("AI_BAD_OUTPUT", "AI 응답 형식이 올바르지 않아요.")


def _map_api_error(e):
    """google-genai 오류를 우리 오류 코드로 바꾼다."""
    if isinstance(e, TranslateError):
        return e
    if isinstance(e, genai_errors.APIError):
        if e.code in (429, 503):
            return TranslateError("AI_RATE_LIMIT", "AI 요청이 많아요. 잠시 뒤 다시 시도해 주세요.")
        if e.code in (408, 504):
            return TranslateError("AI_TIMEOUT", "AI 번역 시간이 초과됐어요.")
        return TranslateError("AI_BAD_OUTPUT", f"AI 서버 오류가 났어요. (HTTP {e.code})")
    if isinstance(e, RuntimeError):  # .env 설정이 빠진 경우 등
        return TranslateError("AI_BAD_OUTPUT", str(e))
    # httpx 시간 초과 등
    if "timeout" in type(e).__name__.lower() or "timed out" in str(e).lower():
        return TranslateError("AI_TIMEOUT", "AI 번역 시간이 초과됐어요.")
    return TranslateError("AI_BAD_OUTPUT", f"AI 호출 중 알 수 없는 오류가 났어요. ({type(e).__name__})")


# ---------------------------------------------------------------
# 5. 결과 검사 · 정리
# ---------------------------------------------------------------
# notes 를 남길 수 있는 사전 용어: handling 이 "번역+설명" 인 것만
NOTE_HANDLING = "번역+설명"

# 설명 언어 검사용 글자 범위
HANGUL_RE = re.compile(r"[\u3131-\u318e\uac00-\ud7a3]")
HAN_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff]")
CYRILLIC_RE = re.compile(r"[\u0400-\u04ff]")


def _is_note_term(original):
    """original 이 사전에 있고 handling 이 '번역+설명' 인 용어인지."""
    original = (original or "").strip()
    if not original:
        return False
    for term, _meaning, pattern, handling, _zh, _mn in DICTIONARY:
        if handling != NOTE_HANDLING:
            continue
        if "○" in term:
            if pattern.fullmatch(original):  # 갓○○ → "갓민수" 같은 꼴
                return True
        elif original == term:
            return True
    return False


def _explanation_lang_ok(lang, explanation):
    """설명이 번역 언어로 쓰였는지."""
    if lang == "zh":
        return bool(HAN_RE.search(explanation))
    if lang == "mn":
        return bool(CYRILLIC_RE.search(explanation))
    if lang == "en":
        return not (HANGUL_RE.search(explanation) or HAN_RE.search(explanation) or CYRILLIC_RE.search(explanation))
    return True


def _clean_notes(notes, body, lang, stats):
    """규칙에 맞는 note 만 최대 2개까지 남기고, 버린 이유를 stats 에 센다."""
    cleaned = []
    for note in notes or []:
        if not isinstance(note, dict):
            stats["bad_shape"] += 1
            continue
        term = note.get("term")
        explanation = note.get("explanation") or ""
        if not term or term not in body:
            stats["term_not_in_body"] += 1
            continue
        if not _is_note_term(note.get("original")):
            stats["not_dictionary"] += 1
            continue
        if not _explanation_lang_ok(lang, explanation):
            stats["wrong_language"] += 1
            continue
        if len(cleaned) >= MAX_NOTES:
            stats["over_max"] += 1
            continue
        cleaned.append(
            {
                "term": term,
                "original": note.get("original", ""),
                "explanation": explanation,
                "source": note.get("source", "ai"),
            }
        )
    return cleaned


def _postprocess(source_lang, translation_items, payload):
    if source_lang not in ALL_LANGS + ["other"]:
        raise TranslateError("AI_BAD_OUTPUT", "AI 가 원문 언어를 알아내지 못했어요.")

    # 원문 언어는 빼고, other 면 4개 모두 필요
    needed = [lang for lang in payload["target_langs"] if lang != source_lang]

    by_lang = {}
    for item in translation_items:
        if isinstance(item, dict) and item.get("lang") in needed and item.get("lang") not in by_lang:
            by_lang[item["lang"]] = item

    missing = [lang for lang in needed if lang not in by_lang]
    if missing:
        raise TranslateError("AI_BAD_OUTPUT", f"번역이 빠진 언어가 있어요: {', '.join(missing)}")

    has_title = payload["type"] == "question" and bool(payload.get("title"))
    translations = {}
    stats = {
        "before": 0, "after": 0, "lang_rule": 0, "bad_shape": 0, "term_not_in_body": 0,
        "not_dictionary": 0, "wrong_language": 0, "over_max": 0,
    }
    for lang in needed:
        item = by_lang[lang]
        body = item.get("body") or ""
        if not body.strip():
            raise TranslateError("AI_BAD_OUTPUT", f"{lang} 번역 본문이 비어 있어요.")
        raw_notes = item.get("notes") if isinstance(item.get("notes"), list) else []
        stats["before"] += len(raw_notes)
        # ko 번역이거나 원문이 ko 가 아니면 notes 는 항상 []
        if lang == "ko" or source_lang != "ko":
            notes = []
            stats["lang_rule"] += len(raw_notes)
        else:
            notes = _clean_notes(raw_notes, body, lang, stats)
        stats["after"] += len(notes)
        translations[lang] = {
            "title": (item.get("title") or None) if has_title else None,
            "body": body,
            "notes": notes,
        }

    logger.debug(
        "notes 필터: 전 %d → 후 %d (원문·ko 규칙 %d, term 없음 %d, 사전 아님 %d, 설명 언어 %d, 2개 초과 %d, 형식 %d)",
        stats["before"], stats["after"], stats["lang_rule"], stats["term_not_in_body"],
        stats["not_dictionary"], stats["wrong_language"], stats["over_max"], stats["bad_shape"],
        extra={"notes_stats": stats},
    )
    return {"source_lang": source_lang, "status": "translated", "translations": translations}


# ---------------------------------------------------------------
# mock 모드 (Gemini 를 부르지 않고 예시 응답을 돌려줌)
# ---------------------------------------------------------------
MOCK_MESSAGES = {
    "AI_TIMEOUT": "[MOCK] AI 번역 시간이 10초를 넘었어요.",
    "AI_RATE_LIMIT": "[MOCK] AI 요청이 많아요. 잠시 뒤 다시 시도해 주세요.",
    "AI_BAD_OUTPUT": "[MOCK] AI 응답 형식이 올바르지 않아요.",
    "AI_BLOCKED": "[MOCK] 안전 필터 때문에 번역할 수 없는 글이에요.",
    "INVALID_INPUT": "[MOCK] 입력이 올바르지 않아요.",
}
_mock_examples = None


def _mock_enabled():
    return os.environ.get("AI_MOCK", "").strip().lower() in ("true", "1", "yes")


def _load_mock_examples():
    """본문 → 예시 결과. mock_responses.json 을 읽고, tests/results 의 최신 성공 결과로 덮어쓴다."""
    global _mock_examples
    if _mock_examples is not None:
        return _mock_examples
    examples = {}
    if MOCK_PATH.exists():
        for item in json.loads(MOCK_PATH.read_text(encoding="utf-8")):
            examples[item["input"]["body"]] = item["result"]
    cases_path = AI_DIR / "tests" / "test_cases.json"
    if RESULTS_DIR.exists() and cases_path.exists():
        bodies = {str(c["id"]): c["input"]["body"] for c in json.loads(cases_path.read_text(encoding="utf-8"))}
        for csv_path in sorted(RESULTS_DIR.glob("*.csv")):  # 이름이 날짜순이라 마지막이 최신
            with open(csv_path, encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    try:
                        result = json.loads(row.get("result_json") or "{}")
                    except ValueError:
                        continue
                    if "translations" in result and row.get("id") in bodies:
                        examples[bodies[row["id"]]] = result
    _mock_examples = examples
    return examples


def _guess_source_lang(text):
    """mock 용 간단한 언어 추측: 글자 종류로만 판단."""
    if HANGUL_RE.search(text):
        return "ko"
    if CYRILLIC_RE.search(text):
        return "mn"
    if HAN_RE.search(text):
        return "zh"
    return "en"


def _mock_translate(clean):
    error_code = os.environ.get("AI_MOCK_ERROR", "").strip()
    if error_code:
        if error_code in MOCK_MESSAGES:
            return _error(error_code, MOCK_MESSAGES[error_code])
        return _error("AI_BAD_OUTPUT", f"[MOCK] AI_MOCK_ERROR 값이 잘못됐어요: {error_code}")

    example = _load_mock_examples().get(clean["body"])
    if example:
        source_lang = example["source_lang"]
        items = [dict(lang=lang, **value) for lang, value in example["translations"].items()]
    else:
        # 준비된 예시가 없으면 "[MOCK en] 원문" 같은 자리표시 번역
        source_lang = _guess_source_lang(f"{clean['title'] or ''} {clean['body']}")
        items = [
            {
                "lang": lang,
                "title": f"[MOCK {lang}] {clean['title']}" if clean["title"] else None,
                "body": f"[MOCK {lang}] {clean['body']}",
                "notes": [],
            }
            for lang in clean["target_langs"]
            if lang != source_lang
        ]
    try:
        return _postprocess(source_lang, items, clean)  # 진짜와 같은 검사 · 형식
    except TranslateError as e:
        return _error(e.code, f"[MOCK] {e.message}")


# ---------------------------------------------------------------
# 공개 함수
# ---------------------------------------------------------------
def _prepare(payload):
    """입력 검사 → 개인정보 가리기 → 사전 매칭 → (보낼 글, 지시문)."""
    _validate(payload)
    title = mask_personal_info(payload.get("title"))
    body = mask_personal_info(payload["body"])
    dictionary_text = build_dictionary_text(f"{title or ''}\n{body}")
    system_instruction = SYSTEM_PROMPT_TEMPLATE.replace("{{DICTIONARY}}", dictionary_text)
    clean = {
        "type": payload["type"],
        "category": payload["category"],
        "title": title,
        "body": body,
        "target_langs": list(payload["target_langs"]),
    }
    return clean, system_instruction


def _user_message(clean, target_langs):
    message = dict(clean, target_langs=target_langs)
    return json.dumps(message, ensure_ascii=False)


def _translate_single(clean, system_instruction, executor, deadline):
    """한 번에 모든 언어를 번역."""
    future = executor.submit(
        _call_with_retry, _user_message(clean, clean["target_langs"]), system_instruction, deadline
    )
    done, _ = wait([future], timeout=max(0, deadline - time.monotonic()))
    if not done:
        raise TranslateError("AI_TIMEOUT", "AI 번역 시간이 10초를 넘었어요.")
    try:
        data = future.result()
    except Exception as e:  # noqa: BLE001
        raise _map_api_error(e)
    return _postprocess(data.get("source_lang"), data.get("translations", []), clean)


def _translate_parallel(clean, system_instruction, executor, deadline):
    """언어마다 따로, 동시에 번역. 원문 언어는 처음 도착한 응답의 source_lang 을 쓴다."""
    futures = {
        executor.submit(_call_with_retry, _user_message(clean, [lang]), system_instruction, deadline): lang
        for lang in clean["target_langs"]
    }
    pending = set(futures)
    results = {}
    source_lang = None
    while pending:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        done, pending = wait(pending, timeout=remaining, return_when=FIRST_COMPLETED)
        for future in done:
            try:
                data = future.result()
            except Exception as e:  # noqa: BLE001
                raise _map_api_error(e)
            if source_lang is None:
                source_lang = data.get("source_lang")
            results[futures[future]] = data
        # 원문 언어를 알게 되면, 원문 언어 호출은 기다리지 않는다
        if source_lang is not None:
            pending = {f for f in pending if futures[f] != source_lang}

    needed = [lang for lang in clean["target_langs"] if lang != source_lang]
    if source_lang is None or any(lang not in results for lang in needed):
        raise TranslateError("AI_TIMEOUT", "AI 번역 시간이 10초를 넘었어요.")

    items = []
    for lang in needed:
        items.extend(t for t in results[lang].get("translations", []) if isinstance(t, dict) and t.get("lang") == lang)
    return _postprocess(source_lang, items, clean)


def translate_content(payload, parallel=False):
    """BE 가 부르는 번역 함수.

    성공: {"source_lang", "status": "translated", "translations": {lang: {title, body, notes}}}
    실패: {"error": {"code", "message", "retryable"}}
    """
    deadline = time.monotonic() + TIME_LIMIT_SEC
    executor = ThreadPoolExecutor(max_workers=len(ALL_LANGS))
    try:
        clean, system_instruction = _prepare(payload)
        if _mock_enabled():
            return _mock_translate(clean)
        if parallel:
            return _translate_parallel(clean, system_instruction, executor, deadline)
        return _translate_single(clean, system_instruction, executor, deadline)
    except TranslateError as e:
        return _error(e.code, e.message)
    finally:
        # 시간 초과로 남은 호출은 기다리지 않고 돌려준다 (네트워크 시간 제한으로 곧 끝남)
        executor.shutdown(wait=False, cancel_futures=True)


if __name__ == "__main__":
    # 빠른 확인용: python ai/translator.py
    import sys

    sys.stdout.reconfigure(encoding="utf-8")
    sample = {
        "type": "answer",
        "category": "학사",
        "title": None,
        "body": "정정 기간에 포탈에서 드랍하고 다른 과목 담으면 돼요!",
        "source_lang": None,
        "target_langs": ["ko", "en", "zh", "mn"],
    }
    print(json.dumps(translate_content(sample), ensure_ascii=False, indent=2))
