"""Measures how often the AI is right, with and without the verifier.

    .venv\\Scripts\\python -m accuracy.run            next 10 questions
    .venv\\Scripts\\python -m accuracy.run --count 50 up to 50 questions
    .venv\\Scripts\\python -m accuracy.run --report   only show the score so far

Each question is asked once. "Without" is the first draft that passes the safety check.
"With" is the final answer after the verifier. Both start from the same draft, so the
difference comes from the verifier. Answers are saved, so the test can go on another day.
"""
import argparse
import json
import sqlite3
from collections.abc import Iterable
from pathlib import Path

from accuracy.compare import same_answer
from app.ai import pipeline
from app.ai.client import AiUnavailable
from app.ai.models import Draft
from app.config import settings
from app.db import chinook

FOLDER = Path(__file__).parent
QUESTIONS = json.loads((FOLDER / "questions.json").read_text(encoding="utf-8"))
RESULTS = FOLDER / "results.json"


def ask(item: dict) -> dict:
    """Ask one question and score the first draft and the final answer."""
    drafts, calls = [], 0
    ask_ai = pipeline.ask_ai

    def recording_ask(answer_type, instructions, message):
        nonlocal calls
        calls += 1
        answer = ask_ai(answer_type, instructions, message)
        if isinstance(answer, Draft) and answer.can_answer:
            drafts.append(answer.sql.strip().rstrip(";"))
        return answer

    pipeline.ask_ai = recording_ask
    try:
        final = pipeline.answer_question(item["question"])
        final_sql, fixes = final.sql, final.fixes
    except pipeline.CannotAnswer:
        final_sql, fixes = None, []
    finally:
        pipeline.ask_ai = ask_ai

    first_sql = next(filter(_is_safe, drafts), None)
    return {
        "id": item["id"],
        "model": settings.gemini_model,
        "calls": calls,
        "without_verifier": _is_right(item, first_sql),
        "with_verifier": _is_right(item, final_sql),
        "first_sql": first_sql,
        "final_sql": final_sql,
        "fixes": fixes,
    }


def _is_safe(sql: str) -> bool:
    try:
        chinook.check_query(sql)
    except chinook.UnsafeQuery:
        return False
    return True


def _is_right(item: dict, sql: str | None) -> bool:
    if not sql:
        return False
    try:
        actual = chinook.run_query(sql)["rows"]
    except (sqlite3.Error, chinook.QueryTimeout):
        return False
    return same_answer(chinook.run_query(item["sql"])["rows"], actual, item["ordered"])


def load_results() -> list[dict]:
    return json.loads(RESULTS.read_text(encoding="utf-8")) if RESULTS.exists() else []


def report(results: list[dict]) -> None:
    levels = {item["id"]: item["level"] for item in QUESTIONS}
    print(f"\n{'':10}{'Asked':>8}{'Without':>10}{'With':>8}")
    for level in ("easy", "medium", "hard", "all"):
        rows = [row for row in results if level in ("all", levels[row["id"]])]
        if rows:
            print(
                f"{level:10}{len(rows):>8}{_percent(rows, 'without_verifier'):>10}"
                f"{_percent(rows, 'with_verifier'):>8}"
            )
    print(f"\n{len(results)} of {len(QUESTIONS)} questions done.")


def _percent(rows: Iterable[dict], key: str) -> str:
    scores = [row[key] for row in rows]
    return f"{100 * sum(scores) / len(scores):.0f}%"


def main() -> None:
    parser = argparse.ArgumentParser(description="Accuracy test")
    parser.add_argument("--count", type=int, default=10, help="how many questions to ask now")
    parser.add_argument("--report", action="store_true", help="only show the score so far")
    options = parser.parse_args()

    # One model for the whole test keeps the comparison fair.
    settings.gemini_backup_model = settings.groq_api_key = ""
    results = load_results()
    done = {row["id"] for row in results}
    waiting = [item for item in QUESTIONS if item["id"] not in done]

    for item in [] if options.report else waiting[: options.count]:
        try:
            row = ask(item)
        except AiUnavailable as error:
            print(f"Stopped: {error} Run this again later to go on.")
            break
        results.append(row)
        RESULTS.write_text(json.dumps(results, indent=2), encoding="utf-8")
        print(f"{item['id']:>3} without: {_mark(row['without_verifier'])}  with: {_mark(row['with_verifier'])}  {item['question']}")
    report(results)


def _mark(is_right: bool) -> str:
    return "right" if is_right else "WRONG"


if __name__ == "__main__":
    main()
