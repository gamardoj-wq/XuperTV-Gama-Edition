from pathlib import Path

from catalog.config import Settings
from catalog.releases import parse_release_page

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = Path(__file__).parent / "fixtures"


def _selectors():
    settings = Settings.load(ROOT / "config" / "sources.yaml")
    assert settings.estrenos is not None
    return settings.estrenos.selectors


def test_parse_release_page_cards_and_pagination():
    html = (FIXTURES / "release_page.html").read_text(encoding="utf-8")
    cards, max_page = parse_release_page(html, "https://www.cinecalidad.am/release/2026/", _selectors())
    assert max_page == 42
    assert [c.url for c in cards] == [
        "https://www.cinecalidad.am/ver-pelicula/la-galerista/",
        "https://www.cinecalidad.am/ver-serie/pride-and-prejudice/",
    ]
    first = cards[0]
    assert first.title == "La galerista"
    assert first.year == 2026
    assert first.synopsis and first.synopsis.startswith("Una marchante")
    assert first.poster_url == "https://image.tmdb.org/t/p/w342/gala.jpg"
    assert cards[1].poster_url == "https://image.tmdb.org/t/p/w342/pyp.jpg"


def test_estrenos_config_urls():
    settings = Settings.load(ROOT / "config" / "sources.yaml")
    cfg = settings.estrenos
    assert cfg.section_url() == "https://www.cinecalidad.am/release/2026/"
    assert cfg.page_url(1) == "https://www.cinecalidad.am/release/2026/"
    assert cfg.page_url(2) == "https://www.cinecalidad.am/release/2026/page/2/"
    assert cfg.max_pages == 42
