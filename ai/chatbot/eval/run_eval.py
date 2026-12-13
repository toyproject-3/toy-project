"""테스트 질문 30개로 챗봇을 채점해요. 실제 Gemini를 부르므로 .env에 키가 있어야 해요.

실행: python eval/run_eval.py
결과: 화면에 점수가 나오고, eval/results.csv에 질문별 결과가 저장돼요.

채점 기준
- 상태 정확도: answered / not_found를 맞게 골랐는지
- 출처 정확도: answered 질문에서 기대한 페이지(| 로 구분한 것 중 하나)가 sources에 들어 있는지
- 언어 정확도: 한국어 질문엔 한국어, 그 밖의 언어(영·중·몽) 질문엔 영어로 답했는지 (lang=None으로 자동 감지를 시험해요)
- "모른다" 비율: 자료에 없는 질문에 not_found라고 답한 비율 (할루시네이션을 얼마나 막았는지)
"""

import csv
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

try:
    from dotenv import load_dotenv
    load_dotenv(ROOT / ".env")
except ImportError:
    pass

import chatbot  # noqa: E402


def main():
    rows = list(csv.DictReader(open(ROOT / "eval" / "questions.csv", encoding="utf-8")))
    results = []
    for row in rows:
        r = chatbot.chat_answer(row["question"], lang=None)
        if "error" in r:
            print(f'[{row["id"]}] 오류 {r["error"]["code"]}: {r["error"].get("detail", "")}')
            if r["error"]["code"] == "AI_RATE_LIMIT":
                time.sleep(60)  # 한도에 걸리면 1분 쉬었다가 계속
            results.append({**row, "status": "error", "lang_out": "", "pages": "", "answer": r["error"]["code"]})
            continue
        pages = [s["page"] for s in r["sources"]]
        results.append({**row, "status": r["status"], "lang_out": r["lang"], "pages": " ".join(pages), "answer": r["answer"]})
        print(f'[{row["id"]}] {row["question"][:30]} → {r["status"]} {pages}')
        time.sleep(4.5)  # 무료 한도(분당 15번) 아래로 유지: 60초 / 15번 = 4초 + 여유

    ok = [x for x in results if x["status"] != "error"]
    answerable = [x for x in ok if x["expected_status"] == "answered"]
    unanswerable = [x for x in ok if x["expected_status"] == "not_found"]

    def pct(n, d):
        return f"{n}/{d} ({(n / d * 100 if d else 0):.0f}%)"

    print("\n=== 결과 ===")
    print("상태 정확도  :", pct(sum(x["status"] == x["expected_status"] for x in ok), len(ok)))
    print("출처 정확도  :", pct(sum(bool(set(x["expected_page"].split("|")) & set(x["pages"].split())) for x in answerable), len(answerable)))
    print("언어 정확도  :", pct(sum(x["lang_out"] == x["expected_lang"] for x in ok), len(ok)))
    print('"모른다" 비율:', pct(sum(x["status"] == "not_found" for x in unanswerable), len(unanswerable)))
    print("오류         :", len(results) - len(ok))

    out = ROOT / "eval" / "results.csv"
    with open(out, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        w.writeheader()
        w.writerows(results)
    print(f"\n질문별 결과: {out}")


if __name__ == "__main__":
    main()
