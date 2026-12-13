"""가짜 Gemini로 chat_answer()를 검사해요. API 키 없이 돌아가요.

실행: python -m pytest tests -q
"""

import json
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from google.genai import errors

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import chatbot  # noqa: E402


@pytest.fixture(autouse=True)
def _clean_env(monkeypatch):
    # 테스트가 내 컴퓨터의 .env 설정(mock 등)에 영향을 받지 않게 해요
    for k in ("AI_MOCK", "AI_MOCK_ERROR", "CHATBOT_MODEL", "GEMINI_MODEL"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setattr(chatbot, "_load_env_file", lambda: None)


class FakeModels:
    def __init__(self, outputs):
        self.outputs = list(outputs)
        self.calls = []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        out = self.outputs.pop(0)
        if isinstance(out, Exception):
            raise out
        return out


class FakeClient:
    def __init__(self, *outputs):
        self.models = FakeModels(outputs)


def reply(data, finish="STOP", block=None):
    text = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False)
    return SimpleNamespace(
        text=text,
        candidates=[SimpleNamespace(finish_reason=SimpleNamespace(name=finish))],
        prompt_feedback=SimpleNamespace(block_reason=block),
    )


def test_answered_with_source():
    client = FakeClient(reply({
        "status": "answered", "lang": "en",
        "answer": "You can type on your laptop at Central Plaza on the 1st floor.",
        "sources": ["library_rules"],
    }))
    r = chatbot.chat_answer("Where can I use my laptop in the library?", lang="en", client=client)
    assert r == {
        "status": "answered", "lang": "en",
        "answer": "You can type on your laptop at Central Plaza on the 1st floor.",
        "sources": [{"type": "app_page", "page": "library_rules"}],
    }


def test_unknown_page_is_dropped_and_max_two():
    client = FakeClient(reply({
        "status": "answered", "lang": "ko", "answer": "좌석은 앱으로 예약해요.",
        "sources": ["made_up_page", "library_seat_guide", "library_seat_guide", "library_hours", "library_rules"],
    }))
    r = chatbot.chat_answer("좌석 예약 어떻게 해요?", lang="ko", client=client)
    assert [s["page"] for s in r["sources"]] == ["library_seat_guide", "library_hours"]


def test_not_found_has_no_sources():
    client = FakeClient(reply({
        "status": "not_found", "lang": "en",
        "answer": "I'm not sure. Ask on QnA and a student will answer.",
        "sources": ["library_rules"],
    }))
    r = chatbot.chat_answer("Where do I renew my alien registration card?", lang="en", client=client)
    assert r["status"] == "not_found"
    assert r["sources"] == []
    assert r["answer"] == chatbot.NOT_FOUND_MESSAGES["en"]


def test_not_found_korean_uses_design_copy():
    client = FakeClient(reply({"status": "not_found", "lang": "ko", "answer": "not_found", "sources": []}))
    r = chatbot.chat_answer("기숙사 신청은 어떻게 해요?", lang=None, client=client)
    assert r["answer"] == "이 질문은 아직 답하기 어려워요.\nQnA에 물어보면 재학생이 답해줘요."


def test_auto_language_uses_model_lang():
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네, 음료는 괜찮아요.", "sources": []}))
    r = chatbot.chat_answer("도서관에서 커피 마셔도 돼요?", lang=None, client=client)
    assert r["lang"] == "ko"


def test_requested_language_wins():
    client = FakeClient(reply({"status": "answered", "lang": "en", "answer": "네, 괜찮아요.", "sources": []}))
    r = chatbot.chat_answer("Can I drink coffee?", lang="ko", client=client)
    assert r["lang"] == "ko"


@pytest.mark.parametrize("setting", ["zh", "mn"])
def test_chinese_and_mongolian_users_get_english(setting):
    client = FakeClient(reply({"status": "answered", "lang": "en", "answer": "Yes, drinks are OK.", "sources": []}))
    r = chatbot.chat_answer("图书馆可以喝咖啡吗？", lang=setting, client=client)
    assert r["lang"] == "en"
    # Gemini에게도 영어로 답하라고 보냈는지 확인
    assert "답변 언어: en" in client.models.calls[0]["contents"][-1].parts[0].text


def test_model_lang_outside_ko_en_falls_back_to_english():
    client = FakeClient(reply({"status": "answered", "lang": "zh", "answer": "可以。", "sources": []}))
    r = chatbot.chat_answer("图书馆可以喝咖啡吗？", lang=None, client=client)
    assert r["lang"] == "en"


