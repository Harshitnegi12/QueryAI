"""Chinook: a well-known sample database of a digital music store."""
from app.config import settings
from app.datasets.base import Dataset, TopList

RULES = """\
The database is Chinook, a digital music store, in SQLite.
- Revenue and sales are money: SUM(Invoice.Total), or SUM(InvoiceLine.UnitPrice * \
InvoiceLine.Quantity) when split by track, album, artist or genre.
- The country of a sale is Invoice.BillingCountry. The USA is stored as 'USA'.
- Dates are text like '2024-03-15 00:00:00'. Invoices run from 2021-01-01 to 2025-12-22.
- The Employee table holds the store's sample staff."""

IN_YEAR = "(:year IS NULL OR strftime('%Y', Invoice.InvoiceDate) = :year)"
LINE_REVENUE = "ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2)"
LINES = """
FROM InvoiceLine
JOIN Invoice USING (InvoiceId)
JOIN Track   USING (TrackId)
JOIN Album   USING (AlbumId)
JOIN Artist  USING (ArtistId)
JOIN Genre   USING (GenreId)
"""

# Chinook has no coordinates, so the middle of each country is written here.
COUNTRY_CENTRES = {
    "Argentina": (-34.6, -64.0), "Australia": (-25.3, 133.8), "Austria": (47.5, 14.5),
    "Belgium": (50.6, 4.7), "Brazil": (-10.8, -52.9), "Canada": (56.1, -106.3),
    "Chile": (-35.7, -71.5), "Czech Republic": (49.8, 15.5), "Denmark": (56.0, 9.5),
    "Finland": (64.0, 26.0), "France": (46.6, 2.4), "Germany": (51.2, 10.4),
    "Hungary": (47.2, 19.5), "India": (22.0, 79.0), "Ireland": (53.2, -8.0),
    "Italy": (42.8, 12.8), "Netherlands": (52.2, 5.5), "Norway": (61.5, 9.0),
    "Poland": (52.1, 19.4), "Portugal": (39.6, -8.0), "Spain": (40.2, -3.7),
    "Sweden": (62.0, 15.0), "USA": (39.8, -98.6), "United Kingdom": (54.0, -2.4),
}


def _centre(axis: int) -> str:
    cases = " ".join(f"WHEN '{name}' THEN {at[axis]}" for name, at in COUNTRY_CENTRES.items())
    return f"CASE BillingCountry {cases} END"


CHINOOK = Dataset(
    key="chinook",
    path=settings.chinook_path,
    currency="USD",
    rules=RULES,
    first_year=2021,
    last_year=2025,
    totals_sql=f"""
SELECT ROUND(SUM(Total), 2)       AS revenue,
       COUNT(*)                   AS invoices,
       COUNT(DISTINCT CustomerId) AS customers,
       (SELECT SUM(Quantity)
        FROM InvoiceLine
        JOIN Invoice ON Invoice.InvoiceId = InvoiceLine.InvoiceId
        WHERE {IN_YEAR})          AS tracks_sold
FROM Invoice
WHERE {IN_YEAR}
""",
    trend_sql=f"""
SELECT strftime(CASE WHEN :year IS NULL THEN '%Y' ELSE '%Y-%m' END, InvoiceDate) AS period,
       ROUND(SUM(Total), 2) AS revenue
FROM Invoice
WHERE {IN_YEAR}
GROUP BY period
ORDER BY period
""",
    top_lists=(
        TopList(
            "Top artists",
            f"SELECT Artist.Name AS name, {LINE_REVENUE} AS revenue {LINES} WHERE {IN_YEAR} "
            "GROUP BY ArtistId ORDER BY revenue DESC, Artist.Name LIMIT 5",
        ),
        TopList(
            "Revenue by genre",
            f"SELECT Genre.Name AS name, {LINE_REVENUE} AS revenue {LINES} WHERE {IN_YEAR} "
            "GROUP BY GenreId ORDER BY revenue DESC, Genre.Name LIMIT 6",
        ),
    ),
    places_sql=f"""
SELECT BillingCountry AS place, '' AS area, {_centre(0)} AS latitude, {_centre(1)} AS longitude,
       ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS orders,
       COUNT(DISTINCT CustomerId) AS customers
FROM Invoice
WHERE {IN_YEAR}
GROUP BY BillingCountry
ORDER BY revenue DESC, place
""",
    chart_sql={
        "country": """
SELECT BillingCountry AS country, ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS invoices
FROM Invoice GROUP BY country ORDER BY revenue DESC, country""",
        "artist": f"""
SELECT Artist.Name AS artist, {LINE_REVENUE} AS revenue, SUM(InvoiceLine.Quantity) AS tracks_sold
{LINES} GROUP BY ArtistId ORDER BY revenue DESC, artist""",
        "genre": f"""
SELECT Genre.Name AS genre, {LINE_REVENUE} AS revenue, SUM(InvoiceLine.Quantity) AS tracks_sold
{LINES} GROUP BY GenreId ORDER BY revenue DESC, genre""",
        "year": """
SELECT strftime('%Y', InvoiceDate) AS year, ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS invoices
FROM Invoice GROUP BY year ORDER BY year""",
    },
)
