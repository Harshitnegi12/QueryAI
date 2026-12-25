import pytest

from app.results import describe


def result(columns, *rows, truncated=False):
    return {"columns": columns, "rows": [list(row) for row in rows], "truncated": truncated}


@pytest.mark.parametrize(
    ("data", "summary", "chart_type"),
    [
        (result(["name"]), "No rows match this question.", None),
        (result(["never_sold"], [1519]), "Never sold: 1,519.", "number"),
        (result(["Name"], ["A"], ["B"]), "Found 2 rows.", None),
        (result(["artist", "revenue"], ["A", 9.5], ["B", 2.0]), "A has the highest revenue: $9.50.", "bar"),
        (result(["artist", "tracks"], ["A", 1], ["B", 5]), "A has the lowest tracks: 1.", "bar"),
        (result(["artist", "tracks"], ["A", 3], ["B", 5], ["C", 1]), "Found 3 rows.", "bar"),
        (result(["artist", "tracks"], ["A", 5], ["B", 5]), "Found 2 rows.", "bar"),
        (result(["month", "sales"], ["10", 3.5], ["11", 4.5]), "Nov has the highest sales: $4.50.", "line"),
        (result(["year", "invoices"], [2024, 83], [2025, 80]), "2024 has the highest invoices: 83.", "line"),
        (result(["artist", "tracks"], ["A", 5], ["B", 2], truncated=True), "Found 2+ rows.", "bar"),
    ],
)
def test_summary_and_chart(data, summary, chart_type):
    answer = describe(data, "USD")
    assert answer["summary"] == summary
    assert (answer["chart"] or {}).get("type") == chart_type


def test_ids_are_not_measured_and_names_are_joined():
    data = result(
        ["CustomerId", "FirstName", "LastName", "Country", "total"],
        [6, "Ana", "Li", "India", 49.62],
        [7, "Bo", None, "USA", 40.0],
   )
    answer = describe(data, "USD")
    assert answer["formats"] == ["text", "text", "text", "text", "USD"]
    assert [row["name"] for row in answer["chart"]["rows"]] == ["Ana Li, India", "Bo Unknown, USA"]