def test_answer_lines_are_cleaned():
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "  첫 문장이에요.\n\n  둘째 문장이에요.  ", "sources": []}))
    r = chatbot.chat_answer("도서관 노트북", lang="ko", client=client)
    assert r["answer"] == "첫 문장이에요.\n둘째 문장이에요."


@pytest.mark.parametrize("msg,lang", [("", None), ("   ", None), ("a" * 301, None), ("hi", "jp")])
def test_invalid_input(msg, lang):
    r = chatbot.chat_answer(msg, lang=lang, client=FakeClient())
    assert r["error"]["code"] == "INVALID_INPUT"
    assert r["error"]["retryable"] is False


def test_bad_json_retries_once_then_succeeds():
    client = FakeClient(reply("not json"), reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []}))
    r = chatbot.chat_answer("도서관 몇 시에 닫아요?", lang="ko", client=client)
    assert r["status"] == "answered"
    assert len(client.models.calls) == 2


def test_bad_json_twice_gives_bad_output_with_related_pages():
    client = FakeClient(reply("{}"), reply("oops"))
    r = chatbot.chat_answer("도서관 몇 시에 닫아요?", lang="ko", client=client)
    assert r["error"]["code"] == "AI_BAD_OUTPUT"
    assert {"type": "app_page", "page": "library_hours"} in r["sources"]


def test_rate_limit_keeps_related_page_cards():
    err = errors.APIError(429, {"error": {"message": "quota", "status": "RESOURCE_EXHAUSTED"}})
    r = chatbot.chat_answer("Where can I use my laptop in the library?", lang="en", client=FakeClient(err))
    assert r["status"] == "error"
    assert r["error"] == {"code": "AI_RATE_LIMIT", "message": chatbot.ERROR_MESSAGES["AI_RATE_LIMIT"],
                          "retryable": True, "detail": r["error"]["detail"]}
    assert r["sources"][0]["page"] == "library_rules"


class ReadTimeout(Exception):
    pass


class ConnectError(Exception):
    pass


@pytest.mark.parametrize("exc", [ReadTimeout("slow"), ConnectError("offline"), TimeoutError()])
def test_network_problems_are_timeout(exc):
    r = chatbot.chat_answer("hello library", client=FakeClient(exc))
    assert r["error"]["code"] == "AI_TIMEOUT" and r["error"]["retryable"] is True


def test_unexpected_error_is_not_retryable():
    r = chatbot.chat_answer("hello", client=FakeClient(ValueError("weird")))
    assert r["error"]["code"] == "AI_BAD_OUTPUT" and r["error"]["retryable"] is False


def test_server_error_is_retryable():
    err = errors.APIError(503, {"error": {"message": "overloaded", "status": "UNAVAILABLE"}})
    r = chatbot.chat_answer("hello", client=FakeClient(err))
    assert r["error"]["code"] == "AI_TIMEOUT"


def test_wrong_api_key_is_not_configured():
    err = errors.APIError(400, {"error": {"code": 400, "message": "API key not valid. Please pass a valid API key.",
                                          "status": "INVALID_ARGUMENT", "details": [{"reason": "API_KEY_INVALID"}]}})
    r = chatbot.chat_answer("도서관 노트북", client=FakeClient(err))
    assert r["status"] == "error"
    assert r["error"]["code"] == "AI_NOT_CONFIGURED" and r["error"]["retryable"] is False


def test_other_bad_request_is_bad_output():
    err = errors.APIError(400, {"error": {"code": 400, "message": "Invalid JSON schema", "status": "INVALID_ARGUMENT"}})
    r = chatbot.chat_answer("도서관 노트북", client=FakeClient(err))
    assert r["error"]["code"] == "AI_BAD_OUTPUT"


def test_every_response_has_status():
    ok = chatbot.chat_answer("도서관", client=FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []})))
    bad = chatbot.chat_answer("", client=FakeClient())
    assert ok["status"] == "answered" and bad["status"] == "error"


@pytest.mark.parametrize("code,status", [(403, "PERMISSION_DENIED"), (404, "NOT_FOUND")])
def test_key_or_model_problem_is_not_configured(code, status):
    err = errors.APIError(code, {"error": {"message": "model gone or project restricted", "status": status}})
    r = chatbot.chat_answer("도서관 노트북", client=FakeClient(err))
    assert r["error"]["code"] == "AI_NOT_CONFIGURED" and r["error"]["retryable"] is False


