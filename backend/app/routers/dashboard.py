"""Numbers for the dashboard and the map. Every query is fixed, no AI is used."""
from fastapi import APIRouter

from app.db import chinook
from app.deps import User

router = APIRouter(prefix="/api", tags=["dashboard"])

TOTALS_SQL = """
SELECT (SELECT ROUND(SUM(Total), 2) FROM Invoice)  AS revenue,
       (SELECT COUNT(*) FROM Invoice)              AS invoices,
       (SELECT COUNT(*) FROM Customer)             AS customers,
       (SELECT SUM(Quantity) FROM InvoiceLine)     AS tracks_sold
"""

MONTHLY_REVENUE_SQL = """
SELECT strftime('%Y-%m', InvoiceDate) AS month, ROUND(SUM(Total), 2) AS revenue
FROM Invoice
GROUP BY month
ORDER BY month
"""

TOP_ARTISTS_SQL = """
SELECT Artist.Name AS artist,
       ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2) AS revenue
FROM InvoiceLine
JOIN Track  ON Track.TrackId = InvoiceLine.TrackId
JOIN Album  ON Album.AlbumId = Track.AlbumId
JOIN Artist ON Artist.ArtistId = Album.ArtistId
GROUP BY Artist.ArtistId
ORDER BY revenue DESC, artist
LIMIT 10
"""

GENRES_SQL = """
SELECT Genre.Name AS genre,
       ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2) AS revenue
FROM InvoiceLine
JOIN Track ON Track.TrackId = InvoiceLine.TrackId
JOIN Genre ON Genre.GenreId = Track.GenreId
GROUP BY Genre.GenreId
ORDER BY revenue DESC, genre
"""

COUNTRIES_SQL = """
SELECT BillingCountry AS country,
       ROUND(SUM(Total), 2) AS revenue,
       COUNT(*) AS invoices,
       COUNT(DISTINCT CustomerId) AS customers
FROM Invoice
GROUP BY BillingCountry
ORDER BY revenue DESC, country
"""


@router.get("/dashboard")
def get_dashboard(user: User) -> dict:
    return {
        "totals": chinook.fetch_all(TOTALS_SQL)[0],
        "monthly_revenue": chinook.fetch_all(MONTHLY_REVENUE_SQL),
        "top_artists": chinook.fetch_all(TOP_ARTISTS_SQL),
        "genres": chinook.fetch_all(GENRES_SQL),
        "countries": chinook.fetch_all(COUNTRIES_SQL),
    }


@router.get("/maps/countries")
def get_countries(user: User) -> list[dict]:
    return chinook.fetch_all(COUNTRIES_SQL)
