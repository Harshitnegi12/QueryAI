"""Questions whose words can be changed. The SQL comes from a template, without the AI."""
from itertools import product

import pytest

from app import sales
from app.datasets import DATASETS
from app.plans import Plan, find_plan, question_of, sql_text

GROUPS = ("product", "category", "place", "month", "total")
LISTS = {"product": "products", "category": "categories", "place": "places"}


@pytest.mark.parametrize(("key", "group", "measure"), list(product(DATASETS, GROUPS, ("revenue", "orders", "units"))))
def test_every_plan_agrees_with_home(key, group, measure):
    """The template and the Home page count in two different ways, and must agree."""
    data = DATASETS[key]
    place = "Mumbai" if key == "shop" else "USA"
    plan = Plan(group=group, measure=measure, year=2025, limit=10, place=None if group == "place" else place)
    rows = data.db.run_query(sql_text(data, plan))["rows"]
    home = sales.summarise(key, sales.Filters(year=2025, place=plan.place))

    if group == "total":
        assert rows == [[pytest.approx(home["totals"][measure])]]
    elif group == "month":
        expected = [row[measure] for row in home["series"] if row["orders"]]
        assert [row[1] for row in rows] == pytest.approx(expected)
    else:
        expected = sorted((row[measure] for row in home[LISTS[group]]), reverse=True)[:10]
        assert [row[1] for row in rows] == pytest.approx(expected)


@pytest.mark.parametrize(
    ("question", "expected"),
    [
        ("Top 5 products by revenue in 2025", Plan(group="product", year=2025)),
        ("Which cities brought the most revenue in 2024?", Plan(group="place", year=2024)),
        ("Monthly orders in Mumbai in 2025", Plan(group="month", measure="orders", year=2025, place="Mumbai")),
        ("Top 3 products by units sold, only Books", Plan(group="product", measure="units", limit=3, category="Books")),
    ],
)
def test_a_typed_question_can_be_changed(question, expected):
    shop = DATASETS["shop"]
    result = shop.db.run_query(sql_text(shop, expected))
    assert find_plan(shop, question, result) == expected


def test_words_stay_fixed_when_the_numbers_differ():
    shop = DATASETS["shop"]
    other = shop.db.run_query(sql_text(shop, Plan(group="product", year=2024)))
    assert find_plan(shop, "Top 5 products by revenue in 2025", other) is None
    assert find_plan(shop, "Products with a rating below 4", other) is None
    assert find_plan(shop, "Compare products in 2024 and 2025", other) is None


def test_changing_a_word(client, login):
    login("employee")
    headers = {"X-Dataset": "shop"}
    plan = {"group": "product", "measure": "revenue", "year": 2025, "limit": 3, "place": "Mumbai"}
    answer = client.post("/api/chat/plan", json=plan, headers=headers).json()
    assert answer["question"] == "Top 3 products by revenue in 2025, only Mumbai"
    assert len(answer["rows"]) == 3
    assert answer["formats"] == ["text", "INR"]
    assert client.get(f"/api/history/{answer['id']}").json()["rows"] == answer["rows"]
    selected = [choice["text"] for choice in answer["editable"]["changes"]["place"] if choice["selected"]]
    assert selected == ["Mumbai"]
    assert client.post("/api/chat/plan", json={**plan, "year": 1999}, headers=headers).status_code == 422
    assert client.post("/api/chat/plan", json={**plan, "limit": 500}, headers=headers).status_code == 422


def test_a_name_cannot_change_the_query():
    shop = DATASETS["shop"]
    plan = Plan(group="total", place="x' OR '1'='1")
    assert shop.db.run_query(sql_text(shop, plan))["rows"] == [[None]]
    assert question_of(shop, plan).startswith("Total revenue in all years, only x'")
