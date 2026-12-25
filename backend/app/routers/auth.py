"""Login, logout and the employee's own profile."""
import logging
from datetime import timedelta

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

from app.activity import log_activity
from app.config import settings
from app.db.app_db import now, open_db
from app.deps import SESSION_COOKIE, ClientIp, Database, User
from app.employees import get_employee
from app.security import hash_password, hash_token, new_token, verify_password

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginForm(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=128)


class ThemeForm(BaseModel):
    theme: str = Field(pattern="^[a-z]{1,20}$")  # A name from frontend/src/designs/index.js.


class PasswordForm(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


@router.post("/login")
def login(form: LoginForm, request: Request, response: Response, ip: ClientIp) -> dict:
    email = form.email.strip()
    browser = request.headers.get("user-agent", "")[:300]

    # Separate connections, so a failed attempt is saved before the error is raised.
    with open_db() as db:
        window_start = (now() - timedelta(minutes=settings.lockout_minutes)).isoformat()
        for_email, from_ip = db.execute(
            "SELECT COALESCE(SUM(email = ?), 0), COALESCE(SUM(ip = ?), 0) "
            "FROM failed_logins WHERE attempted_at > ?",
            (email, ip, window_start),
        ).fetchone()
        employee = db.execute(
            "SELECT id, password_hash, is_active FROM employees WHERE email = ?", (email,)
        ).fetchone()
        waiting = db.execute(
            "SELECT password_hash FROM access_requests WHERE email = ?", (email,)
        ).fetchone()

    if (
        for_email >= settings.max_failed_logins
        or from_ip >= settings.max_failed_logins_per_ip
    ):
        raise HTTPException(
            429, f"Too many wrong attempts. Try again in {settings.lockout_minutes} minutes."
        )

    known = employee or waiting
    password_ok = verify_password(form.password, known["password_hash"] if known else None)
    if password_ok and not employee:
        raise HTTPException(403, "Your request is waiting for your admin to approve it.")
    if not password_ok or not employee["is_active"]:
        with open_db() as db:
            db.execute(
                "INSERT INTO failed_logins (email, attempted_at, ip, browser) VALUES (?, ?, ?, ?)",
                (email, now().isoformat(), ip, browser),
            )
        # Only the owner of the server sees the log, the visitor is not told which one it was.
        logger.warning("Login failed: %s", "wrong password" if known else "no account has this email")
        raise HTTPException(401, "Wrong email or password.")

    token = new_token()
    with open_db() as db:
        login_time = now().isoformat()
        session_id = db.execute(
            "INSERT INTO sessions (employee_id, token_hash, login_at, last_active_at, ip, browser) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (employee["id"], hash_token(token), login_time, login_time, ip, browser),
        ).lastrowid
        log_activity(db, employee["id"], session_id, "login")
        profile = get_employee(db, employee["id"])

    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=settings.session_hours * 3600,
        httponly=True,
        samesite="lax",
        secure=settings.online,
    )
    return profile


@router.post("/logout", status_code=204)
def logout(db: Database, user: User, response: Response) -> None:
    log_activity(db, user.id, user.session_id, "logout")
    db.execute(
        "UPDATE sessions SET logout_at = ? WHERE id = ?", (now().isoformat(), user.session_id)
    )
    response.delete_cookie(SESSION_COOKIE)


@router.get("/me")
def my_profile(db: Database, user: User) -> dict:
    return get_employee(db, user.id)


@router.post("/tour-seen", status_code=204)
def finish_tour(db: Database, user: User) -> None:
    """The first-visit tour does not start by itself again for this employee."""
    db.execute("UPDATE employees SET tour_seen = 1 WHERE id = ?", (user.id,))


@router.put("/theme", status_code=204)
def save_theme(form: ThemeForm, db: Database, user: User) -> None:
    db.execute("UPDATE employees SET theme = ? WHERE id = ?", (form.theme, user.id))


@router.post("/password", status_code=204)
def change_password(form: PasswordForm, db: Database, user: User) -> None:
    row = db.execute("SELECT password_hash FROM employees WHERE id = ?", (user.id,)).fetchone()
    if not verify_password(form.current_password, row["password_hash"]):
        raise HTTPException(400, "Your current password is wrong.")

    db.execute(
        "UPDATE employees SET password_hash = ? WHERE id = ?",
        (hash_password(form.new_password), user.id),
    )
    # Other devices have to log in again with the new password.
    db.execute(
        "UPDATE sessions SET logout_at = ? "
        "WHERE employee_id = ? AND id != ? AND logout_at IS NULL",
        (now().isoformat(), user.id, user.session_id),
    )
    log_activity(db, user.id, user.session_id, "password_change")
