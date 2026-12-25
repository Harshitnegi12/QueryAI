from datetime import timedelta

import pytest

from app.config import settings
from app.db.app_db import now, open_db
from tests.conftest import PASSWORD


def test_login_profile_and_logout(client, login):
    response = login("employee")
    assert response.status_code == 200
    assert "password_hash" not in response.json()
    assert "httponly" in response.headers["set-cookie"].lower()

    old_cookies = dict(client.cookies)
    assert client.get("/api/auth/me").json()["email"] == "employee@example.com"
    assert client.post("/api/auth/logout").status_code == 204

    client.cookies.update(old_cookies)
    assert client.get("/api/auth/me").status_code == 401


def test_tour_is_shown_once(client, login):
    assert login("employee").json()["tour_seen"] is False
    client.post("/api/auth/tour-seen")
    assert client.get("/api/auth/me").json()["tour_seen"] is True
    assert login("admin").json()["tour_seen"] is False


def test_wrong_password_is_recorded_then_locked(client, login):
    for _ in range(settings.max_failed_logins):
        assert login("employee", "wrong").status_code == 401
    assert login("employee").status_code == 429

    login("admin")
    attempts = client.get("/api/admin/activity/failed-logins").json()
    assert len(attempts) == settings.max_failed_logins


@pytest.mark.parametrize(
    "path",
    [
        "/api/auth/me",
        "/api/dashboard",
        "/api/explorer/tables",
        "/api/maps/places",
        "/api/maps/months/2025",
        "/api/orders/1",
        "/api/activity/me",
        "/api/admin/employees",
        "/api/admin/activity",
    ],
)
def test_pages_need_login(client, path):
    assert client.get(path).status_code == 401


def test_old_session_expires(client, login):
    login("employee")
    with open_db() as db:
        old = (now() - timedelta(hours=settings.session_hours + 1)).isoformat()
        db.execute("UPDATE sessions SET login_at = ?", (old,))
    assert client.get("/api/auth/me").status_code == 401


def test_change_password(client, login):
    login("employee")
    form = {"current_password": "wrong", "new_password": "another-password-2"}
    assert client.post("/api/auth/password", json=form).status_code == 400
    form["current_password"] = PASSWORD
    assert client.post("/api/auth/password", json=form).status_code == 204
    assert login("employee").status_code == 401
    assert login("employee", "another-password-2").status_code == 200


def test_theme_belongs_to_the_account(client, login):
    assert login("employee").json()["theme"] == ""
    assert client.put("/api/auth/theme", json={"theme": "desk"}).status_code == 204
    assert client.put("/api/auth/theme", json={"theme": "<b>"}).status_code == 422
    assert login("admin").json()["theme"] == ""
    assert login("employee").json()["theme"] == "desk"
