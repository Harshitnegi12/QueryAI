import pytest

from app.datasets import DATASETS
from app.db.business import UnsafeQuery

chinook = DATASETS["chinook"].db


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT Name FROM Artist LIMIT 5",
        "WITH big AS (SELECT * FROM Invoice WHERE Total > 5) SELECT COUNT(*) FROM big",
        "SELECT a.Name FROM (SELECT * FROM Artist) a",
        "SELECT Name FROM Genre UNION SELECT Name FROM MediaType",
        "SELECT strftime('%Y', InvoiceDate) AS year, SUM(Total) FROM Invoice GROUP BY year",
    ],
)
def test_normal_queries_are_allowed(sql):
    chinook.check_query(sql)


@pytest.mark.parametrize(
    "sql",
    [
        "INSERT INTO Artist (Name) VALUES ('x')",
        "UPDATE Artist SET Name = 'x'",
        "DELETE FROM Artist",
        "DROP TABLE Artist",
        "SELECT 1; DROP TABLE Artist",
        "SELECT 1; SELECT 2",
        "ATTACH DATABASE 'app.sqlite' AS other",
        "PRAGMA table_info(Artist)",
        "SELECT * FROM pragma_table_info('Artist')",
        "SELECT * FROM sqlite_master",
        "SELECT load_extension('x')",
        "SELECT Name FROM employees",
        "SELECT Missing FROM Artist",
        'SELECT "Missing" FROM Artist',
        "",
    ],
)
def test_everything_else_is_blocked(sql):
    with pytest.raises(UnsafeQuery):
        chinook.check_query(sql)
