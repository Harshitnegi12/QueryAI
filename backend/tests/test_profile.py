"""What employees fill in themselves, and the joining date."""
from app.db.app_db import create_tables, india_now, open_db

DETAILS = {"name": " Asha Rao ", "department": "Sales", "phone": "12345"}


def test_employee_completes_the_profile(client, login):
    before = login("employee").json()
    # Extra fields are ignored, so nobody can make themselves an admin.
    more = {"role": "admin", "email": "x@example.com", "joining_date": "2020-01-01"}
    saved = client.put("/api/auth/profile", json={**DETAILS, **more}).json()
    assert saved == {**before, "name": "Asha Rao", "department": "Sales", "phone": "12345"}
    assert client.get("/api/auth/me").json() == saved


def test_profile_needs_a_login_and_a_department(client, login):
    assert client.put("/api/auth/profile", json=DETAILS).status_code == 401
    login("employee")
    assert client.put("/api/auth/profile", json={**DETAILS, "department": " "}).status_code == 422


def test_joining_date_is_the_day_of_approval(client, login):
    form = {"name": "Ravi", "email": "ravi@example.com", "password": "ask-password-1"}
    client.post("/api/access-requests", json=form)
    login("admin")
    request_id = client.get("/api/admin/access-requests").json()[0]["id"]
    approved = client.post(f"/api/admin/access-requests/{request_id}/approve").json()
    assert approved["joining_date"] == str(india_now().date())
    # An empty date in the admin's form keeps the date.
    url = f"/api/admin/employees/{approved['id']}"
    assert client.put(url, json={**approved, "joining_date": None}).json()["joining_date"]


def test_old_accounts_get_their_joining_date(client):
    def change(created_at, joining_date):
        with open_db() as db:
            db.execute(
                "UPDATE employees SET created_at = ?, joining_date = ? WHERE role = 'employee'",
                (created_at, joining_date),
            )
        create_tables()
        with open_db() as db:
            query = "SELECT joining_date FROM employees WHERE role = 'employee'"
            return db.execute(query).fetchone()[0]

    after_midnight = "2026-12-25T18:50:00+00:00"  # 00:20 on the 26th in India.
    assert change(after_midnight, None) == "2026-12-26"
    assert change(after_midnight, "2026-12-25") == "2026-12-26"
    assert change(after_midnight, "2026-07-01") == "2026-07-01"
