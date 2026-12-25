"""The QR code of the ID card and the public page behind it."""
import pytest

from tests.test_photos import picture

DETAILS = {"name": "Asha Rao", "department": "Sales", "phone": "12345", "photo": picture()}


@pytest.fixture
def card(client, login):
    """A finished card: its code and the employee."""
    login("employee")
    employee = client.put("/api/auth/profile", json=DETAILS).json()
    code = client.post("/api/auth/card-code").json()["code"]
    return code, employee


def check(client, code):
    client.cookies.clear()  # Whoever scans the card has no account.
    return client.get(f"/api/verify/{code}").json()


def test_scan_shows_a_current_employee_without_private_details(client, card):
    code, employee = card
    assert len(code) >= 20
    assert check(client, code) == {
        "status": "current",
        "name": "Asha Rao",
        "department": "Sales",
        "employee_code": employee["employee_code"],
        "joining_date": employee["joining_date"],
    }


def test_code_stays_the_same_and_needs_a_login_and_all_details(client, login, card):
    assert client.post("/api/auth/card-code").json()["code"] == card[0]
    login("admin")
    assert client.post("/api/auth/card-code").status_code == 400
    client.cookies.clear()
    assert client.post("/api/auth/card-code").status_code == 401


def test_switched_off_and_removed_people_are_not_current(client, login, card):
    code, employee = card
    url = f"/api/admin/employees/{employee['id']}"
    login("admin")
    client.put(url, json={**employee, "is_active": False})
    assert check(client, code) == {"status": "former"}
    login("admin")
    client.put(url, json={**employee, "is_active": True})
    assert check(client, code)["status"] == "current"
    login("admin")
    client.delete(url)
    assert check(client, code) == {"status": "former"}


def test_unknown_codes(client, card):
    assert check(client, "x" * 22) == {"status": "unknown"}
    assert check(client, card[1]["employee_code"] + "-----") == {"status": "unknown"}
