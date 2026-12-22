"""(선택) chat_answer()를 작은 HTTP 서버로 띄우는 파일이에요.

BE가 Python이 아니라서 함수를 바로 import할 수 없을 때만 써요.
BE 서버가 내부에서 http://localhost:8001/chat 으로 호출하고, FE에는 BE의 /api/chat만 열어요.
이 서버는 밖(인터넷)에 열지 말고 BE 서버 안에서만 쓰세요. 로그인 확인은 BE가 해요.

실행: uvicorn server:app --port 8001
"""

from fastapi import FastAPI
from pydantic import BaseModel

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from chatbot import chat_answer

app = FastAPI(title="Suryong chatbot (internal)")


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
