"""Makes the music store of the app: Chinook with famous singers only.

It starts from the original Chinook file, which never changes. Famous artists of Chinook stay,
unknown ones go, and the songs in songs.txt come in. Customers, invoices, prices and totals stay
the same. Sales of a removed song move to a new song, so who sold how much is sample data, like
the rest of Chinook. The lengths of the new songs are sample values too.

Run it again after songs.txt changes, then make the demo of the landing page again:
    python -m scripts.make_music
    python -m scripts.make_demo
"""
import random
import shutil
import sqlite3
from collections import defaultdict
from pathlib import Path
from typing import NamedTuple

DATA = Path(__file__).parents[1] / "data"
CHINOOK = DATA / "chinook.sqlite"
MUSIC = DATA / "music.sqlite"
SONGS = Path(__file__).with_name("songs.txt")

# The albums that stay, by AlbumId: the best-known ones of the famous artists of Chinook.
KEPT_ALBUMS = {
    1, 4, 5, 6, 8, 10, 16, 17, 36, 37, 39, 46, 48, 49, 54, 55, 59, 62, 67, 72, 73, 81, 82, 83,
    89, 90, 91, 92, 99, 107, 110, 112, 115, 117, 118, 120, 129, 131, 132, 133, 134, 141, 146,
    148, 150, 152, 154, 156, 163, 164, 171, 173, 174, 181, 182, 183, 185, 186, 188, 190, 193,
    194, 195, 202, 203, 207, 211, 214, 215, 216, 221, 232, 233, 238, 239, 241, 243, 244, 257,
    321, 322,
}  # fmt: skip
KEPT_ARTISTS = {"Yo-Yo Ma", "Luciano Pavarotti", "Itzhak Perlman", "Yehudi Menuhin"}

# New playlists, each with its genres.
PLAYLISTS = {
    "Bollywood Hits": ["Bollywood"],
    "Old Is Gold": ["Hindi Classics", "Ghazal"],
    "Punjabi Party": ["Punjabi"],
    "Sufi Evening": ["Sufi"],
    "South Indian Hits": ["Tamil", "Telugu"],
    "Indie India": ["Indian Pop"],
    "World Pop": ["Pop", "K-Pop"],
}
PRICE, HIT_PRICE = 0.99, 1.99
MPEG, AAC = 1, 5


class Song(NamedTuple):
    artist: str
    genre: str
    album: str
    composer: str | None
    name: str
    is_hit: bool
    era: str


def read_songs() -> list[Song]:
    songs = []
    for line in SONGS.read_text(encoding="utf-8").splitlines():
        if line.startswith("//") or not line.strip():
            continue
        if line.startswith("#"):
            artist, genre, era = line.removeprefix("#").strip().split(" | ")
            continue
        album, composer, names = line.split(" | ")
        for name in names.split("; "):
            songs.append(
                Song(
                    artist,
                    genre,
                    album,
                    None if composer == "-" else composer,
                    name.removeprefix("*"),
                    name.startswith("*"),
                    era,
                )
            )
    return songs


def remove_unknown(db: sqlite3.Connection) -> None:
    """Sales keep their old TrackId for now, move_sales gives them a new song."""
    db.execute("CREATE TEMP TABLE kept (AlbumId INTEGER PRIMARY KEY)")
    db.executemany("INSERT INTO kept VALUES (?)", [(album,) for album in KEPT_ALBUMS])
    marks = ", ".join("?" * len(KEPT_ARTISTS))
    db.execute(
        "INSERT OR IGNORE INTO kept SELECT AlbumId FROM Album JOIN Artist USING (ArtistId) "
        f"WHERE Artist.Name IN ({marks})",
        list(KEPT_ARTISTS),
    )
    db.execute("DELETE FROM Track WHERE AlbumId NOT IN (SELECT AlbumId FROM kept)")
    # Some albums hold the same song twice.
    db.execute(
        "DELETE FROM Track WHERE TrackId NOT IN "
        "(SELECT MIN(TrackId) FROM Track GROUP BY AlbumId, Name)"
    )
    for table, key, child in (
        ("Album", "AlbumId", "Track"),
        ("Artist", "ArtistId", "Album"),
        ("Genre", "GenreId", "Track"),
    ):
        db.execute(f"DELETE FROM {table} WHERE {key} NOT IN (SELECT {key} FROM {child})")
    db.execute("DELETE FROM PlaylistTrack WHERE TrackId NOT IN (SELECT TrackId FROM Track)")
    # Chinook has some playlists twice, and some are nearly empty now.
    db.execute(
        "DELETE FROM Playlist WHERE PlaylistId NOT IN "
        "(SELECT PlaylistId FROM PlaylistTrack GROUP BY 1 HAVING COUNT(*) >= 5) "
        "OR PlaylistId NOT IN (SELECT MIN(PlaylistId) FROM Playlist GROUP BY Name)"
    )
    db.execute("DELETE FROM PlaylistTrack WHERE PlaylistId NOT IN (SELECT PlaylistId FROM Playlist)")


def find_or_add(db: sqlite3.Connection, table: str, **values: object) -> int:
    """The ID of the row with these values. A missing row is added."""
    where = " AND ".join(f"{column} = ?" for column in values)
    row = db.execute(f"SELECT {table}Id FROM {table} WHERE {where}", [*values.values()]).fetchone()
    if row:
        return row[0]
    names, marks = ", ".join(values), ", ".join("?" * len(values))
    return db.execute(
        f"INSERT INTO {table} ({names}) VALUES ({marks})", [*values.values()]
    ).lastrowid


