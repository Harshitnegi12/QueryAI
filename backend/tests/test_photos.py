"""Employee photos: who may add and see them, and what is refused."""
import base64
import io

import pytest
from PIL import Image

DETAILS = {"name": "Asha", "department": "Sales"}


def picture(size=(600, 300), kind="PNG") -> str:
    output = io.BytesIO()
    Image.new("RGB", size, "teal").save(output, kind)
    return base64.b64encode(output.getvalue()).decode()


@pytest.fixture
def save(client):
    return lambda **more: client.put("/api/auth/profile", json={**DETAILS, **more})


def test_photo_is_made_small_and_shown_to_the_right_people(client, login, save):
    employee = login("employee").json()
    assert employee["photo_at"] == ""
    assert save(photo=picture()).json()["photo_at"]
    address = f"/api/auth/photo/{employee['id']}"
    shown = client.get(address)
    assert shown.headers["content-type"] == "image/jpeg"
    with Image.open(io.BytesIO(shown.content)) as small:
        assert small.size == (400, 400)

    admin = login("admin").json()
    assert client.get(address).status_code == 200
    rows = {row["id"]: row for row in client.get("/api/admin/employees").json()}
    assert rows[employee["id"]]["photo_at"]
    save(photo=picture())
    login("employee")
    assert client.get(f"/api/auth/photo/{admin['id']}").status_code == 404
    client.cookies.clear()
    assert client.get(address).status_code == 401


def test_photo_stays_until_it_is_removed(client, login, save):
    address = f"/api/auth/photo/{login('employee').json()['id']}"
    save(photo=picture(kind="JPEG"))
    assert save().json()["photo_at"]
    assert save(photo="").json()["photo_at"] == ""
    assert client.get(address).status_code == 404


@pytest.mark.parametrize(
    "photo", ["not base64!", base64.b64encode(b"<svg></svg>").decode(), picture((3000, 10)), picture(kind="GIF")]
)
def test_other_files_are_refused(client, login, save, photo):
    login("employee")
    assert save(photo=photo).status_code == 400
    assert client.get("/api/auth/me").json()["photo_at"] == ""


def test_removing_an_employee_removes_the_photo(client, login, save):
    employee_id = login("employee").json()["id"]
    save(photo=picture())
    login("admin")
    client.delete(f"/api/admin/employees/{employee_id}")
    assert client.get(f"/api/auth/photo/{employee_id}").status_code == 404
