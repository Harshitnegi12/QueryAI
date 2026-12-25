"""AI chat: takes a question, returns the checked SQL and its result."""
import json
import sqlite3
import time
from typing import Annotated

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, StringConstraints

from app.activity import log_activity
from app.ai.client import AiUnavailable
from app.ai.pipeline import Answer, CannotAnswer, answer_question
from app.datasets import ChosenData
from app.datasets.base import Dataset
from app.db.app_db import now, open_db
from app.db.business import QueryTimeout
from app.deps import CurrentUser, User
from app.results import describe

router = APIRouter(prefix="/api/chat", tags=["chat"])

QuestionText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=3, max_length=500)
]


class Question(BaseModel):
    question: QuestionText
    # History ids of the last questions in this chat, so "and in 2024?" makes sense.
    earlier_ids: list[int] = Field(default=[], max_length=3)


@router.post("")
def ask(form: Question, data: ChosenData, user: User) -> dict:
    started = time.monotonic()
    with open_db() as db:
        earlier = _find_earlier(db, data.key, user.id, form.earlier_ids)
        saved = None if earlier else _find_saved_answer(db, data.key, form.question)

    try:
        answer = _reuse(data, saved) or answer_question(data, form.question, earlier)
    except CannotAnswer as error:
        _save(user, data.key, form.question, started, error=str(error), corrections=error.corrections)
        raise HTTPException(422, str(error)) from error
    except AiUnavailable as error:
        _save(user, data.key, form.question, started, error=str(error))
        raise HTTPException(503, str(error)) from error

    history_id = _save(
        user,
        data.key,
        form.question,
        started,
        answer=answer,
        corrections=len(answer.fixes),
        is_follow_up=bool(earlier),
    )
    return {
        "id": history_id,
        "question": form.question,
        "title": answer.title,
        "sql": answer.sql,
        "fixes": answer.fixes,
        "follow_ups": answer.follow_ups,
        **answer.result,
        **describe(answer.result, data.currency),
    }


def _find_earlier(
    db: sqlite3.Connection, dataset: str, user_id: int, ids: list[int]
) -> list[dict]:
    """Only the employee's own successful questions, oldest first."""
    if not ids:
        return []
    marks = ", ".join("?" for _ in ids)
    rows = db.execute(
        "SELECT question, sql FROM query_history "
        f"WHERE dataset = ? AND employee_id = ? AND status = 'success' AND id IN ({marks}) ORDER BY id",
        (dataset, user_id, *ids),
    )
    return [dict(row) for row in rows]


def _find_saved_answer(
    db: sqlite3.Connection, dataset: str, question: str
) -> sqlite3.Row | None:
    """The same question asked before needs no new AI call."""
    return db.execute(
        "SELECT title, sql, follow_ups FROM query_history "
        "WHERE dataset = ? AND LOWER(question) = LOWER(?) "
        "AND status = 'success' AND is_follow_up = 0 "
        "ORDER BY id DESC LIMIT 1",
        (dataset, question),
    ).fetchone()


def _reuse(data: Dataset, saved: sqlite3.Row | None) -> Answer | None:
    if saved is None:
        return None
    try:
        result = data.db.run_query(saved["sql"])
    except (sqlite3.Error, QueryTimeout):
        return None  # The database changed since then, so ask the AI again.
    return Answer(saved["title"], saved["sql"], result, json.loads(saved["follow_ups"]))


def _save(
    user: CurrentUser,
    dataset: str,
    question: str,
    started: float,
    answer: Answer | None = None,
    error: str = "",
    corrections: int = 0,
    is_follow_up: bool = False,
) -> int:
    with open_db() as db:
        log_activity(db, user.id, user.session_id, "question", question)
        return db.execute(
            "INSERT INTO query_history (employee_id, dataset, question, title, sql, follow_ups, status, "
            "error, corrections, is_follow_up, row_count, duration_ms, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                user.id,
                dataset,
                question,
                answer.title if answer else "",
                answer.sql if answer else "",
                json.dumps(answer.follow_ups if answer else []),
                "success" if answer else "failed",
                error,
                corrections,
                is_follow_up,
                len(answer.result["rows"]) if answer else 0,
                int((time.monotonic() - started) * 1000),
                now().isoformat(),
            ),
        ).lastrowid