def add_songs(
    db: sqlite3.Connection, songs: list[Song], first_new: int, dice: random.Random
) -> None:
    """IDs start after the old ones, so a sale of a removed song never matches a new song."""
    for track, song in enumerate(songs, first_new):
        artist = find_or_add(db, "Artist", Name=song.artist)
        album = find_or_add(db, "Album", Title=song.album, ArtistId=artist)
        length = dice.randrange(180_000, 330_000)
        db.execute(
            "INSERT INTO Track (TrackId, Name, AlbumId, MediaTypeId, GenreId, Composer, "
            "Milliseconds, Bytes, UnitPrice) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                track,
                song.name,
                album,
                AAC if song.is_hit else MPEG,
                find_or_add(db, "Genre", Name=song.genre),
                song.composer,
                length,
                length * 33,
                HIT_PRICE if song.is_hit else PRICE,
            ),
        )


def fill_playlists(db: sqlite3.Connection, first_new: int) -> None:
    everything = find_or_add(db, "Playlist", Name="Music")
    db.execute(
        "INSERT INTO PlaylistTrack SELECT ?, TrackId FROM Track WHERE TrackId >= ?",
        (everything, first_new),
    )
    for name, genres in PLAYLISTS.items():
        playlist = find_or_add(db, "Playlist", Name=name)
        for genre in genres:
            db.execute(
                "INSERT INTO PlaylistTrack SELECT ?, TrackId FROM Track "
                "JOIN Genre USING (GenreId) WHERE Genre.Name = ? AND TrackId >= ?",
                (playlist, genre, first_new),
            )


def move_sales(db: sqlite3.Connection, first_new: int, dice: random.Random) -> None:
    """Every sale of a removed song becomes the sale of a new song at the same price."""
    songs = defaultdict(list)
    for track, price in db.execute(
        "SELECT TrackId, UnitPrice FROM Track WHERE TrackId >= ?", (first_new,)
    ):
        songs[price].append(track)
    in_invoice = defaultdict(set)
    for invoice, track in db.execute("SELECT InvoiceId, TrackId FROM InvoiceLine"):
        in_invoice[invoice].add(track)

    orphans = db.execute(
        "SELECT InvoiceLineId, InvoiceId, UnitPrice FROM InvoiceLine "
        "WHERE TrackId NOT IN (SELECT TrackId FROM Track) ORDER BY InvoiceLineId"
    ).fetchall()
    for line, invoice, price in orphans:
        track = dice.choice([song for song in songs[price] if song not in in_invoice[invoice]])
        in_invoice[invoice].add(track)
        db.execute("UPDATE InvoiceLine SET TrackId = ? WHERE InvoiceLineId = ?", (track, line))


def put_new_first(db: sqlite3.Connection, table: str, last_old: int, *children: str) -> None:
    """Numbers the rows from 1, new ones first, so they are on the first page of the table."""
    key = f"{table}Id"
    ids = db.execute(f"SELECT {key} FROM {table} ORDER BY {key} <= ?, {key}", (last_old,))
    changes = [(-number, old) for number, (old,) in enumerate(ids.fetchall(), 1)]
    for name in (table, *children):
        # Negative numbers first, so a new number never meets an old one.
        db.execute(f"CREATE INDEX IF NOT EXISTS temp_{name} ON {name} ({key})")
        db.executemany(f"UPDATE {name} SET {key} = ? WHERE {key} = ?", changes)
        db.execute(f"UPDATE {name} SET {key} = -{key}")
        db.execute(f"DROP INDEX temp_{name}")


def check(db: sqlite3.Connection, original: sqlite3.Connection) -> None:
    totals = "SELECT InvoiceId, ROUND(SUM(UnitPrice * Quantity), 2) FROM InvoiceLine GROUP BY 1"
    assert not db.execute("PRAGMA foreign_key_check").fetchall()
    assert db.execute(totals).fetchall() == original.execute(totals).fetchall()
    wrong_price = (
        "SELECT COUNT(*) FROM InvoiceLine l JOIN Track t USING (TrackId) "
        "WHERE l.UnitPrice != t.UnitPrice"
    )
    assert db.execute(wrong_price).fetchone()[0] == 0


def main() -> None:
    dice = random.Random(2025)  # The same file every time.
    shutil.copyfile(CHINOOK, MUSIC)
    db, original = sqlite3.connect(MUSIC), sqlite3.connect(CHINOOK)
    first_new = db.execute("SELECT MAX(TrackId) + 1 FROM Track").fetchone()[0]
    with db:
        remove_unknown(db)
        last_album = db.execute("SELECT MAX(AlbumId) FROM Album").fetchone()[0]
        last_artist = db.execute("SELECT MAX(ArtistId) FROM Artist").fetchone()[0]
        add_songs(db, read_songs(), first_new, dice)
        fill_playlists(db, first_new)
        move_sales(db, first_new, dice)
        put_new_first(db, "Track", first_new - 1, "InvoiceLine", "PlaylistTrack")
        put_new_first(db, "Album", last_album, "Track")
        put_new_first(db, "Artist", last_artist, "Album")
    check(db, original)
    db.execute("VACUUM")
    for table in ("Artist", "Album", "Track", "Genre", "Playlist"):
        print(table, db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0])
    db.close()
    original.close()


if __name__ == "__main__":
    main()
