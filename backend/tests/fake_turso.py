"""Answers Turso's HTTP requests with a local SQLite file, so tests need no account."""
import json
import sqlite3
from pathlib import Path

import httpx


class FakeTurso:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.open: dict[str, sqlite3.Connection] = {}

    def handle(self, request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer test-token"
        body = json.loads(request.content)
        baton = body.get("baton")
        connection = self.open.pop(baton) if baton else self._connect()
        results, is_open = [], True
        for item in body["requests"]:
            if item["type"] == "close":
                connection.close()
                is_open = False
                results.append({"type": "ok", "response": {"type": "close"}})
            else:
                results.append(self._execute(connection, item["stmt"]))
        baton = f"baton-{len(self.open)}-{id(connection)}" if is_open else None
        if baton:
            self.open[baton] = connection
        return httpx.Response(200, json={"baton": baton, "base_url": None, "results": results})

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.path, isolation_level=None, check_same_thread=False)

    def _execute(self, connection: sqlite3.Connection, statement: dict) -> dict:
        named = {arg["name"]: _value(arg["value"]) for arg in statement.get("named_args", [])}
        params = named or [_value(arg) for arg in statement.get("args", [])]
        try:
            cursor = connection.execute(statement["sql"], params)
            rows = [[_cell(value) for value in row] for row in cursor]
        except sqlite3.Error as error:
            return {"type": "error", "error": {"message": str(error), "code": "SQLITE_ERROR"}}
        result = {
            "cols": [{"name": column[0], "decltype": None} for column in cursor.description or []],
            "rows": rows,
            "affected_row_count": max(cursor.rowcount, 0),
            "last_insert_rowid": str(cursor.lastrowid) if cursor.lastrowid else None,
        }
        return {"type": "ok", "response": {"type": "execute", "result": result}}


def _value(arg: dict) -> object:
    return {"null": lambda: None, "integer": lambda: int(arg["value"])}.get(
        arg["type"], lambda: arg["value"]
    )()


def _cell(value: object) -> dict:
    if value is None:
        return {"type": "null"}
    if isinstance(value, int):
        return {"type": "integer", "value": str(value)}
    if isinstance(value, float):
        return {"type": "float", "value": value}
    return {"type": "text", "value": value}
