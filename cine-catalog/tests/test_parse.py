from pathlib import Path

from catalog.config import Settings
from catalog.parse import discover_items, parse_detail

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = Path(__file__).parent / "fixtures"


def _source():
    settings = Settings.load(ROOT / "config" / "sources.yaml")
    return settings.get("cinecalidad2_mobi")


def test_parse_movie_detail():
    detail = parse_detail((FIXTURES / "cinecalidad_movie.html").read_text(encoding="utf-8"), "https://cinecalidad2.mobi/pelicula/vengadores-doomsday-c1003596d/", _source(), "movies")
    assert detail is not None
    assert detail.title == "Vengadores: Doomsday"
    assert detail.year == 2026
    assert detail.ratings and detail.ratings[0].normalized == 8.2
    assert "Ciencia ficción" in detail.genres and "Acción" in detail.genres
    assert detail.synopsis and detail.synopsis.startswith("Los héroes")
    assert detail.poster_url and detail.poster_url.startswith("https://i0.wp.com/")
    kinds = {v.kind for v in detail.videos}
    assert "stream" in kinds and "embed" in kinds and "trailer" in kinds
    assert any(v.url.endswith("master.m3u8") for v in detail.videos)


def test_parse_series_detail_counts_seasons():
    detail = parse_detail((FIXTURES / "cinecalidad_series.html").read_text(encoding="utf-8"), "https://cinecalidad2.mobi/series/1396/breaking-bad/", _source(), "series")
    assert detail is not None
    assert detail.title == "Breaking Bad"
    assert detail.seasons == 5


def test_discover_items_from_listing():
    html = """
    <html><body>
      <a href="/pelicula/dune-parte-dos-c693134d/">Dune 2</a>
      <a href="/pelicula/dune-parte-dos-c693134d/">Dune 2 (dup)</a>
      <a href="/series/1396/breaking-bad/">Breaking Bad</a>
      <a href="/genero/28/accion/">Acción</a>
      <a href="#">Menú</a>
    </body></html>
    """
    items = discover_items(html, "https://cinecalidad2.mobi/", _source(), "movies")
    assert items == [
        "https://cinecalidad2.mobi/pelicula/dune-parte-dos-c693134d/",
        "https://cinecalidad2.mobi/series/1396/breaking-bad/",
    ]
