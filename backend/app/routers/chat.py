"""AI chat: takes a question, sends each step as it is done, then the checked answer."""
import json
import sqlite3
import time
from collections.abc import Iterator
from typing import Annotated

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, StringConstraints

from app.activity import log_activity
from app.ai.client import AiUnavailable
from app.ai.pipeline import Answer, CannotAnswer, work_on
from app.config import settings
from app.datasets import ChosenData
from app.datasets.base import Dataset
from app.db.app_db import INDIA_SQL, india_now, now, open_db
from app.db.business import QueryTimeout
from app.deps import CurrentUser, User
from app.plans import Plan, describe_plan, find_plan, question_of, sql_text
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
def ask(form: Question, data: ChosenData, user: User) -> StreamingResponse:
    """One JSON object on each line. The last one holds the answer or the error."""
    _check_daily_limit(user)
    lines = (json.dumps(event) + "\n" for event in _work(form, data, user))
    # "identity" keeps the lines out of the compression, which would hold the steps back.
    return StreamingResponse(
        lines, media_type="application/x-ndjson", headers={"Content-Encoding": "identity"}
    )


@router.post("/plan")
def ask_plan(plan: Plan, data: ChosenData, user: User) -> dict:
    """A question whose words were changed. The SQL comes from a template, not from the AI."""
    if plan.year is not None and plan.year not in data.years:
        raise HTTPException(422, f"Pick a year from {data.first_year} to {data.last_year}.")
    started = time.monotonic()
    question, sql = question_of(data, plan), sql_text(data, plan)
    answer = Answer(question, sql, data.db.run_query(sql))
    return _finish(user, data, question, started, answer, plan)


def _check_daily_limit(user: CurrentUser) -> None:
    """The free AI allows only so many questions, so nobody can use up all of them."""
    mine, everyone = settings.questions_per_day, settings.questions_per_day_everyone
    if not mine and not everyone:
        return
    with open_db() as db:
        asked, asked_by_all = db.execute(
            "SELECT COALESCE(SUM(employee_id = ?), 0), COUNT(*) FROM query_history "
            f"WHERE date(created_at, {INDIA_SQL}) = ?",
            (user.id, india_now().date().isoformat()),
        ).fetchone()
    if mine and asked >= mine:
        raise HTTPException(429, f"You have asked {mine} questions today. Please come back tomorrow.")
    if everyone and asked_by_all >= everyone:
        raise HTTPException(429, "The team has used today's questions. Please come back tomorrow.")


def _work(form: Question, data: Dataset, user: CurrentUser) -> Iterator[dict]:
    started = time.monotonic()
    with open_db() as db:
        earlier = _find_earlier(db, data.key, user.id, form.earlier_ids)
        saved = None if earlier else _find_saved_answer(db, data.key, form.question)

    try:
        answer = _reuse(data, saved) or (yield from work_on(data, form.question, earlier))
    except CannotAnswer as error:
        _save(user, data.key, form.question, started, error=str(error), corrections=error.corrections)
        yield {"step": "error", "detail": str(error), "reason": "cannot_answer"}
        return
    except AiUnavailable as error:
        _save(user, data.key, form.question, started, error=str(error))
        yield {"step": "error", "detail": str(error), "reason": "ai_unavailable"}
        return

    # "And in 2024?" means nothing without the question before it, so it has no plan.
    plan = None if earlier else find_plan(data, form.question, answer.result)
    yield {
        "step": "answer",
        **_finish(user, data, form.question, started, answer, plan, is_follow_up=bool(earlier)),
    }


def _finish(
    user: CurrentUser,
    data: Dataset,
    question: str,
    started: float,
    answer: Answer,
    plan: Plan | None,
    is_follow_up: bool = False,
) -> dict:
    """Save the answer and describe it for the page."""
    history_id = _save(
        user,
        data.key,
        question,
        started,
        answer=answer,
        corrections=len(answer.fixes),
        is_follow_up=is_follow_up,
    )
    return {
        "id": history_id,
        "question": question,
        "title": answer.title,
        "sql": answer.sql,
        "fixes": answer.fixes,
        "follow_ups": answer.follow_ups,
        "editable": describe_plan(data, plan) if plan else None,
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
