"""Persistencia del catálogo: SQLite + exportación JSON por colección."""

from __future__ import annotations

import json
import logging
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from .models import CatalogExport, TitleRecord

log = logging.getLogger("catalog.store")

SCHEMA = """
CREATE TABLE IF NOT EXISTS titles (
    id TEXT PRIMARY KEY,
    canonical_key TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    original_title TEXT,
    title_es TEXT,
    type TEXT NOT NULL,
    genres TEXT,
    year INTEGER,
    synopsis TEXT,
    ratings TEXT,
    poster_url TEXT,
    poster_path TEXT,
    source_url TEXT,
    source_domain TEXT,
    source_id TEXT,
    language TEXT,
    duration TEXT,
    seasons INTEGER,
    episodes INTEGER,
    videos TEXT,
    alt_sources TEXT,
    is_estreno INTEGER DEFAULT 0,
    collection TEXT DEFAULT '',
    trailer_url TEXT,
    video_sources TEXT,
    local_video_path TEXT,
    scraped_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_titles_type ON titles(type);
CREATE INDEX IF NOT EXISTS idx_titles_year ON titles(year);
CREATE INDEX IF NOT EXISTS idx_titles_title ON titles(title);

CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    url TEXT,
    path TEXT,
    bytes INTEGER,
    created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_assets_title ON assets(title_id);
"""

COLLECTIONS = {"movie": "movies", "series": "series", "anime": "anime"}


