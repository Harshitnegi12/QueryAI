"""The made-up shop: its numbers must add up, and pages must follow the chosen database."""
import json
import sqlite3
from contextlib import closing

import pytest

from app.ai import pipeline
from app.ai.models import Draft, Review
from app.config import settings
from app.datasets import DATASETS
from app.db.app_db import create_tables, open_db
from app.results import format_rupees

shop = DATASETS["shop"].db
SHOP = {"X-Dataset": "shop"}


@pytest.mark.parametrize(
    "mistakes_sql",
    [
        "SELECT order_id FROM orders o WHERE total <> "
        "(SELECT SUM(unit_price * quantity) FROM order_items i WHERE i.order_id = o.order_id)",
        "SELECT order_id FROM orders JOIN payments USING (order_id) WHERE total <> amount",
        "SELECT order_id FROM orders JOIN deliveries USING (order_id) WHERE status = 'Cancelled' "
        "OR shipped_on < order_date OR delivered_on < shipped_on "
        "OR (status = 'Delivered') <> (delivered_on IS NOT NULL)",
        "SELECT order_id FROM orders JOIN customers USING (customer_id) WHERE order_date < joined_on",
        "SELECT return_id FROM returns JOIN order_items USING (order_item_id) "
        "WHERE refund_amount <> unit_price * quantity",
        "SELECT city_id FROM cities WHERE latitude NOT BETWEEN 6 AND 37 "
        "OR longitude NOT BETWEEN 68 AND 98",
        "PRAGMA foreign_key_check",
    ],
)
def test_shop_data_is_consistent(mistakes_sql):
    assert shop.fetch_all(mistakes_sql) == []


def test_shop_cannot_be_changed():
    with closing(shop.connect()) as connection, pytest.raises(sqlite3.OperationalError):
        connection.execute("DELETE FROM orders")


@pytest.mark.parametrize("year", [None, 2023, 2025])
def test_home_page_numbers_add_up(client, login, year):
    login("employee")
    params = {"year": year} if year else {}
    data = client.get("/api/dashboard", params=params, headers=SHOP).json()
    revenue = data["totals"]["revenue"]
    for part in ("series", "places", "categories", "products"):
        assert sum(row["revenue"] for row in data[part]) == revenue


def test_pages_follow_the_chosen_database(client, login):
    login("employee")
    assert len(client.get("/api/explorer/tables", headers=SHOP).json()) == 10
    assert len(client.get("/api/explorer/tables").json()) == 11
    assert len(client.get("/api/maps/places", headers=SHOP).json()) == 28
    chart = client.get("/api/studio/sales/category", headers=SHOP).json()
    assert chart["formats"] == ["text", "INR", "number"]
    assert client.get("/api/studio/sales/artist", headers=SHOP).status_code == 404
    assert client.get("/api/explorer/tables", headers={"X-Dataset": "other"}).status_code == 422


def test_an_answer_stays_with_its_database(client, login, monkeypatch):
    """A shop answer opens correctly later, even when Chinook is chosen by then."""
    seen = []

    def ask_ai(answer_type, instructions, message):
        seen.append(instructions)
        if answer_type is Review:
            return Review(is_correct=True, problem="")
        sql = "SELECT SUM(total) AS revenue FROM orders WHERE status <> 'Cancelled'"
        return Draft(can_answer=True, reason="", title="Revenue", sql=sql, follow_ups=[])

    monkeypatch.setattr(pipeline, "ask_ai", ask_ai)
    login("employee")
    response = client.post("/api/chat", json={"question": "Total revenue"}, headers=SHOP)
    answer = json.loads(response.text.splitlines()[-1])
    assert "shopping store" in seen[0] and "Chinook" not in seen[0]
    assert answer["formats"] == ["INR"]
    assert client.get(f"/api/history/{answer['id']}").json()["rows"] == answer["rows"]
    assert client.get(f"/api/reports/{answer['id']}").content.startswith(b"%PDF")

    # The same words asked about Chinook must not reuse the shop's answer.
    asked = len(seen)
    client.post("/api/chat", json={"question": "Total revenue"})
    assert len(seen) > asked and "Chinook" in seen[asked]


def test_older_app_database_is_updated(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "app_db_path", tmp_path / "old.sqlite")
    create_tables()
    with open_db() as db:
        db.execute("ALTER TABLE query_history DROP COLUMN dataset")
        db.execute("ALTER TABLE employees DROP COLUMN tour_seen")
    create_tables()
    create_tables()
    with open_db() as db:
        columns = [row["name"] for row in db.execute("PRAGMA table_info(query_history)")]
        employee_columns = [row["name"] for row in db.execute("PRAGMA table_info(employees)")]
    assert columns.count("dataset") == 1
    assert employee_columns.count("tour_seen") == 1


@pytest.mark.parametrize(
    ("value", "text"),
    [(0, "₹0"), (999, "₹999"), (1000, "₹1,000"), (123456, "₹1,23,456"),
     (12345678.5, "₹1,23,45,678.50"), (-2500, "-₹2,500")],
)
def test_rupees_are_grouped_the_indian_way(value, text):
    assert format_rupees(value) == text
