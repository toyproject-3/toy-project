"""test_cases.json 21개 문장을 돌려서 시간과 결과를 CSV 로 저장한다.

사용법 (저장소 루트에서):
  python ai/tests/run_tests.py              # 한 번에 호출
  python ai/tests/run_tests.py --parallel   # 언어별 동시 호출
  python ai/tests/run_tests.py --repeat 3   # 문장마다 3번 돌려 평균 시간
  python ai/tests/run_tests.py --delay 13   # 호출 사이 13초 쉬기 (무료 키 분당 5회 제한)
"""

import argparse
import csv
import json
import os
import sys
import time
from datetime import datetime
from pathlib import Path

TESTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(TESTS_DIR.parent))  # ai/ 폴더를 import 경로에 추가

from translator import TIME_LIMIT_SEC, translate_content  # noqa: E402

CASES_PATH = TESTS_DIR / "test_cases.json"
RESULTS_DIR = TESTS_DIR / "results"

COLUMNS = [
    "id", "direction", "check", "seconds", "source_lang", "notes_count", "error", "result_json",
    "check_note_term_in_body", "check_source_removed", "check_ko_notes_empty",
]


def auto_checks(result):
    """자동 확인 3가지. 해당 없으면 '-'."""
    if "error" in result:
        return "-", "-", "-"
    translations = result["translations"]
    source = result["source_lang"]

    term_ok = all(
        note["term"] in t["body"] for t in translations.values() for note in t["notes"]
    )
    source_removed = "-" if source == "other" else source not in translations
    ko_empty = "-" if "ko" not in translations else translations["ko"]["notes"] == []

    def mark(value):
        return value if value == "-" else ("OK" if value else "FAIL")

    return mark(term_ok), mark(source_removed), mark(ko_empty)


def main():
    parser = argparse.ArgumentParser(description="AI 번역 자동 테스트")
    parser.add_argument("--parallel", action="store_true", help="언어별 동시 호출 방식으로 테스트")
    parser.add_argument("--repeat", type=int, default=1, help="문장마다 반복 횟수 (평균 시간)")
    parser.add_argument("--delay", type=float, default=0, help="호출 사이 쉬는 시간(초). 걸린 시간에는 넣지 않음")
    args = parser.parse_args()

    sys.stdout.reconfigure(encoding="utf-8")
    cases = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    RESULTS_DIR.mkdir(exist_ok=True)
    mode = "parallel" if args.parallel else "single"
    model = os.environ.get("GEMINI_MODEL", "unknown").replace("/", "-")
    out_path = RESULTS_DIR / f"{datetime.now():%Y%m%d_%H%M%S}_{model}_{mode}.csv"

    all_seconds = []  # 모든 실행의 시간
    ok_seconds = []  # 성공한 실행의 시간 (평균은 이것으로)
    error_codes = {}  # 오류 코드별 개수
    over_limit = 0
    error_count = 0
    rows = []

    print(f"모델: {model} · 모드: {mode} · 반복: {args.repeat}회 · 문장: {len(cases)}개 · 쉬는 시간: {args.delay}초\n")
    first_call = True
    for case in cases:
        run_seconds = []
        result = None
        errors = []
        for _ in range(args.repeat):
            if not first_call and args.delay:
                time.sleep(args.delay)  # 분당 요청 수 제한 피하기
            first_call = False
            start = time.perf_counter()
            result = translate_content(case["input"], parallel=args.parallel)
            seconds = time.perf_counter() - start
            run_seconds.append(seconds)
            all_seconds.append(seconds)
            timed_out = "error" in result and result["error"]["code"] == "AI_TIMEOUT"
            if seconds > TIME_LIMIT_SEC or timed_out:  # 시간 초과로 끊긴 것도 셈
                over_limit += 1
            if "error" in result:
                error_count += 1
                errors.append(result["error"]["code"])
                error_codes[result["error"]["code"]] = error_codes.get(result["error"]["code"], 0) + 1
            else:
                ok_seconds.append(seconds)

        avg = sum(run_seconds) / len(run_seconds)
        notes_count = (
            sum(len(t["notes"]) for t in result["translations"].values()) if "error" not in result else 0
        )
        term_ok, source_removed, ko_empty = auto_checks(result)
        row = {
            "id": case["id"],
            "direction": case["direction"],
            "check": case["check"],
            "seconds": f"{avg:.2f}",
            "source_lang": result.get("source_lang", ""),
            "notes_count": notes_count,
            "error": ",".join(errors),
            "result_json": json.dumps(result, ensure_ascii=False),  # 마지막 실행 결과
            "check_note_term_in_body": term_ok,
            "check_source_removed": source_removed,
            "check_ko_notes_empty": ko_empty,
        }
        rows.append(row)
        status = row["error"] or f"{row['source_lang']} · notes {notes_count}"
        print(
            f"[{case['id']:>2}] {avg:5.2f}초  {status:<22} "
            f"term:{term_ok} 원문제외:{source_removed} ko빈notes:{ko_empty}"
        )

    # utf-8-sig: 엑셀에서 열어도 한글이 안 깨지게
    with open(out_path, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    total = len(all_seconds)
    print("\n===== 요약 =====")
    if ok_seconds:
        print(
            f"평균 시간(성공 {len(ok_seconds)}개): {sum(ok_seconds) / len(ok_seconds):.2f}초 "
            f"(최소 {min(ok_seconds):.2f} · 최대 {max(ok_seconds):.2f})"
        )
    else:
        print("평균 시간: 성공한 실행이 없어요")
    print(f"{TIME_LIMIT_SEC}초 넘은 개수(시간 초과 포함): {over_limit} / {total}")
    detail = ", ".join(f"{code} {n}" for code, n in error_codes.items())
    print(f"오류 개수: {error_count} / {total}" + (f" ({detail})" if detail else ""))
    print(f"결과 파일: {out_path}")


if __name__ == "__main__":
    main()
