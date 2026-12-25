"""Shared FastAPI dependencies: database connection and the logged-in user."""
import sqlite3
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Request

from app.config import settings
from app.db.app_db import now, open_db
from app.security import hash_token

SESSION_COOKIE = "queryai_session"


def get_client_ip(request: Request) -> str:
    """Online, the host's proxy sits in between and writes the visitor's address in a header.

    Each host has its own header, and visitors can fake the header of the other one.
    """
    direct = request.client.host if request.client else ""
    if not settings.online:
        return direct
    header = "x-vercel-forwarded-for" if settings.vercel else "cf-connecting-ip"
    return request.headers.get(header, direct)


ClientIp = Annotated[str, Depends(get_client_ip)]


def get_db() -> Iterator[sqlite3.Connection]:
    with open_db() as db:
        yield db


Database = Annotated[sqlite3.Connection, Depends(get_db, scope="function")]


@dataclass
class CurrentUser:
    id: int
    session_id: int
    name: str
    role: str

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def get_current_user(
    token: Annotated[str | None, Cookie(alias=SESSION_COOKIE)] = None,
) -> CurrentUser:
    # A short connection of its own, so a slow AI answer never locks the database.
    with open_db() as db:
        return _find_user(db, token)


def _find_user(db: sqlite3.Connection, token: str | None) -> CurrentUser:
    row = db.execute(
        "SELECT s.id AS session_id, s.login_at, s.last_active_at, e.id, e.name, e.role "
        "FROM sessions s JOIN employees e ON e.id = s.employee_id "
        "WHERE s.token_hash = ? AND s.logout_at IS NULL AND e.is_active = 1",
        (hash_token(token or ""),),
    ).fetchone()

    current_time = now()
    max_age = timedelta(hours=settings.session_hours)
    if row is None or current_time - datetime.fromisoformat(row["login_at"]) > max_age:
        raise HTTPException(401, "Please log in to continue.")

    _add_active_time(db, row["session_id"], row["last_active_at"], current_time)
    return CurrentUser(row["id"], row["session_id"], row["name"], row["role"])


def _add_active_time(
    db: sqlite3.Connection, session_id: int, last_active_at: str, current_time: datetime
) -> None:
    """Count the time since the last request, unless the employee was idle."""
    gap = int((current_time - datetime.fromisoformat(last_active_at)).total_seconds())
    worked = gap if 0 < gap <= settings.idle_minutes * 60 else 0
    db.execute(
        "UPDATE sessions SET last_active_at = ?, active_seconds = active_seconds + ? "
        "WHERE id = ?",
        (current_time.isoformat(), worked, session_id),
    )


User = Annotated[CurrentUser, Depends(get_current_user, scope="function")]


def get_admin(user: User) -> CurrentUser:
    if not user.is_admin:
        raise HTTPException(403, "Only an admin can do this.")
    return user


Admin = Annotated[CurrentUser, Depends(get_admin, scope="function")]
