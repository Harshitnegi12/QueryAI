"""The app database when QueryAI runs on the internet.

Free hosting forgets its files on every restart, so accounts and history live on Turso, which
is SQLite over HTTP. TursoDb offers the few sqlite3 methods that this app uses.
"""
import base64
import sqlite3
from collections.abc import Iterator

import httpx

READS = ("SELECT", "PRAGMA")
_http = httpx.Client(timeout=15, transport=httpx.HTTPTransport(retries=2))


class Row:
    """Read by name or by position, like sqlite3.Row."""

    def __init__(self, names: list[str], values: list) -> None:
        self._names = names
        self._values = values

    def keys(self) -> list[str]:
        return self._names

    def __getitem__(self, key: str | int) -> object:
        return self._values[self._names.index(key) if isinstance(key, str) else key]

    def __iter__(self) -> Iterator:
        return iter(self._values)

    def __len__(self) -> int:
        return len(self._values)


class Cursor:
    def __init__(self, result: dict) -> None:
        names = [column["name"] for column in result["cols"]]
        rows = [Row(names, [_from_turso(cell) for cell in row]) for row in result["rows"]]
        self._rows = iter(rows)
        self.rowcount = result["affected_row_count"]
        self.lastrowid = int(result["last_insert_rowid"] or 0)

    def __iter__(self) -> Iterator[Row]:
        return self._rows

    def fetchone(self) -> Row | None:
        return next(self._rows, None)

    def fetchall(self) -> list[Row]:
        return list(self._rows)


class TursoDb:
    """Reads run on their own. The first change starts a transaction, which ends with the block."""

    def __init__(self, url: str, token: str) -> None:
        self._url = url.strip().rstrip("/").replace("libsql://", "https://") + "/v2/pipeline"
        self._headers = {"Authorization": f"Bearer {token.strip()}"}
        self._transaction: str | None = None  # Turso's name for the open transaction.

    def __enter__(self) -> "TursoDb":
        return self

    def __exit__(self, error: type | None, *_: object) -> None:
        if self._transaction:
            self._send([_statement("ROLLBACK" if error else "COMMIT")], close=True)

    def close(self) -> None:
        """Nothing stays open between requests."""

    def execute(self, sql: str, params: tuple | dict = ()) -> Cursor:
        statement = _statement(sql, params)
        if self._transaction or sql.lstrip().upper().startswith(READS):
            return self._send([statement], close=not self._transaction)[-1]
        return self._send([_statement("BEGIN IMMEDIATE"), statement], close=False)[-1]

    def executescript(self, script: str) -> None:
        self._send([_statement(sql) for sql in _split(script)], close=True)

    def _send(self, statements: list[dict], close: bool) -> list[Cursor]:
        requests = [{"type": "execute", "stmt": statement} for statement in statements]
        if close:
            requests.append({"type": "close"})
        try:
            response = _http.post(
                self._url,
                headers=self._headers,
                json={"baton": self._transaction, "requests": requests},
            )
            response.raise_for_status()
        except httpx.HTTPError as error:
            self._transaction = None  # Turso undoes an unfinished transaction by itself.
            raise sqlite3.OperationalError("The online database did not answer.") from error

        answer = response.json()
        self._transaction = answer.get("baton")
        for item in answer["results"]:
            if item["type"] == "error":
                raise _as_sqlite_error(item["error"])
        return [Cursor(item["response"]["result"]) for item in answer["results"][: len(statements)]]


def _statement(sql: str, params: tuple | dict = ()) -> dict:
    if isinstance(params, dict):
        named = [{"name": name, "value": _to_turso(value)} for name, value in params.items()]
        return {"sql": sql, "named_args": named}
    return {"sql": sql, "args": [_to_turso(value) for value in params]}


def _to_turso(value: object) -> dict:
    if value is None:
        return {"type": "null"}
    if isinstance(value, int):  # True and False are stored as 1 and 0.
        return {"type": "integer", "value": str(int(value))}
    if isinstance(value, float):
        return {"type": "float", "value": value}
    return {"type": "text", "value": str(value)}


def _from_turso(cell: dict) -> object:
    match cell["type"]:
        case "null":
            return None
        case "integer":
            return int(cell["value"])
        case "blob":
            return base64.b64decode(cell["base64"])
        case _:
            return cell["value"]


def _as_sqlite_error(error: dict) -> sqlite3.Error:
    text = error.get("message", "")
    is_duplicate = "constraint" in f"{error.get('code')} {text}".lower()
    return sqlite3.IntegrityError(text) if is_duplicate else sqlite3.OperationalError(text)


def _split(script: str) -> Iterator[str]:
    """The single statements of a script."""
    statement = ""
    for line in script.splitlines(keepends=True):
        statement += line
        if sqlite3.complete_statement(statement):
            yield statement
            statement = ""
