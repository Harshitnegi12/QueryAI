"""Downloads an earlier answer as PDF, Excel or CSV."""
import re
from typing import Literal

from fastapi import APIRouter, Response

from app.activity import log_activity
from app.csv_file import make_csv
from app.deps import Database, User
from app.routers.history import load_answer

router = APIRouter(prefix="/api/reports", tags=["reports"])

MEDIA_TYPES = {
    "pdf": "application/pdf",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "csv": "text/csv; charset=utf-8",
}


@router.get("/{history_id}")
def download_report(
    history_id: int,
    db: Database,
    user: User,
    format: Literal["pdf", "xlsx", "csv"] = "pdf",
    sql: bool = True,
    chart: bool = True,
    table: bool = True,
) -> Response:
    """The sql, chart and table choices are for PDF only."""
    # Loaded here, because the PDF and Excel packages would slow down the start of the server.
    from app.reports import make_excel, make_pdf

    answer = load_answer(db, user, history_id)
    if format == "pdf":
        content = make_pdf(answer, user.name, show_sql=sql, show_chart=chart, show_table=table)
    elif format == "xlsx":
        content = make_excel(answer, user.name)
    else:
        content = make_csv(answer["columns"], answer["rows"])

    title = answer["title"] or answer["question"]
    log_activity(db, user.id, user.session_id, "export", f"{title} as {format.upper()}")
    filename = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "report"
    return Response(
        content,
        media_type=MEDIA_TYPES[format],
        headers={"Content-Disposition": f'attachment; filename="{filename}.{format}"'},
    )
