"""What is different when the app runs on the internet."""
import json
import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.config import BACKEND_DIR, Settings, settings
from app.db.app_db import create_tables, now, open_db
from app.main import app
from app.website import SAFE_HEADERS
from tests.conftest import PASSWORD, use_fake_turso


@pytest.fixture
def turso(tmp_path, monkeypatch):
    fake = use_fake_turso(tmp_path / "online.sqlite", monkeypatch)
    create_tables()
    return fake


def add_failed_login(db, email):
    db.execute("INSERT INTO failed_logins (email, attempted_at) VALUES (?, ?)", (email, now().isoformat()))


def test_turso_saves_and_undoes(turso):
    with open_db() as db:
        add_failed_login(db, "saved@example.com")
    with pytest.raises(ZeroDivisionError), open_db() as db:
        add_failed_login(db, "undone@example.com")
        raise ZeroDivisionError

    with open_db() as db:
        rows = db.execute("SELECT id, email FROM failed_logins").fetchall()
    assert [dict(row) for row in rows] == [{"id": 1, "email": "saved@example.com"}]
    assert not turso.open  # Every transaction was ended.


def test_turso_errors_look_like_sqlite(turso):
    sql = "INSERT INTO access_requests (name, email, password_hash, created_at) VALUES ('A', 'a@b.c', '', '')"
    with pytest.raises(sqlite3.IntegrityError), open_db() as db:
        db.execute(sql)
        db.execute(sql)
    with open_db() as db:
        assert db.execute("SELECT COUNT(*) FROM access_requests").fetchone()[0] == 0


def test_first_admin_comes_from_the_settings(monkeypatch):
    monkeypatch.setattr(settings, "admin_email", "first@example.com")
    monkeypatch.setattr(settings, "admin_password", PASSWORD)
    for _ in range(2):  # A restart does not make a second one.
        with TestClient(app) as client:
            form = {"email": "first@example.com", "password": PASSWORD}
            assert client.post("/api/auth/login", json=form).json()["role"] == "admin"
            assert len(client.get("/api/admin/employees").json()) == 1


def test_a_new_password_at_the_host_resets_the_owner(monkeypatch):
    def start(password):
        """What a new start of the server with this ADMIN_PASSWORD does."""
        monkeypatch.setattr(settings, "admin_password", password)
        return TestClient(app)

    def log_in(client, password, email="first@example.com"):
        return client.post("/api/auth/login", json={"email": email, "password": password})

    monkeypatch.setattr(settings, "admin_email", "First@example.com")
    with start("first-password") as client:
        assert log_in(client, "first-password").status_code == 200
        other = {"employee_code": "E2", "name": "Asha", "email": "asha@example.com", "password": PASSWORD}
        assert client.post("/api/admin/employees", json=other).status_code == 201
        old_session = client.cookies

    with start("second-password") as client:
        client.cookies = old_session
        for _ in range(settings.max_failed_logins):
            log_in(client, "wrong-password")
        assert client.get("/api/auth/me").status_code == 401

    with start("third-password") as client:  # Also ends the lock after wrong attempts.
        assert log_in(client, "third-password").json()["role"] == "admin"
        assert len(client.get("/api/admin/employees").json()) == 2
        assert log_in(client, PASSWORD, "asha@example.com").status_code == 200

    with start("first-password") as client:  # An older version of the site starts again.
        assert log_in(client, "first-password").status_code == 401
        assert log_in(client, "third-password").status_code == 200


def test_a_password_changed_in_the_app_survives_a_restart(monkeypatch):
    monkeypatch.setattr(settings, "admin_email", "first@example.com")
    monkeypatch.setattr(settings, "admin_password", PASSWORD)
    form = {"email": "first@example.com", "password": PASSWORD}
    with TestClient(app) as client:
        client.post("/api/auth/login", json=form)
        change = {"current_password": PASSWORD, "new_password": "changed-in-app"}
        assert client.post("/api/auth/password", json=change).status_code == 204
    with TestClient(app) as client:
        form["password"] = "changed-in-app"
        assert client.post("/api/auth/login", json=form).status_code == 200


def test_a_short_admin_password_stays_out_of_the_log(monkeypatch, caplog):
    monkeypatch.setattr(settings, "admin_email", "first@example.com")
    monkeypatch.setattr(settings, "admin_password", "short")
    with TestClient(app) as client:
        health = client.get("/api/health").json()
    assert health["owner_settings"] == "not valid: ADMIN_PASSWORD"
    assert not health["has_admin"]
    assert "Nothing done" in caplog.text
    assert "'short'" not in caplog.text


