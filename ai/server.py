"""BE(Spring, Java)가 AI 함수(파이썬)를 부르기 위한 작은 내부 서버예요.

Java는 파이썬 함수를 바로 import할 수 없어서, 번역·챗봇 함수를 HTTP로 열어 둡니다.
  POST /translate  → translator.translate_content(payload)  (은재님 번역)
  POST /chat       → chatbot.chat_answer(message, lang, history)  (예담님 챗봇)
  GET  /health     → {"ok": true}

- 두 함수의 입력·출력 형식은 그대로 전달해요 (BE가 형식에 맞춰 호출).
- 실패도 HTTP 200 + {"error": ...} / {"status": "error", ...}로 돌려줘요 (함수가 돌려준 그대로).
- 이 서버는 인터넷에 열지 말고 BE 서버 안에서만 쓰세요. 로그인 확인은 BE가 해요.
- 설정(키, AI_MOCK 등)은 기존처럼 ai/.env를 읽어요.

실행 (ai/ 폴더에서):
    uvicorn server:app --port 8000
BE 설정: AI_MODE=http, AI_BASE_URL=http://localhost:8000
"""

from typing import Any

from fastapi import Body, FastAPI
from pydantic import BaseModel

try:
    from dotenv import load_dotenv
    load_dotenv()  # ai/.env
except ImportError:
    pass

from translator import translate_content
from chatbot import chat_answer

app = FastAPI(title="Sungshin Guide AI (internal)")


@app.post("/translate")
def translate(payload: dict[str, Any] = Body(...)) -> dict:
    # 은재님 명세 입력 그대로: {type, category, title, body, source_lang, target_langs}
    return translate_content(payload)


class Turn(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    lang: str | None = None
    history: list[Turn] = []


@app.post("/chat")
def chat(req: ChatRequest) -> dict:
    return chat_answer(req.message, lang=req.lang, history=[t.model_dump() for t in req.history])


@app.get("/health")
def health() -> dict:
    return {"ok": True}
