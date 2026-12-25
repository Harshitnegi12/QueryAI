"""Serves the finished website next to the API, so online one server is enough."""
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from starlette.middleware.gzip import GZipMiddleware

from app.config import settings

SAFE_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
        "font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; "
        "frame-ancestors 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
}
# File names in assets change with their content, so browsers may keep them for a year.
KEEP = {"Cache-Control": "public, max-age=31536000, immutable"}
ASK_AGAIN = {"Cache-Control": "no-cache"}


def add_website(app: FastAPI) -> None:
    """Call this last, because it answers every address that no API route has."""
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    @app.middleware("http")
    async def add_safe_headers(request: Request, call_next) -> Response:
        response = await call_next(request)
        if request.url.path not in ("/docs", "/redoc"):
            response.headers.update(SAFE_HEADERS)
        if settings.online:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        return response

    @app.get("/{path:path}", include_in_schema=False)
    def website(path: str) -> FileResponse:
        folder = settings.website_path.resolve()
        file = (folder / path).resolve()
        if file.is_file() and file.is_relative_to(folder):
            return FileResponse(file, headers=KEEP if path.startswith("assets/") else ASK_AGAIN)
        # Every page of the app is index.html. Only a missing file or API route is an error.
        is_page = not path.startswith(("api/", "assets/"))
        if not is_page or not (folder / "index.html").is_file():
            raise HTTPException(404, "Not found.")
        return FileResponse(folder / "index.html", headers=ASK_AGAIN)
