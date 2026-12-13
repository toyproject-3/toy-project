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
import logging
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
    "id", "direction", "check", "seconds", "source_lang", "notes_count", "notes_before", "notes_after",
    "error", "result_json",
    "check_note_term_in_body", "check_source_removed", "check_ko_notes_empty",
]


class NotesStatsHandler(logging.Handler):
    """translator 의 DEBUG 로그에서 notes 필터 숫자를 받아 둔다."""

    def __init__(self):
        super().__init__(level=logging.DEBUG)
        self.last = None

    def emit(self, record):
        stats = getattr(record, "notes_stats", None)
        if stats is not None:
            self.last = stats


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
    parser.add_argument("--stop-on-limit", action="store_true", help="AI_RATE_LIMIT 가 나면 그 자리에서 멈춤 (무료 한도 파악용)")
    args = parser.parse_args()

    sys.stdout.reconfigure(encoding="utf-8")
    notes_handler = NotesStatsHandler()
    translator_logger = logging.getLogger("ai.translator")
    translator_logger.setLevel(logging.DEBUG)
    translator_logger.addHandler(notes_handler)
    notes_total = {"before": 0, "after": 0}
    filter_reasons = {}  # 버린 이유별 합계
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
    stopped_at = None  # 한도에 걸려 멈춘 문장 id
    call_count = 0  # 실제로 보낸 테스트 호출 수
    for case in cases:
        run_seconds = []
        result = None
        errors = []
        for _ in range(args.repeat):
            if not first_call and args.delay:
                time.sleep(args.delay)  # 분당 요청 수 제한 피하기
            first_call = False
            notes_handler.last = None
            start = time.perf_counter()
            result = translate_content(case["input"], parallel=args.parallel)
            call_count += 1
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
            stats = notes_handler.last
            if stats:
                notes_total["before"] += stats["before"]
                notes_total["after"] += stats["after"]
                for key, value in stats.items():
                    if key not in ("before", "after"):
                        filter_reasons[key] = filter_reasons.get(key, 0) + value
            if args.stop_on_limit and "error" in result and result["error"]["code"] == "AI_RATE_LIMIT":
                stopped_at = case["id"]
                break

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
            "notes_before": stats["before"] if stats else "",  # 마지막 실행 기준
            "notes_after": stats["after"] if stats else "",
            "error": ",".join(errors),
            "result_json": json.dumps(result, ensure_ascii=False),  # 마지막 실행 결과
            "check_note_term_in_body": term_ok,
            "check_source_removed": source_removed,
            "check_ko_notes_empty": ko_empty,
        }
        rows.append(row)
        notes_text = f"notes {stats['before']}→{stats['after']}" if stats else f"notes {notes_count}"
        status = row["error"] or f"{row['source_lang']} · {notes_text}"
        print(
            f"[{case['id']:>2}] {avg:5.2f}초  {status:<22} "
            f"term:{term_ok} 원문제외:{source_removed} ko빈notes:{ko_empty}"
        )
        if stopped_at is not None:
            print(f"\n⚠ {stopped_at}번 문장({call_count}번째 호출)에서 한도에 걸려 멈췄어요.")
            break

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
    labels = {
        "lang_rule": "원문·ko 규칙", "term_not_in_body": "term 없음", "not_dictionary": "사전 아님",
        "wrong_language": "설명 언어", "over_max": "2개 초과", "bad_shape": "형식",
    }
    reasons = ", ".join(f"{labels.get(k, k)} {v}" for k, v in filter_reasons.items() if v)
    print(f"notes 필터 전 → 후: {notes_total['before']} → {notes_total['after']}" + (f" (버린 이유: {reasons})" if reasons else ""))
    if stopped_at is not None:
        print(f"한도로 멈춤: {stopped_at}번 문장 · {call_count}번째 호출 · 문장 {len(rows)}/{len(cases)}개까지 진행")
    print(f"결과 파일: {out_path}")


if __name__ == "__main__":
    main()
