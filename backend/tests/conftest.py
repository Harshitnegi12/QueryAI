import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.db.app_db import open_db
from app.employees import NewEmployee, create_employee
from app.main import app

PASSWORD = "test-password-1"


@pytest.fixture
def client(tmp_path, monkeypatch):
    """A client with its own empty app database, so real data is never touched."""
    monkeypatch.setattr(settings, "app_db_path", tmp_path / "app.sqlite")
    # Most tests use Chinook, because its numbers are well known. test_shop.py uses the shop.
    with TestClient(app, headers={"X-Dataset": "chinook"}) as test_client:
        with open_db() as db:
            for role in ("admin", "employee"):
                create_employee(
                    db,
                    NewEmployee(
                        name=f"Test {role}",
                        email=f"{role}@example.com",
                        employee_code=role.upper(),
                        password=PASSWORD,
                        role=role,
                    ),
                )
        yield test_client


@pytest.fixture
def login(client):
    def _login(role: str, password: str = PASSWORD):
        return client.post(
            "/api/auth/login", json={"email": f"{role}@example.com", "password": password}
        )

    return _login
