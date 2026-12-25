"""Access requests: ask, approve, reject, and what must never happen."""
import pytest

from app.config import settings

FORM = {"name": "Asha", "email": "asha@example.com", "password": "ask-password-1"}


@pytest.fixture
def ask(client):
    return lambda **changes: client.post("/api/access-requests", json={**FORM, **changes})


def log_in(client, email=FORM["email"], password=FORM["password"]):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def waiting(client):
    return client.get("/api/admin/access-requests").json()


def test_login_works_only_after_approval(client, login, ask):
    assert ask().status_code == 202
    assert log_in(client).status_code == 403
    assert log_in(client, password="wrong-password").status_code == 401

    login("admin")
    [request] = waiting(client)
    assert "password_hash" not in request
    employee = client.post(f"/api/admin/access-requests/{request['id']}/approve").json()
    assert employee["role"] == "employee"
    assert waiting(client) == []
    assert log_in(client).json()["name"] == "Asha"


def test_asking_for_admin_is_ignored(client, login, ask):
    ask(role="admin", is_active=True)
    login("admin")
    request = waiting(client)[0]
    client.post(f"/api/admin/access-requests/{request['id']}/approve")
    log_in(client)
    assert client.get("/api/admin/employees").status_code == 403


def test_reject(client, login, ask):
    ask()
    login("admin")
    url = f"/api/admin/access-requests/{waiting(client)[0]['id']}"
    assert client.post(f"{url}/reject").status_code == 204
    assert client.post(f"{url}/approve").status_code == 404
    assert log_in(client).status_code == 401


def test_only_an_admin_decides(client, login, ask):
    ask()
    assert client.get("/api/admin/access-requests").status_code == 401
    login("employee")
    assert client.get("/api/admin/access-requests").status_code == 403
    assert client.post("/api/admin/access-requests/1/approve").status_code == 403


def test_second_request_cannot_change_the_password(client, ask):
    ask()
    again = ask(email="ASHA@example.com", password="other-password")
    assert again.status_code == 409
    assert "already waiting" in again.json()["detail"]
    assert log_in(client, password="other-password").status_code == 401
    assert log_in(client).status_code == 403


def test_existing_account_is_not_touched(client, login, ask):
    taken = ask(email="Employee@example.com")
    assert taken.status_code == 409
    assert "already has an account" in taken.json()["detail"]
    ask()
    login("admin")
    assert [row["email"] for row in waiting(client)] == [FORM["email"]]
    assert login("employee").status_code == 200


def test_too_many_requests(ask, monkeypatch):
    for number in range(settings.max_requests_per_ip):
        assert ask(email=f"p{number}@example.com").status_code == 202
    assert ask(email="more@example.com").status_code == 429
    monkeypatch.setattr(settings, "max_requests_per_ip", 100)
    monkeypatch.setattr(settings, "max_waiting_requests", 3)
    assert ask(email="more@example.com").status_code == 429


def test_two_requests_from_one_network(client, login, ask):
    """Friends on the same Wi-Fi. The second one asks after the first was approved."""
    ask()
    login("admin")
    first = waiting(client)[0]["id"]
    client.post(f"/api/admin/access-requests/{first}/approve")
    assert ask(name="Ravi", email="ravi@example.com").status_code == 202
    assert [row["name"] for row in waiting(client)] == ["Ravi"]
    # An old page that still shows the first request cannot approve Ravi by mistake.
    assert client.post(f"/api/admin/access-requests/{first}/approve").status_code == 404
