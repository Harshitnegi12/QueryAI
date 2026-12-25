"""Serves the finished website next to the API. On Vercel, vercel.json does this instead."""
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from starlette.datastructures import MutableHeaders
from starlette.middleware.gzip import GZipMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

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


class SafeHeaders:
    """Adds the headers to every response. It touches nothing else, so streamed answers flow on."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                if scope["path"] not in ("/docs", "/redoc"):  # These load scripts from elsewhere.
                    headers.update(SAFE_HEADERS)
                if settings.online:
                    headers["Strict-Transport-Security"] = "max-age=31536000"
            await send(message)

        await self.app(scope, receive, send_with_headers)


def add_website(app: FastAPI) -> None:
    """Call this last, because it answers every address that no API route has."""
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(SafeHeaders)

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
