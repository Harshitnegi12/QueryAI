"""The music store that the app shows, made by scripts/make_music.py."""
import sqlite3
from contextlib import closing

import pytest

from app.config import Settings
from app.datasets.chinook import CHINOOK
from scripts import make_music


@pytest.fixture
def ask():
    with closing(sqlite3.connect(f"file:{make_music.MUSIC.as_posix()}?mode=ro", uri=True)) as db:
        yield lambda sql: db.execute(sql).fetchall()


def test_the_app_shows_the_music_store(monkeypatch):
    monkeypatch.delenv("CHINOOK_PATH")
    assert Settings(_env_file=None).chinook_path == make_music.MUSIC


def test_customers_and_totals_are_those_of_chinook(ask):
    with closing(sqlite3.connect(make_music.CHINOOK)) as original:
        for sql in (
            "SELECT * FROM Customer",
            "SELECT * FROM Invoice",
            "SELECT InvoiceId, ROUND(SUM(UnitPrice), 2) FROM InvoiceLine GROUP BY InvoiceId",
        ):
            assert ask(sql) == original.execute(sql).fetchall()


def test_every_link_and_price_fits(ask):
    assert ask("PRAGMA foreign_key_check") == []
    joined = "FROM InvoiceLine l JOIN Track t USING (TrackId) JOIN Album USING (AlbumId)"
    assert ask(f"SELECT COUNT(*), SUM(l.UnitPrice != t.UnitPrice) {joined}") == [(2240, 0)]


def test_every_song_of_the_list_is_there(ask):
    rows = ask(
        "SELECT Artist.Name, Genre.Name, Title, Composer, Track.Name FROM Track "
        "JOIN Album USING (AlbumId) JOIN Artist USING (ArtistId) JOIN Genre USING (GenreId)"
    )
    songs = [tuple(song[:5]) for song in make_music.read_songs()]
    assert len(songs) == len(set(songs))
    assert set(songs) <= set(rows)
    assert rows[0][0] == "Arijit Singh"
    assert not {"Lost", "The Office", "Os Paralamas Do Sucesso"} & {row[0] for row in rows}


def test_fifty_indian_singers_of_every_era():
    singers = {(song.artist, song.era) for song in make_music.read_songs()}
    assert len(singers) == len({artist for artist, _ in singers})
    for era in ("Old", "Mid", "New"):
        assert sum(singer_era == era for _, singer_era in singers) >= 50


@pytest.mark.parametrize("group", ["artist", "genre", "country", "year"])
def test_ready_charts_work(ask, group):
    assert ask(CHINOOK.chart_sql[group])