def test_website_files_and_headers(client, tmp_path, monkeypatch):
    folder = tmp_path / "dist"
    (folder / "assets").mkdir(parents=True)
    (folder / "index.html").write_text("the app")
    (folder / "assets" / "app.js").write_text("code")
    (tmp_path / "secret.txt").write_text("private")
    monkeypatch.setattr(settings, "website_path", folder)

    page = client.get("/dashboard")
    assert page.text == "the app"
    assert "frame-ancestors 'none'" in page.headers["content-security-policy"]
    assert "immutable" in client.get("/assets/app.js").headers["cache-control"]
    assert client.get("/assets/old.js").status_code == 404
    assert client.get("/api/nothing").status_code == 404
    assert "private" not in client.get("/..%2fsecret.txt").text


def test_many_wrong_logins_from_one_address(client, login, monkeypatch):
    monkeypatch.setattr(settings, "max_failed_logins_per_ip", 3)
    for number in range(3):
        form = {"email": f"nobody{number}@example.com", "password": "wrong-password"}
        assert client.post("/api/auth/login", json=form).status_code == 401
    assert login("employee").status_code == 429


@pytest.mark.parametrize("limit", ["questions_per_day", "questions_per_day_everyone"])
def test_daily_question_limit(client, login, monkeypatch, limit):
    employee_id = login("employee").json()["id"]
    monkeypatch.setattr(settings, "online", True)
    monkeypatch.setattr(settings, limit, 1)
    with open_db() as db:
        db.execute(
            "INSERT INTO query_history (employee_id, question, status, created_at) VALUES (?, 'Q', 'failed', ?)",
            (employee_id, now().isoformat()),
        )
    assert client.post("/api/chat", json={"question": "Top artists"}).status_code == 429


def test_vercel_turns_on_the_online_settings(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("TURSO_DATABASE_URL", "")
    with pytest.raises(ValueError, match="TURSO_URL"):
        Settings(_env_file=None)
    monkeypatch.setenv("TURSO_DATABASE_URL", "libsql://test.turso.io")
    assert Settings(_env_file=None).online


def test_a_laptop_never_uses_the_online_database(tmp_path, monkeypatch):
    for name in ("VERCEL", "ONLINE", "TURSO_URL", "TURSO_DATABASE_URL"):
        monkeypatch.delenv(name, raising=False)
    file = tmp_path / ".env"
    file.write_text("TURSO_URL=libsql://live.turso.io\nADMIN_EMAIL=a@example.com\nADMIN_PASSWORD=secret-one\n")
    laptop = Settings(_env_file=file)
    assert not (laptop.online or laptop.turso_url or laptop.admin_password)


def test_pasted_quotes_are_not_part_of_a_value(monkeypatch):
    monkeypatch.setenv("TURSO_URL", ' "libsql://test.turso.io" ')
    monkeypatch.setenv("ADMIN_PASSWORD", '"my-password"')
    online = Settings(_env_file=None)
    assert (online.turso_url, online.admin_password) == ("libsql://test.turso.io", "my-password")


def test_the_owner_gets_in_after_signing_up_as_an_employee(client, login, monkeypatch):
    monkeypatch.setattr(settings, "admin_email", "Employee@Example.com")
    monkeypatch.setattr(settings, "admin_password", "owner-password")
    with TestClient(app) as again:
        form = {"email": "employee@example.com", "password": "owner-password"}
        assert again.post("/api/auth/login", json=form).json()["role"] == "admin"
    assert login("admin").status_code == 200


@pytest.mark.parametrize(
    ("is_vercel", "header"), [(True, "x-vercel-forwarded-for"), (False, "cf-connecting-ip")]
)
def test_visitor_address_comes_from_the_host(client, monkeypatch, is_vercel, header):
    monkeypatch.setattr(settings, "online", True)
    monkeypatch.setattr(settings, "vercel", is_vercel)
    headers = {"x-vercel-forwarded-for": "1.1.1.1", "cf-connecting-ip": "2.2.2.2"}
    form = {"email": "nobody@example.com", "password": "wrong-password"}
    client.post("/api/auth/login", json=form, headers=headers)
    with open_db() as db:
        assert db.execute("SELECT ip FROM failed_logins").fetchone()[0] == headers[header]


def test_vercel_sends_the_same_safe_headers():
    config = json.loads((BACKEND_DIR.parent / "vercel.json").read_text(encoding="utf-8"))
    sent = {item["key"]: item["value"] for item in config["services"]["frontend"]["headers"][0]["headers"]}
    assert sent.items() >= SAFE_HEADERS.items()
