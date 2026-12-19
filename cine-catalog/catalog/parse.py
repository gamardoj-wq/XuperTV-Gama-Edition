"""Extracción HTML/DOM: descubrimiento de fichas y parseo de detalles."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup

from .config import SourceConfig
from .models import Rating, VideoRef
from .normalize import clean_text, normalize_genres, normalize_title, parse_ratings, parse_year

log = logging.getLogger("catalog.parse")

GENERIC_ITEM_RE = re.compile(r"/(?:pelicula|peliculas|movie|movies|series?|anime|filme?)/", re.I)
_IMG_ATTRS = ("src", "data-src", "data-lazy-src", "data-original")
_JUNK_SYNOPSIS = re.compile(
    r"(compart(?:e|ir)|consejos|inviten a sus amigos|no olviden|aseg[uú]rense|verifiquen|"
    r"recomendamos|publicidad|anuncio|suscr[ií]bete|telegram|whatsapp|descargar app)",
    re.I,
)
_VIDEO_URL_RE = re.compile(r"https?://[^\s\"'<>]+?\.(?:mp4|m3u8|mpd|webm)(?:\?[^\s\"'<>]*)?", re.I)
_EMBED_HOSTS = (
    "youtube.com", "youtu.be", "vimeo.com", "ok.ru", "streamtape", "dood", "filemoon",
    "vidsrc", "embed", "player", "drive.google", "archive.org", "dailymotion",
)
_AD_HOSTS = (
    "doubleclick", "googletagmanager", "google-analytics", "googlesyndication",
    "adservice", "createlouisville", "propellerads", "popads", "onclickads",
    "adnxs", "criteo", "taboola", "outbrain",
)


@dataclass
class ParsedDetail:
    url: str
    title: str
    original_title: str | None = None
    synopsis: str | None = None
    ratings: list[Rating] = field(default_factory=list)
    genres: list[str] = field(default_factory=list)
    year: int | None = None
    duration: str | None = None
    poster_url: str | None = None
    seasons: int | None = None
    episodes: int | None = None
    videos: list[VideoRef] = field(default_factory=list)


def make_soup(html: str) -> BeautifulSoup:
    return BeautifulSoup(html or "", "html.parser")


def _abs(base: str, url: str | None) -> str | None:
    if not url:
        return None
    url = url.strip()
    if not url or url.startswith(("#", "javascript:", "data:", "mailto:")):
        return None
    if url.startswith("//"):
        return "https:" + url
    return urljoin(base, url)


def _first_text(soup: BeautifulSoup, selectors: list[str]) -> str | None:
    for selector in selectors:
        try:
            el = soup.select_one(selector)
        except Exception:  # selector inválido en config
            continue
        if el is None:
            continue
        if el.name == "meta":
            value = el.get("content")
        else:
            value = el.get_text(" ", strip=True)
        value = clean_text(value)
        if value:
            return value
    return None


def _all_texts(soup: BeautifulSoup, selectors: list[str]) -> list[str]:
    out: list[str] = []
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            value = clean_text(el.get_text(" ", strip=True))
            if value and value not in out:
                out.append(value)
    return out


# ---------------------------------------------------------------------------
# Descubrimiento
# ---------------------------------------------------------------------------
def discover_items(html: str, base_url: str, source: SourceConfig, section: str) -> list[str]:
    """Extrae URLs de fichas desde una página de listado (menú/sección)."""
    soup = make_soup(html)
    patterns = [re.compile(p, re.I) for p in source.item_url_patterns.values() if p]
    if not patterns:
        patterns = [GENERIC_ITEM_RE]
    seen: set[str] = set()
    out: list[str] = []
    for anchor in soup.find_all("a", href=True):
        href = _abs(base_url, anchor["href"])
        if not href:
            continue
        path = urlparse(href).path
        if not any(p.search(path) for p in patterns):
            continue
        if re.search(r"/(?:genero|genre|compania|company|tag|page)/", path, re.I):
            continue
        if href in seen:
            continue
        seen.add(href)
        out.append(href)
    return out


# ---------------------------------------------------------------------------
# Detalle
# ---------------------------------------------------------------------------
def _clean_synopsis(text: str | None, title: str) -> str | None:
    text = clean_text(text)
    if not text:
        return None
    # «<título> en CineCalidad. Sinopsis real...» → quitar prefijo del sitio
    prefix = re.compile(rf"^{re.escape(title)}\s+en\s+(?:Cine\s*Calidad|Cuevana)\.?\s*", re.I)
    text = prefix.sub("", text).strip()
    # «Título Película Completa Online | Cuevana 3. Sinopsis...» → cortar hasta el sitio
    site = re.search(r"\b(?:Cuevana(?:\s*3)?|Cine\s*Calidad)\b\s*[.|·\-]?\s*", text, re.I)
    if site and site.start() < 90:
        text = text[site.end():].strip()
    if len(text) < 40 or _JUNK_SYNOPSIS.search(text):
        return None
    return text


def _extract_synopsis(soup: BeautifulSoup, selectors: list[str], title: str) -> str | None:
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            value = el.get("content") if el.name == "meta" else el.get_text(" ", strip=True)
            cleaned = _clean_synopsis(value, title)
            if cleaned:
                return cleaned
    return None


def _extract_original_title(soup: BeautifulSoup, page_text: str) -> str | None:
    el = soup.select_one("[class*='original'], [class*='Original']")
    if el:
        text = clean_text(el.get_text(" ", strip=True))
        text = re.sub(r"^t[ií]tulos?(?: original(?:es)?)?\s*[:\-]?\s*", "", text, flags=re.I)
        if text:
            return text
    match = re.search(r"t[ií]tulos?\s*(?:original(?:es)?)?\s*[:\-]?\s*([^\n|·]+)", page_text, re.I)
    if match:
        value = clean_text(match.group(1))
        # cortar en la siguiente etiqueta del bloque de info («The Gallerist TMDB ★ …»)
        value = re.split(r"\s+(?:TMDB|IMDb|G[eé]nero|Audio|Calidad|Director|Elenco|Reparto|Pa[ií]s|Duraci[oó]n|Año|Idioma)\b|★", value, maxsplit=1)[0]
        value = value.strip(" -·|:")
        if 1 < len(value) <= 80:
            return value
    return None


def _extract_duration(page_text: str) -> str | None:
    match = re.search(r"\b(\d{1,2}\s*h(?:\s*\d{1,2}\s*m(?:in)?)?|\d{1,3}\s*min)\b", page_text, re.I)
    if not match:
        return None
    return re.sub(r"\s+", " ", match.group(1)).strip()


def _extract_ratings(soup: BeautifulSoup, selectors: list[str]) -> list[Rating]:
    ratings: list[Rating] = []
    seen: set[str] = set()
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            text = clean_text(el.get_text(" ", strip=True))
            if not text or text in seen:
                continue
            seen.add(text)
            hint = " ".join(el.get("class", [])) + " " + text
            default_source = "imdb" if "imdb" in hint.lower() else "tmdb" if "tmdb" in hint.lower() else "site"
            for rating in parse_ratings(text, default_source=default_source):
                key = (rating.source, rating.normalized)
                if all((r.source, r.normalized) != key for r in ratings):
                    ratings.append(rating)
    return ratings


def _in_chrome(el) -> bool:
    """¿El elemento está dentro de menú, cabecera, pie o barra lateral?"""
    for parent in el.parents:
        name = getattr(parent, "name", None)
        if name in ("nav", "header", "footer"):
            return True
        classes = parent.get("class") if hasattr(parent, "get") else None
        if classes and re.search(r"\b(menu|navbar|footer|sidebar|breadcrumb)\b", " ".join(classes), re.I):
            return True
    return False


def _extract_genres(soup: BeautifulSoup, selectors: list[str], line_selectors: list[str], page_text: str) -> list[str]:
    raw: list[str] = []
    for selector in selectors:
        try:
            for el in soup.select(selector):
                if _in_chrome(el):
                    continue
                value = clean_text(el.get_text(" ", strip=True))
                if value:
                    raw.append(value)
        except Exception:
            continue
    for selector in line_selectors:
        try:
            for el in soup.select(selector):
                text = re.sub(r"^g[eé]nero\s*[:\-]?", "", clean_text(el.get_text(" ", strip=True)), flags=re.I)
                raw.extend(part for part in re.split(r"[,/|]", text) if part.strip())
        except Exception:
            continue
    if not raw:
        match = re.search(
            r"g[eé]neros?\s*[:\-]\s*(.+?)(?:\s+(?:actores|director|pa[ií]s|producci[oó]n|año|duraci[oó]n|sinopsis|reparto|escritor|calificaci[oó]n)\b|$)",
            page_text,
            re.I,
        )
        if match:
            raw.extend(part for part in re.split(r"[,/|]", match.group(1)) if part.strip())
    return normalize_genres(raw)[:8]


def _extract_poster(soup: BeautifulSoup, selectors: list[str], base: str) -> str | None:
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            if el.name == "meta":
                value = el.get("content")
            else:
                value = next((el.get(attr) for attr in _IMG_ATTRS if el.get(attr)), None)
            url = _abs(base, value)
            if not url or re.search(r"(?:logo|icon|avatar|bandera|flag|placeholder)", url, re.I):
                continue
            return url
    return None


def _classify_video(url: str, context: str = "") -> str:
    """Devuelve trailer | embed | stream."""
    low = url.lower()
    host = urlparse(url).netloc.lower()
    trailer_hint = bool(re.search(r"trailer|tr[aá]iler|teaser", low + " " + context, re.I))
    if re.search(r"\.(?:mp4|webm)(?:[?#]|$)", low):
        return "trailer" if trailer_hint else "stream"
    if re.search(r"\.(?:m3u8|mpd)(?:[?#]|$)", low):
        return "stream"
    if any(h in host for h in _EMBED_HOSTS):
        return "trailer" if trailer_hint else "embed"
    return "trailer" if trailer_hint else "embed"


def _extract_videos(soup: BeautifulSoup, selectors: list[str], html: str, base: str, title: str) -> list[VideoRef]:
    candidates: list[tuple[str, str]] = []  # (url, contexto)
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            context = clean_text((el.get("title") or "") + " " + el.get_text(" ", strip=True))[:120]
            values: list[str] = []
            for attr in ("src", "data-video", "data-url", "data-embed", "data-src", "data-player", "href"):
                value = el.get(attr)
                if isinstance(value, str) and value:
                    values.append(value)
            if el.name == "source" and el.get("src"):
                values.append(el["src"])
            for value in values:
                url = _abs(base, value)
                if url and "/" in url and not re.search(r"\.(?:jpg|jpeg|png|gif|webp|css|js)(?:[?#]|$)", url, re.I):
                    candidates.append((url, context + " " + title))
    for match in _VIDEO_URL_RE.finditer(html or ""):
        candidates.append((match.group(0), title))

    videos: list[VideoRef] = []
    seen: set[str] = set()
    for url, context in candidates:
        if url in seen:
            continue
        host = urlparse(url).netloc.lower()
        if any(ad in host for ad in _AD_HOSTS):
            continue
        seen.add(url)
        kind = _classify_video(url, context)
        videos.append(VideoRef(url=url, kind=kind, host=host))  # type: ignore[arg-type]
        if len(videos) >= 12:
            break
    return videos


def _count_links(soup: BeautifulSoup, selectors: list[str]) -> int:
    seen: set[str] = set()
    for selector in selectors:
        try:
            elements = soup.select(selector)
        except Exception:
            continue
        for el in elements:
            href = el.get("href") if el.name == "a" else None
            key = href or clean_text(el.get_text(" ", strip=True))
            if key:
                seen.add(key)
    return len(seen)


def parse_detail(html: str, url: str, source: SourceConfig, section: str | None = None) -> ParsedDetail | None:
    """Parsea la ficha de una película/serie/anime.

    La clasificación final (movie/series/anime) la decide ``classify.classify``
    en el pipeline, usando la sección de origen como pista principal.
    """
    soup = make_soup(html)
    main = soup.select_one(".dtsingle, article, main") or soup
    page_text = clean_text(main.get_text(" ", strip=True))[:60000]
    sel = source.selectors

    title = _first_text(soup, sel.title) or ""
    title = normalize_title(title) or normalize_title(_first_text(soup, ["meta[property='og:title']", "title"]) or "")
    if not title:
        return None

    year = parse_year(
        _first_text(soup, ["[class*='year']", "[class*='Year']", "[class*='date']"]),
        title,
        _first_text(soup, ["meta[property='og:title']"]),
    )
    original_title = _extract_original_title(soup, page_text)
    duration = _extract_duration(page_text)
    synopsis = _extract_synopsis(soup, sel.synopsis, title)
    ratings = _extract_ratings(soup, sel.rating)
    genres = _extract_genres(soup, sel.genres, sel.genre_line, page_text)
    poster = _extract_poster(soup, sel.poster, url)
    videos = _extract_videos(soup, sel.video, html, url, title)
    seasons = _count_links(soup, sel.season_links) or None
    episodes = _count_links(soup, sel.episode_links) or None
    if seasons is None:
        season_numbers = {int(n) for n in re.findall(r"temporada\s*(\d{1,2})", page_text, re.I)}
        season_numbers.discard(0)
        if season_numbers:
            seasons = len(season_numbers)

    return ParsedDetail(
        url=url,
        title=title,
        original_title=original_title,
        synopsis=synopsis,
        ratings=ratings,
        genres=genres,
        year=year,
        duration=duration,
        poster_url=poster,
        seasons=seasons,
        episodes=episodes,
        videos=videos,
    )
