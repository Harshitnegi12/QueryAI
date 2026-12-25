import pytest


def test_dashboard_totals_match_the_breakdowns(client, login):
    login("employee")
    data = client.get("/api/dashboard").json()
    revenue = data["totals"]["revenue"]
    assert revenue == 2328.6
    assert len(data["places"]) == 24
    for part in ("series", "places", "categories", "products"):
        assert round(sum(row["revenue"] for row in data[part]), 2) == revenue


def test_dashboard_for_one_year(client, login):
    login("employee")
    data = client.get("/api/dashboard", params={"year": 2025}).json()
    assert data["totals"] == {"revenue": 450.58, "orders": 80, "units": 442, "customers": 46}
    assert data["previous_totals"]["revenue"] == 477.53
    assert len(data["series"]) == len(data["previous_series"]) == 12
    assert client.get("/api/dashboard", params={"year": 1999}).status_code == 422
    assert client.get("/api/dashboard", params={"month": 13}).status_code == 422


def test_dashboard_follows_every_filter(client, login):
    login("employee")
    picked = {"year": 2025, "category": "Rock", "place": "USA"}
    data = client.get("/api/dashboard", params=picked).json()
    rock = next(row for row in data["categories"] if row["name"] == "Rock")
    usa = next(row for row in data["places"] if row["name"] == "USA")
    # A list ignores its own filter, so the picked name shows the total of the page.
    assert rock["revenue"] == usa["revenue"] == data["totals"]["revenue"]
    assert len(data["categories"]) > 1 and len(data["places"]) > 1
    assert all(order["place"] == "USA" for order in data["latest_orders"])

    nothing = client.get("/api/dashboard", params={"product": "No such artist"}).json()
    assert nothing["totals"]["orders"] == 0
    assert nothing["latest_orders"] == []


@pytest.mark.parametrize("data", ["chinook", "shop"])
def test_an_order_adds_up(client, login, data):
    login("employee")
    headers = {"X-Dataset": data}
    latest = client.get("/api/dashboard", headers=headers).json()["latest_orders"][0]
    order = client.get(f"/api/orders/{latest['order_id']}", headers=headers).json()
    assert order["total"] == latest["total"]
    items = sum(item["units"] * item["price"] for item in order["items"])
    assert round(items, 2) == order["total"]
    assert client.get("/api/orders/999999", headers=headers).status_code == 404


def test_map_for_each_month_adds_up_to_the_year(client, login):
    login("employee")
    months = client.get("/api/maps/months/2025").json()
    year = client.get("/api/maps/places", params={"year": 2025}).json()
    total = sum(row["revenue"] for month in months for row in month)
    assert round(total, 2) == round(sum(row["revenue"] for row in year), 2) == 450.58
    assert client.get("/api/maps/months/1999").status_code == 422


def test_get_started_progress(client, login):
    login("employee")
    url = "/api/activity/me/progress"
    assert not any(client.get(url).json().values())
    client.post("/api/activity/page", json={"page": "/studio"})
    assert client.get(url).json()["opened_chart"] is True


def test_explorer(client, login):
    login("employee")
    assert len(client.get("/api/explorer/tables").json()) == 11

    track = client.get("/api/explorer/tables/Track").json()
    assert track["row_count"] == 3503
    assert len(track["stats"]) == len(track["columns"])

    assert client.get('/api/explorer/tables/Track" --').status_code == 404


def test_explorer_rows(client, login):
    login("employee")
    url = "/api/explorer/tables/Artist/rows"
    assert len(client.get(url).json()["rows"]) == 50
    found = client.get(url, params={"search": "iron maiden"}).json()
    assert [row[1] for row in found["rows"]] == ["Iron Maiden"]
    assert client.get(url, params={"search": "' OR 1=1 --"}).json()["rows"] == []
    assert client.get('/api/explorer/tables/Artist" --/rows').status_code == 404
