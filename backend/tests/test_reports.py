import io

import pytest
from openpyxl import load_workbook

from app.db.app_db import now, open_db
from app.reports import make_pdf

SQL = "SELECT Name AS artist, ArtistId * 1.5 AS revenue FROM Artist LIMIT 3"


@pytest.fixture
def answer_id(client, login):
    """One saved answer of the logged-in employee."""
    employee = login("employee").json()
    with open_db() as db:
        return db.execute(
            "INSERT INTO query_history (employee_id, question, title, sql, status, created_at) "
            "VALUES (?, 'Some artists', 'Some artists', ?, 'success', ?)",
            (employee["id"], SQL, now().isoformat()),
        ).lastrowid


def test_pdf_excel_and_csv(client, answer_id):
    pdf = client.get(f"/api/reports/{answer_id}")
    assert pdf.content.startswith(b"%PDF")
    assert 'filename="some-artists.pdf"' in pdf.headers["content-disposition"]

    excel = client.get(f"/api/reports/{answer_id}", params={"format": "xlsx"})
    book = load_workbook(io.BytesIO(excel.content))
    assert [cell.value for cell in book["Result"][2]] == ["AC/DC", 1.5]
    assert book["About"]["B3"].value == SQL

    csv = client.get(f"/api/reports/{answer_id}", params={"format": "csv"})
    assert csv.content.decode("utf-8-sig").splitlines()[:2] == ["artist,revenue", "AC/DC,1.5"]
    assert client.get("/api/activity/me/progress").json()["exported_report"] is True


def test_reports_are_private(client, login, answer_id):
    client.post("/api/auth/logout")
    assert client.get(f"/api/reports/{answer_id}").status_code == 401


def test_pdf_without_rows_or_chart():
    answer = {
        "question": "Štěpán ő?", "title": "", "summary": "No rows match this question.", "sql": "SELECT 1",
        "columns": ["a"], "rows": [], "formats": ["text"], "chart": None, "truncated": False,
    }
    assert make_pdf(answer, "Ana", show_sql=True, show_chart=True, show_table=True).startswith(b"%PDF")


@pytest.mark.parametrize("group", ["country", "artist", "genre", "year"])
def test_studio_sales(client, login, group):
    login("employee")
    data = client.get(f"/api/studio/sales/{group}").json()
    assert data["columns"][0] == group
    assert data["formats"][:2] == ["text", "money"]
