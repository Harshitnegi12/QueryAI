"""Ready-made sales data for the chart page."""
from typing import Literal

from fastapi import APIRouter

from app.db import chinook
from app.deps import User
from app.results import describe

router = APIRouter(prefix="/api/studio", tags=["studio"])

LINE_REVENUE = "ROUND(SUM(InvoiceLine.UnitPrice * InvoiceLine.Quantity), 2)"

SALES = {
    "country": """
        SELECT BillingCountry AS country, ROUND(SUM(Total), 2) AS revenue, COUNT(*) AS invoices
        FROM Invoice GROUP BY country ORDER BY revenue DESC, country""",
    "artist": f"""
        SELECT Artist.Name AS artist, {LINE_REVENUE} AS revenue,
               SUM(InvoiceLine.Quantity) AS tracks_sold
        FROM InvoiceLine JOIN Track USING (TrackId) JOIN Album USING (AlbumId)
        JOIN Artist USING (ArtistId)
        GROUP BY Artist.ArtistId ORDER BY revenue DESC, artist""",
    "genre": f"""
        SELECT Genre.Name AS genre, {LINE_REVENUE} AS revenue,
               SUM(InvoiceLine.Quantity) AS tracks_sold
        FROM InvoiceLine JOIN Track USING (TrackId) JOIN Genre USING (GenreId)
        GROUP BY Genre.GenreId ORDER BY revenue DESC, genre""",
    "year": """
        SELECT strftime('%Y', InvoiceDate) AS year, ROUND(SUM(Total), 2) AS revenue,
               COUNT(*) AS invoices
        FROM Invoice GROUP BY year ORDER BY year""",
}


@router.get("/sales/{group}")
def get_sales(group: Literal["country", "artist", "genre", "year"], user: User) -> dict:
    result = chinook.run_query(SALES[group])
    return {"title": f"Sales by {group}", **result, **describe(result)}
