from datetime import timedelta

import pytest

from app.config import settings
from app.db.app_db import india_now, now, open_db

NEW_EMPLOYEE = {
    "name": "New Person",
    "email": "new@example.com",
    "employee_code": "NEW1",
    "password": "test-password-1",
}


@pytest.mark.parametrize(
    "path",
    [
        "/api/admin/employees",
        "/api/admin/activity",
        "/api/admin/activity/sessions",
        "/api/admin/activity/failed-logins",
        "/api/admin/activity/export",
    ],
)
def test_employee_cannot_open_admin_pages(client, login, path):
    login("employee")
    assert client.get(path).status_code == 403


def test_employee_cannot_create_accounts(client, login):
    login("employee")
    assert client.post("/api/admin/employees", json=NEW_EMPLOYEE).status_code == 403


def test_admin_adds_edits_and_deactivates(client, login):
    login("admin")
    created = client.post("/api/admin/employees", json=NEW_EMPLOYEE)
    assert created.status_code == 201
    assert client.post("/api/admin/employees", json=NEW_EMPLOYEE).status_code == 409

    url = f"/api/admin/employees/{created.json()['id']}"
    changes = {**NEW_EMPLOYEE, "department": "Sales", "is_active": False}
    updated = client.put(url, json=changes).json()
    assert updated["department"] == "Sales"
    assert updated["is_active"] is False

    everyone = {row["email"]: row for row in client.get("/api/admin/employees").json()}
    assert len(everyone) == 3
    assert everyone[NEW_EMPLOYEE["email"]]["is_active"] is False

    credentials = {"email": NEW_EMPLOYEE["email"], "password": NEW_EMPLOYEE["password"]}
    refused = client.post("/api/auth/login", json=credentials)
    assert refused.status_code == 403
    assert "switched off" in refused.json()["detail"]


def test_admin_cannot_lock_themselves_out(client, login):
    admin = login("admin").json()
    response = client.put(f"/api/admin/employees/{admin['id']}", json={**admin, "role": "employee"})
    assert response.status_code == 400


def test_activity_filters_and_own_record(client, login):
    employee_id = login("employee").json()["id"]
    client.post("/api/activity/page", json={"page": "/dashboard"})
    mine = client.get("/api/activity/me").json()
    assert [row["type"] for row in mine] == ["page_view", "login"]

    login("admin")
    today = india_now().date()
    query = {"employee_id": employee_id, "type": "page_view", "date_to": str(today)}
    rows = client.get("/api/admin/activity", params=query).json()
    assert [row["detail"] for row in rows] == ["/dashboard"]

    tomorrow = {"date_from": str(today + timedelta(days=1))}
    assert client.get("/api/admin/activity", params=tomorrow).json() == []

    hours = client.get("/api/admin/activity/hours", params=query).json()
    assert len(hours) == 24
    assert sum(hours) == 1


def test_export_blocks_spreadsheet_formulas(client, login):
    admin_id = login("admin").json()["id"]
    with open_db() as db:
        db.execute("UPDATE employees SET name = '=1+1' WHERE id = ?", (admin_id,))
    assert "'=1+1" in client.get("/api/admin/activity/export").text


@pytest.mark.parametrize(("minutes_away", "expected"), [(10, 600), (20, 0)])
def test_only_active_time_is_counted(client, login, minutes_away, expected):
    login("employee")
    with open_db() as db:
        earlier = (now() - timedelta(minutes=minutes_away)).isoformat()
        db.execute("UPDATE sessions SET last_active_at = ?", (earlier,))
    client.post("/api/activity/heartbeat")
    seconds = client.get("/api/activity/me/sessions").json()[0]["active_seconds"]
    assert expected <= seconds <= expected + 5


def test_new_password_lets_a_locked_employee_in(client, login):
    employee_id = login("employee").json()["id"]
    for _ in range(settings.max_failed_logins):
        login("employee", "wrong-password")
    assert login("employee").status_code == 429

    login("admin")
    url = f"/api/admin/employees/{employee_id}/password"
    assert client.post(url, json={"password": " fresh-password "}).status_code == 204
    # Spaces around a password do not matter, a phone adds them easily.
    assert login("employee", "fresh-password").status_code == 200
    assert login("employee", "fresh-password ").status_code == 200
    assert login("employee").status_code == 401


def test_only_an_admin_can_remove(client, login):
    admin_id = login("admin").json()["id"]
    url = f"/api/admin/employees/{admin_id}"
    assert client.delete(url).status_code == 400  # Not even an admin removes themselves.
    login("employee")
    assert client.delete(url).status_code == 403
    client.cookies.clear()
    assert client.delete(url).status_code == 401
    assert login("admin").status_code == 200


def test_removed_employee_is_out_but_stays_in_the_log(client, login):
    employee = login("employee").json()
    old_login = dict(client.cookies)
    url = f"/api/admin/employees/{employee['id']}"
    login("admin")
    assert client.delete(url).status_code == 204

    assert employee["id"] not in [row["id"] for row in client.get("/api/admin/employees").json()]
    assert client.delete(url).status_code == 404
    assert client.put(url, json=employee).status_code == 404
    assert client.post(f"{url}/password", json={"password": "new-password-1"}).status_code == 404
    log = client.get("/api/admin/activity", params={"employee_id": employee["id"]}).json()
    assert log[0]["employee_name"] == employee["name"]

    # The same email and ID can join again, as a new account.
    again = {**employee, "password": "second-time-1"}
    assert client.post("/api/admin/employees", json=again).status_code == 201

    client.cookies.clear()
    client.cookies.update(old_login)
    assert client.get("/api/auth/me").status_code == 401
    client.cookies.clear()
    assert login("employee").status_code == 401
    assert login("employee", "second-time-1").json()["id"] != employee["id"]