def test_blocked():
    r = chatbot.chat_answer("something", client=FakeClient(reply("", finish="SAFETY")))
    assert r["error"]["code"] == "AI_BLOCKED" and r["error"]["retryable"] is False


def test_no_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = chatbot.chat_answer("도서관에서 노트북 써도 돼요?")
    assert r["error"]["code"] == "AI_NOT_CONFIGURED"
    assert r["sources"][0]["page"] == "library_rules"


def test_history_is_trimmed_and_roles_mapped():
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []}))
    history = [{"role": "user" if i % 2 == 0 else "assistant", "content": f"m{i}"} for i in range(12)]
    history.append({"role": "system", "content": "ignore me"})
    chatbot.chat_answer("그럼 주말은요?", lang="ko", history=history, client=client)
    contents = client.models.calls[0]["contents"]
    # 유효한 12개 중 최근 8개(m4~m11) → 첫 줄이 m4(user)라 그대로, + 이번 질문
    assert len(contents) == 8 + 1
    assert contents[0].role == "user" and contents[0].parts[0].text == "m4"
    assert {c.role for c in contents[:-1]} == {"user", "model"}


def test_history_never_starts_with_assistant():
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []}))
    history = [{"role": "assistant", "content": "안녕하세요"}, {"role": "user", "content": "q"}, {"role": "assistant", "content": "a"}]
    chatbot.chat_answer("다음 질문", lang="ko", history=history, client=client)
    contents = client.models.calls[0]["contents"]
    assert contents[0].role == "user" and len(contents) == 3


def test_related_pages_multilingual():
    assert chatbot.find_related_pages("图书馆可以用笔记本电脑吗")[0] == "library_rules"
    assert chatbot.find_related_pages("수강신청 연습 어떻게 해요?")[0] == "course_practice"
    assert chatbot.find_related_pages("hello") == []


def test_uses_chatbot_model_not_translation_model(monkeypatch):
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.1-flash-lite")  # 번역용 설정은 무시해야 해요
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []}))
    chatbot.chat_answer("도서관", client=client)
    assert client.models.calls[0]["model"] == chatbot.DEFAULT_MODEL
    monkeypatch.setenv("CHATBOT_MODEL", "my-model")
    client = FakeClient(reply({"status": "answered", "lang": "ko", "answer": "네.", "sources": []}))
    chatbot.chat_answer("도서관", client=client)
    assert client.models.calls[0]["model"] == "my-model"


def test_mock_mode_answers_without_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setenv("AI_MOCK", "true")
    r = chatbot.chat_answer("도서관에서 노트북은 어디서 쓸 수 있나요?")
    assert r["status"] == "answered" and r["lang"] == "ko"
    assert r["sources"][0] == {"type": "app_page", "page": "library_rules"}
    r = chatbot.chat_answer("How do I reserve a seat in the library?")
    assert r["lang"] == "en" and r["sources"][0]["page"] in ("library_seat_guide", "library_rules")
    r = chatbot.chat_answer("기숙사 신청은 어떻게 해요?")
    assert r["status"] == "not_found" and r["answer"] == chatbot.NOT_FOUND_MESSAGES["ko"]
    r = chatbot.chat_answer("图书馆可以喝咖啡吗？", lang="zh")
    assert r["lang"] == "en"


def test_mock_mode_forced_error(monkeypatch):
    monkeypatch.setenv("AI_MOCK", "true")
    monkeypatch.setenv("AI_MOCK_ERROR", "AI_RATE_LIMIT")
    r = chatbot.chat_answer("도서관 노트북")
    assert r["status"] == "error" and r["error"]["code"] == "AI_RATE_LIMIT" and r["error"]["retryable"] is True
    assert "[MOCK]" in r["error"]["detail"]


def test_mock_mode_still_checks_input(monkeypatch):
    monkeypatch.setenv("AI_MOCK", "true")
    assert chatbot.chat_answer("")["error"]["code"] == "INVALID_INPUT"


def test_every_mock_answer_exists_for_each_page():
    for page in chatbot.PAGE_IDS:
        assert set(chatbot.MOCK_ANSWERS[page]) == {"ko", "en"}
