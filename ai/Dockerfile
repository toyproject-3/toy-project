FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt "fastapi>=0.110" "uvicorn>=0.29"
COPY . .
# Railway가 PORT를 정해 줌. "::"로 열어야 Railway 내부망(IPv6)에서 BE가 접근 가능
CMD uvicorn server:app --host 0.0.0.0 --port ${PORT:-8000}
