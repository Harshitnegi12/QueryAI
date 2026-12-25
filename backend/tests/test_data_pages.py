def test_dashboard_totals_match_the_breakdowns(client, login):
    login("employee")
    data = client.get("/api/dashboard").json()
    revenue = data["totals"]["revenue"]
    assert revenue == 2328.6
    assert len(data["top_lists"][0]["rows"]) == 5
    assert len(data["places"]) == 24
    for part in ("trend", "places"):
        assert round(sum(row["revenue"] for row in data[part]), 2) == revenue


def test_dashboard_for_one_year(client, login):
    login("employee")
    data = client.get("/api/dashboard", params={"year": 2025}).json()
    assert data["totals"] == {
        "revenue": 450.58,
        "invoices": 80,
        "customers": 46,
        "tracks_sold": 442,
    }
    assert data["previous_totals"]["revenue"] == 477.53
    assert len(data["trend"]) == 12
    assert client.get("/api/dashboard", params={"year": 1999}).status_code == 422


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
    assert len(track["preview"]["rows"]) == 50
    assert len(track["stats"]) == len(track["columns"])

    assert client.get('/api/explorer/tables/Track" --').status_code == 404
