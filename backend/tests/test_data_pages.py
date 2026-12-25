def test_dashboard_totals_match_the_breakdowns(client, login):
    login("employee")
    data = client.get("/api/dashboard").json()
    revenue = data["totals"]["revenue"]
    assert revenue == 2328.6
    assert len(data["top_artists"]) == 10
    assert len(data["countries"]) == 24
    for part in ("monthly_revenue", "countries", "genres"):
        assert round(sum(row["revenue"] for row in data[part]), 2) == revenue


def test_explorer(client, login):
    login("employee")
    assert len(client.get("/api/explorer/tables").json()) == 11

    track = client.get("/api/explorer/tables/Track").json()
    assert track["row_count"] == 3503
    assert len(track["preview"]["rows"]) == 50
    assert len(track["stats"]) == len(track["columns"])

    assert client.get('/api/explorer/tables/Track" --').status_code == 404
