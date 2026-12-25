"""Measures how often the AI is right, with and without the verifier.

    .venv\\Scripts\\python -m accuracy.run            next 10 questions
    .venv\\Scripts\\python -m accuracy.run --count 50 up to 50 questions
    .venv\\Scripts\\python -m accuracy.run --report   only show the score so far
    .venv\\Scripts\\python -m accuracy.run --data shop      the online shopping store instead of Chinook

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
from app.datasets import DATASETS
from app.datasets.base import Dataset
from app.db.business import QueryTimeout, UnsafeQuery

FOLDER = Path(__file__).parent


def load_questions(data: Dataset) -> list[dict]:
    return json.loads((FOLDER / f"{data.key}.json").read_text(encoding="utf-8"))


def ask(data: Dataset, item: dict) -> dict:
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
        final = pipeline.answer_question(data, item["question"])
        final_sql, fixes = final.sql, final.fixes
    except pipeline.CannotAnswer:
        final_sql, fixes = None, []
    finally:
        pipeline.ask_ai = ask_ai

    first_sql = next((sql for sql in drafts if _is_safe(data, sql)), None)
    return {
        "id": item["id"],
        "model": settings.gemini_model,
        "calls": calls,
        "without_verifier": _is_right(data, item, first_sql),
        "with_verifier": _is_right(data, item, final_sql),
        "first_sql": first_sql,
        "final_sql": final_sql,
        "fixes": fixes,
    }


def _is_safe(data: Dataset, sql: str) -> bool:
    try:
        data.db.check_query(sql)
    except UnsafeQuery:
        return False
    return True


def _is_right(data: Dataset, item: dict, sql: str | None) -> bool:
    if not sql:
        return False
    try:
        actual = data.db.run_query(sql)["rows"]
    except (sqlite3.Error, QueryTimeout):
        return False
    return same_answer(data.db.run_query(item["sql"])["rows"], actual, item["ordered"])


def load_results(file: Path) -> list[dict]:
    return json.loads(file.read_text(encoding="utf-8")) if file.exists() else []


def report(questions: list[dict], results: list[dict]) -> None:
    levels = {item["id"]: item["level"] for item in questions}
    print(f"\n{'':10}{'Asked':>8}{'Without':>10}{'With':>8}")
    for level in ("easy", "medium", "hard", "all"):
        rows = [row for row in results if level in ("all", levels[row["id"]])]
        if rows:
            print(
                f"{level:10}{len(rows):>8}{_percent(rows, 'without_verifier'):>10}"
                f"{_percent(rows, 'with_verifier'):>8}"
            )
    print(f"\n{len(results)} of {len(questions)} questions done.")


def _percent(rows: Iterable[dict], key: str) -> str:
    scores = [row[key] for row in rows]
    return f"{100 * sum(scores) / len(scores):.0f}%"


def main() -> None:
    parser = argparse.ArgumentParser(description="Accuracy test")
    parser.add_argument("--count", type=int, default=10, help="how many questions to ask now")
    parser.add_argument("--data", choices=DATASETS, default="chinook", help="which database")
    parser.add_argument("--report", action="store_true", help="only show the score so far")
    options = parser.parse_args()

    # One model for the whole test keeps the comparison fair.
    settings.gemini_backup_model = settings.groq_api_key = ""
    data = DATASETS[options.data]
    questions = load_questions(data)
    results_file = FOLDER / f"results_{data.key}.json"
    results = load_results(results_file)
    done = {row["id"] for row in results}
    waiting = [item for item in questions if item["id"] not in done]

    for item in [] if options.report else waiting[: options.count]:
        try:
            row = ask(data, item)
        except AiUnavailable as error:
            print(f"Stopped: {error} Run this again later to go on.")
            break
        results.append(row)
        results_file.write_text(json.dumps(results, indent=2), encoding="utf-8")
        print(f"{item['id']:>3} without: {_mark(row['without_verifier'])}  with: {_mark(row['with_verifier'])}  {item['question']}")
    report(questions, results)


def _mark(is_right: bool) -> str:
    return "right" if is_right else "WRONG"


if __name__ == "__main__":
    main()