class CatalogStore:
    """Base SQLite con deduplicación por clave canónica y export a JSON."""

    def __init__(self, db_path: Path):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(self.db_path)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)
        self._migrate()
        self.conn.commit()
        self._inserted: dict[str, TitleRecord] = {}
        self._duplicates: list[tuple[str, str]] = []

    def close(self) -> None:
        self.conn.close()

    def _migrate(self) -> None:
        """Añade columnas nuevas a bases de datos existentes."""
        columns = {
            "is_estreno": "INTEGER DEFAULT 0",
            "collection": "TEXT DEFAULT ''",
            "trailer_url": "TEXT",
            "video_sources": "TEXT",
            "local_video_path": "TEXT",
            "duration": "TEXT",
        }
        existing = {row[1] for row in self.conn.execute("PRAGMA table_info(titles)")}
        for name, ddl in columns.items():
            if name not in existing:
                self.conn.execute(f"ALTER TABLE titles ADD COLUMN {name} {ddl}")
                log.info("migración SQLite: +%s", name)

    def exists(self, canonical_key: str) -> bool:
        row = self.conn.execute("SELECT 1 FROM titles WHERE canonical_key = ? LIMIT 1", (canonical_key,)).fetchone()
        return row is not None

    # ------------------------------------------------------------------ write
    def upsert(self, record: TitleRecord) -> bool:
        """Inserta la ficha. Devuelve False si ya existía (espejo duplicado)."""
        row = self.conn.execute(
            "SELECT id, alt_sources FROM titles WHERE canonical_key = ?", (record.canonical_key,)
        ).fetchone()
        if row is not None:
            alt = set(filter(None, str(row["alt_sources"] or "").split(",")))
            alt.add(record.source_url)
            self.conn.execute(
                "UPDATE titles SET alt_sources = ? WHERE canonical_key = ?",
                (",".join(sorted(alt)), record.canonical_key),
            )
            self.conn.commit()
            self._duplicates.append((record.canonical_key, record.source_url))
            return False
        self.conn.execute(
            """INSERT INTO titles (id, canonical_key, title, original_title, title_es, type, genres, year,
               synopsis, ratings, poster_url, poster_path, source_url, source_domain, source_id, language,
               duration, seasons, episodes, videos, alt_sources, is_estreno, collection, trailer_url, video_sources,
               local_video_path, scraped_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                record.id,
                record.canonical_key,
                record.title,
                record.original_title,
                record.title_es,
                record.type,
                json.dumps(record.genres, ensure_ascii=False),
                record.year,
                record.synopsis,
                json.dumps([r.model_dump() for r in record.ratings], ensure_ascii=False),
                record.poster_url,
                record.poster_path,
                record.source_url,
                record.source_domain,
                record.source_id,
                record.language,
                record.duration,
                record.seasons,
                record.episodes,
                json.dumps([v.model_dump() for v in record.videos], ensure_ascii=False),
                "",
                1 if record.is_estreno else 0,
                record.collection,
                record.trailer_url,
                json.dumps(record.video_sources, ensure_ascii=False),
                record.local_video_path,
                record.scraped_at.isoformat(),
            ),
        )
        for video in record.videos:
            if video.downloaded:
                self.conn.execute(
                    "INSERT INTO assets (title_id, kind, url, path, bytes, created_at) VALUES (?,?,?,?,?,?)",
                    (record.id, video.kind, video.url, video.downloaded, None, datetime.now(timezone.utc).isoformat()),
                )
        if record.poster_path:
            self.conn.execute(
                "INSERT INTO assets (title_id, kind, url, path, bytes, created_at) VALUES (?,?,?,?,?,?)",
                (record.id, "poster", record.poster_url, record.poster_path, None, datetime.now(timezone.utc).isoformat()),
            )
        self.conn.commit()
        self._inserted[record.id] = record
        return True

    # ------------------------------------------------------------------- read
    def count(self, collection: str | None = None) -> int:
        if collection:
            types = [k for k, v in COLLECTIONS.items() if v == collection]
            if not types:
                return 0
            row = self.conn.execute(f"SELECT COUNT(*) AS n FROM titles WHERE type = ?", (types[0],)).fetchone()
        else:
            row = self.conn.execute("SELECT COUNT(*) AS n FROM titles").fetchone()
        return int(row["n"] if row else 0)

    def rows_by_type(self, content_type: str) -> list[dict]:
        rows = self.conn.execute("SELECT * FROM titles WHERE type = ? ORDER BY title COLLATE NOCASE", (content_type,)).fetchall()
        return [dict(r) for r in rows]

    # ----------------------------------------------------------------- export
    @staticmethod
    def _decode(item: dict) -> dict:
        item["genres"] = json.loads(item.get("genres") or "[]")
        item["ratings"] = json.loads(item.get("ratings") or "[]")
        item["videos"] = json.loads(item.get("videos") or "[]")
        item["video_sources"] = json.loads(item.get("video_sources") or "[]")
        item["alt_sources"] = [s for s in str(item.get("alt_sources") or "").split(",") if s]
        item["is_estreno"] = bool(item.get("is_estreno"))
        return item

    def export_json(self, outdir: Path) -> dict[str, int]:
        """Exporta movies.json, series.json, anime.json, estrenos.json y all.json."""
        outdir = Path(outdir)
        outdir.mkdir(parents=True, exist_ok=True)
        counts: dict[str, int] = {}
        all_items: list[dict] = []
        for content_type, collection in COLLECTIONS.items():
            items = [self._decode(item) for item in self.rows_by_type(content_type)]
            payload = {
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "collection": collection,
                "count": len(items),
                "items": items,
            }
            (outdir / f"{collection}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            counts[collection] = len(items)
            all_items.extend(items)

        estrenos = [
            self._decode(dict(row))
            for row in self.conn.execute("SELECT * FROM titles WHERE is_estreno = 1 ORDER BY title COLLATE NOCASE")
        ]
        (outdir / "estrenos.json").write_text(
            json.dumps(
                {
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                    "collection": "estrenos",
                    "count": len(estrenos),
                    "items": estrenos,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        counts["estrenos"] = len(estrenos)

        (outdir / "all.json").write_text(
            json.dumps(
                {
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                    "collection": "all",
                    "count": len(all_items),
                    "items": all_items,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        counts["all"] = len(all_items)
        log.info("catálogo exportado en %s: %s", outdir, counts)
        return counts
