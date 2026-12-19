"""Parseo de páginas de listado de estrenos (release/<año>/page/N)."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup

from .normalize import clean_text, normalize_title, parse_year

log = logging.getLogger("catalog.releases")

_IMG_ATTRS = ("data-src", "src", "data-lazy-src", "data-original")


@dataclass
class ReleaseCard:
    """Ficha resumida tal como aparece en la página de listado."""

    url: str
    title: str = ""
    year: int | None = None
    synopsis: str | None = None
    poster_url: str | None = None


def _abs(base: str, url: str | None) -> str | None:
    if not url:
        return None
    url = url.strip()
    if not url or url.startswith(("#", "javascript:", "data:")):
        return None
    if url.startswith("//"):
        return "https:" + url
    return urljoin(base, url)


def _first_text(el, selectors: list[str]) -> str:
    for selector in selectors:
        try:
            found = el.select_one(selector)
        except Exception:
            continue
        if found is not None:
            text = clean_text(found.get_text(" ", strip=True))
            if text:
                return text
    return ""


def _first_img(el, selectors: list[str]) -> str | None:
    for selector in selectors:
        try:
            found = el.select_one(selector)
        except Exception:
            continue
        if found is None:
            continue
        for attr in _IMG_ATTRS:
            value = found.get(attr)
            if value:
                return value
    return None


def parse_release_page(html: str, base_url: str, selectors: dict) -> tuple[list[ReleaseCard], int | None]:
    """Devuelve (tarjetas únicas, última página detectada en la paginación)."""
    soup = BeautifulSoup(html or "", "html.parser")
    card_selector = selectors.get("card") or "article.item"
    link_selector = selectors.get("card_link") or "a[href]"
    title_selectors = selectors.get("title") or [".in_title"]
    year_selectors = selectors.get("year") or ["p"]
    synopsis_selectors = selectors.get("synopsis") or [".custom_synop"]
    poster_selectors = selectors.get("poster") or ["div.poster img", "img"]
    pagination_selector = selectors.get("pagination") or "a[href*='/page/']"

    cards: list[ReleaseCard] = []
    seen: set[str] = set()
    for el in soup.select(card_selector):
        link = el.select_one(link_selector)
        url = _abs(base_url, link.get("href") if link else None)
        if not url or url in seen:
            continue
        seen.add(url)
        title = normalize_title(_first_text(el, title_selectors))
        if not title:
            title = normalize_title(link.get_text(" ", strip=True))
        year_text = " ".join(
            clean_text(found.get_text(" ", strip=True)) for selector in year_selectors for found in el.select(selector)
        )
        year = parse_year(year_text, title)
        synopsis = _first_text(el, synopsis_selectors) or None
        if synopsis and len(synopsis) < 25:
            synopsis = None
        poster = _abs(base_url, _first_img(el, poster_selectors))
        cards.append(ReleaseCard(url=url, title=title, year=year, synopsis=synopsis, poster_url=poster))

    max_page: int | None = None
    for anchor in soup.select(pagination_selector):
        href = str(anchor.get("href") or "")
        match = re.search(r"/page/(\d+)/?", urlparse(href).path)
        if match:
            page = int(match.group(1))
            max_page = page if max_page is None else max(max_page, page)
    return cards, max_page
