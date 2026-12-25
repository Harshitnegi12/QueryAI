import sqlite3
from contextlib import closing

import pytest

from app.config import settings
from app.datasets import DATASETS
from app.db.business import QueryTimeout

chinook = DATASETS["chinook"].db


def test_chinook_has_all_tables_and_expected_years():
    assert len(chinook.list_tables()) == 11
    years = chinook.fetch_all(
        "SELECT MIN(strftime('%Y', InvoiceDate)) AS first, "
        "MAX(strftime('%Y', InvoiceDate)) AS last FROM Invoice"
    )[0]
    assert years == {"first": "2021", "last": "2025"}


@pytest.mark.parametrize(
    "sql",
    [
        "DELETE FROM Artist",
        "UPDATE Artist SET Name = 'x'",
        "DROP TABLE Artist",
        "INSERT INTO Artist (Name) VALUES ('x')",
    ],
)
def test_chinook_cannot_be_changed(sql):
    with closing(chinook.connect()) as connection, pytest.raises(sqlite3.OperationalError):
        connection.execute(sql)


def test_row_limit_is_applied():
    result = chinook.run_query("SELECT * FROM Track", row_limit=5)
    assert len(result["rows"]) == 5
    assert result["truncated"]


def test_slow_query_is_stopped(monkeypatch):
    monkeypatch.setattr(settings, "query_timeout_seconds", 0.1)
    with pytest.raises(QueryTimeout):
        chinook.run_query("SELECT COUNT(*) FROM Track a, Track b, Track c")


def test_foreign_keys_are_found():
    keys = chinook.describe_table("Track")["foreign_keys"]
    assert {key["references_table"] for key in keys} == {"Album", "Genre", "MediaType"}
