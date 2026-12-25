"""Numbers for the dashboard and the map. Every query is fixed, no AI is used."""
from typing import Annotated

from fastapi import APIRouter, Query

from app.db import chinook
from app.deps import User

router = APIRouter(prefix="/api", tags=["dashboard"])

FIRST_YEAR, LAST_YEAR = 2021, 2025

# :year is NULL when the user picks "All years".
IN_YEAR = "(:year IS NULL OR strftime('%Y', Invoice.InvoiceDate) = :year)"

TOTALS_SQL = f"""
SELECT ROUND(SUM(Total), 2)       AS revenue,
       COUNT(*)                   AS invoices,
       COUNT(DISTINCT CustomerId) AS customers,
       (SELECT SUM(Quantity)
        FROM InvoiceLine
        JOIN Invoice ON Invoice.InvoiceId = InvoiceLine.InvoiceId
        WHERE {IN_YEAR})          AS tracks_sold
FROM Invoice
WHERE {IN_YEAR}
"""

# Months of one year, or years when no year is picked.
TREND_SQL = f"""
SELECT strftime(CASE WHEN :year IS NULL THEN '%Y' ELSE '%Y-%m' END, InvoiceDate) AS period,
       ROUND(SUM(Total), 2) AS revenue
FROM Invoice
WHERE {IN_YEAR}
GROUP BY period
ORDER BY period
"""

TOP_ARTISTS_SQL = f"""
SELECT Artist.Name AS artist,
       ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2) AS revenue
FROM InvoiceLine
JOIN Invoice ON Invoice.InvoiceId = InvoiceLine.InvoiceId
JOIN Track   ON Track.TrackId = InvoiceLine.TrackId
JOIN Album   ON Album.AlbumId = Track.AlbumId
JOIN Artist  ON Artist.ArtistId = Album.ArtistId
WHERE {IN_YEAR}
GROUP BY Artist.ArtistId
ORDER BY revenue DESC, artist
LIMIT 5
"""

TOP_GENRES_SQL = f"""
SELECT Genre.Name AS genre,
       ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2) AS revenue
FROM InvoiceLine
JOIN Invoice ON Invoice.InvoiceId = InvoiceLine.InvoiceId
JOIN Track   ON Track.TrackId = InvoiceLine.TrackId
JOIN Genre   ON Genre.GenreId = Track.GenreId
WHERE {IN_YEAR}
GROUP BY Genre.GenreId
ORDER BY revenue DESC, genre
LIMIT 6
"""

COUNTRIES_SQL = f"""
SELECT BillingCountry AS country,
       ROUND(SUM(Total), 2) AS revenue,
       COUNT(*) AS invoices,
       COUNT(DISTINCT CustomerId) AS customers
FROM Invoice
WHERE {IN_YEAR}
GROUP BY BillingCountry
ORDER BY revenue DESC, country
"""


def _run(sql: str, year: int | None) -> list[dict]:
    return chinook.fetch_all(sql, {"year": str(year) if year else None})


@router.get("/dashboard")
def get_dashboard(
    user: User, year: Annotated[int | None, Query(ge=FIRST_YEAR, le=LAST_YEAR)] = None
) -> dict:
    has_previous = year is not None and year > FIRST_YEAR
    return {
        "year": year,
        "totals": _run(TOTALS_SQL, year)[0],
        "previous_totals": _run(TOTALS_SQL, year - 1)[0] if has_previous else None,
        "trend": _run(TREND_SQL, year),
        "top_artists": _run(TOP_ARTISTS_SQL, year),
        "genres": _run(TOP_GENRES_SQL, year),
        "countries": _run(COUNTRIES_SQL, year),
    }


@router.get("/maps/countries")
def get_countries(user: User) -> list[dict]:
    return _run(COUNTRIES_SQL, None)
