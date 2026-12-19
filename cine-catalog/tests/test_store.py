from datetime import datetime, timezone
from pathlib import Path

from catalog.models import TitleRecord
from catalog.store import CatalogStore


def _record(canonical: str = "dune|2021|movie", source_url: str = "https://a.tld/pelicula/dune/") -> TitleRecord:
    return TitleRecord(
        id="abc123",
        canonical_key=canonical,
        title="Dune",
        type="movie",
        source_url=source_url,
        source_domain="a.tld",
        source_id="src_a",
        scraped_at=datetime.now(timezone.utc),
    )


def test_upsert_dedupes_by_canonical_key(tmp_path: Path):
    store = CatalogStore(tmp_path / "test.db")
    try:
        assert store.upsert(_record()) is True
        assert store.upsert(_record(source_url="https://b.tld/pelicula/dune/")) is False
        assert store.count() == 1
        row = store.rows_by_type("movie")[0]
        assert "https://b.tld/pelicula/dune/" in row["alt_sources"]
    finally:
        store.close()


def test_export_collections(tmp_path: Path):
    store = CatalogStore(tmp_path / "test.db")
    try:
        store.upsert(_record())
        counts = store.export_json(tmp_path / "catalog")
        assert counts == {"movies": 1, "series": 0, "anime": 0, "estrenos": 0, "all": 1}
        assert (tmp_path / "catalog" / "movies.json").exists()
    finally:
        store.close()
