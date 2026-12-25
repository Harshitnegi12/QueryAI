"""From a question to a checked result.

1. Pinecone finds the tables, and the writer agent drafts SQL.
2. The safety check allows only one SELECT on real tables and columns.
3. The verifier agent checks that the SQL matches the question.
4. The query runs on the read-only database.

If step 2, 3 or 4 finds a problem, the writer tries again with that problem in mind.
Each finished step is reported at once, so the page can show the work as it happens.
"""
import sqlite3
from collections.abc import Generator
from dataclasses import dataclass, field

from app.ai.client import ask_ai
from app.ai.models import Draft, Review
from app.ai.prompts import checker_instructions, writer_instructions
from app.ai.tables import find_tables
from app.config import settings
from app.datasets.base import Dataset
from app.db.business import QueryTimeout, UnsafeQuery


class CannotAnswer(Exception):
    """The question has no trustworthy answer. The message is shown to the user."""

    def __init__(self, message: str, corrections: int = 0) -> None:
        super().__init__(message)
        self.corrections = corrections


@dataclass
class Answer:
    title: str
    sql: str
    result: dict
    follow_ups: list[str] = field(default_factory=list)
    fixes: list[str] = field(default_factory=list)


def answer_question(
    data: Dataset, question: str, earlier: list[dict] | None = None
) -> Answer:
    """Do all steps and return only the answer."""
    steps = work_on(data, question, earlier)
    while True:
        try:
            next(steps)
        except StopIteration as done:
            return done.value


def work_on(
    data: Dataset, question: str, earlier: list[dict] | None = None
) -> Generator[dict, None, Answer]:
    """Yield each step when it is done, and return the answer.

    `earlier` holds recent questions with their SQL, so follow-up questions work.
    Steps are: written (title, sql), safe, matches, and problem (text).
    """
    context = _describe_earlier(earlier or [])
    request = f"{context}Question: {question}"
    fixes: list[str] = []

    tables = find_tables(data, request)
    for _ in range(settings.max_sql_attempts):
        draft = ask_ai(Draft, writer_instructions(data, tables), request)
        if tables and not draft.can_answer:
            # Perhaps a table was missing, so ask once more with all of them.
            tables = None
            draft = ask_ai(Draft, writer_instructions(data), request)
        if not draft.can_answer or not draft.sql.strip():
            raise CannotAnswer(
                draft.reason or "This data cannot answer that question.", len(fixes)
            )

        sql = draft.sql.strip().rstrip(";").strip()
        yield {"step": "written", "title": draft.title, "sql": sql}
        problem, result = yield from _check_and_run(data, f"{context}Question: {question}", sql)
        if result is not None:
            return Answer(draft.title, sql, result, draft.follow_ups[:3], fixes)

        yield {"step": "problem", "text": problem}
        fixes.append(problem)
        tables = None  # A correction sees every table.
        request = (
            f"{context}Question: {question}\n\nYour last SQL was:\n{sql}\n\n"
            f"Problem found: {problem}\nWrite a corrected query."
        )

    raise CannotAnswer(
        "I could not write a query I trust for this. Please word the question another way.",
        len(fixes),
    )


def _check_and_run(
    data: Dataset, question: str, sql: str
) -> Generator[dict, None, tuple[str, dict | None]]:
    """Return the problem found, or an empty text and the result."""
    try:
        data.db.check_query(sql)
    except UnsafeQuery as error:
        return f"The database did not accept the query: {error}.", None
    yield {"step": "safe"}

    review = ask_ai(Review, checker_instructions(data), f"{question}\n\nSQL:\n{sql}")
    if not review.is_correct:
        return review.problem or "The query does not match the question.", None
    yield {"step": "matches"}

    try:
        return "", data.db.run_query(sql)
    except QueryTimeout:
        return "The query took too long. Make it simpler.", None
    except sqlite3.Error as error:
        return f"The query failed while running: {error}.", None


def _describe_earlier(earlier: list[dict]) -> str:
    if not earlier:
        return ""
    lines = [f"Question: {item['question']}\nSQL: {item['sql']}" for item in earlier]
    return "Earlier in this chat:\n" + "\n\n".join(lines) + "\n\nNow answer this one.\n"
