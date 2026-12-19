"""Normalización de títulos, calificaciones, géneros, años y claves canónicas."""

from __future__ import annotations

import hashlib
import html
import re
import unicodedata

from .models import Rating


_WS_RE = re.compile(r"\s+")
_TAG_RE = re.compile(r"<[^>]+>")
_YEAR_RE = re.compile(r"(?:^|[^\d])((?:19|20)\d{2})(?:[^\d]|$)")
_RATING_PATTERNS = [
    # 8.9/10 · 4.5/5 · 87/100
    re.compile(r"(?P<value>\d{1,3}(?:[.,]\d{1,2})?)\s*/\s*(?P<scale>10|5|100)\b"),
    # 87 %
    re.compile(r"(?P<value>\d{1,3}(?:[.,]\d{1,2})?)\s*%"),
    # IMDb: 8.9 · TMDb 7,2 · Puntuación 6
    re.compile(r"(?P<src>imdb|tmdb|puntuaci[oó]n|rating|score)\s*[:\-]?\s*(?P<value>\d{1,3}(?:[.,]\d{1,2})?)", re.I),
]

_GENRE_MAP = {
    "accion": "Acción",
    "action": "Acción",
    "aventura": "Aventura",
    "adventure": "Aventura",
    "animacion": "Animación",
    "animation": "Animación",
    "anime": "Anime",
    "animacion japonesa": "Anime",
    "belica": "Bélica",
    "war": "Bélica",
    "ciencia ficcion": "Ciencia ficción",
    "science fiction": "Ciencia ficción",
    "sci-fi": "Ciencia ficción",
    "comedia": "Comedia",
    "comedy": "Comedia",
    "crimen": "Crimen",
    "crime": "Crimen",
    "documental": "Documental",
    "documentary": "Documental",
    "drama": "Drama",
    "familia": "Familia",
    "family": "Familia",
    "fantasia": "Fantasía",
    "fantasy": "Fantasía",
    "historia": "Historia",
    "history": "Historia",
    "misterio": "Misterio",
    "mystery": "Misterio",
    "musica": "Música",
    "music": "Música",
    "romance": "Romance",
    "suspense": "Suspense",
    "thriller": "Suspense",
    "terror": "Terror",
    "horror": "Terror",
    "western": "Western",
}


def clean_text(value: str | None) -> str:
    """Limpia HTML, entidades y espacios sobrantes."""
    if not value:
        return ""
    text = html.unescape(_TAG_RE.sub(" ", str(value)))
    return _WS_RE.sub(" ", text).strip()


def strip_accents(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", str(value or ""))
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


def slugify(value: str) -> str:
    """minúsculas, sin acentos, separado por guiones."""
    text = strip_accents(value).lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def normalize_title(value: str | None) -> str:
    """Título limpio y sin sufijos del sitio («... | Cinecalidad»)."""
    text = clean_text(value)
    text = re.split(r"\s+[|·–-]\s+(?:Cinecalidad|Cuevana|Ver\b)", text, maxsplit=1)[0]
    text = re.sub(r"\s*\(\d{4}\)\s*$", "", text).strip()
    return text


def parse_year(*values: str | None) -> int | None:
    for value in values:
        if not value:
            continue
        match = _YEAR_RE.search(clean_text(value))
        if match:
            year = int(match.group(1))
            if 1900 <= year <= 2100:
                return year
    return None


def _to_rating(value: float, scale: float, source: str) -> Rating | None:
    if scale <= 0 or value < 0:
        return None
    normalized = round(value / scale * 10.0, 2)
    if normalized > 10:
        return None
    return Rating(source=source, value=value, scale=scale, normalized=normalized)


def parse_ratings(text: str | None, default_source: str = "site") -> list[Rating]:
    """Extrae calificaciones (IMDb/TMDb/sitio) y las normaliza a 0-10."""
    if not text:
        return []
    clean = clean_text(text)
    found: list[Rating] = []
    seen: set[tuple[str, float]] = set()

    def add(rating: Rating | None) -> None:
        if not rating:
            return
        key = (rating.source, rating.normalized)
        if key in seen:
            return
        seen.add(key)
        found.append(rating)

    for pattern in _RATING_PATTERNS:
        for match in pattern.finditer(clean):
            groups = match.groupdict()
            try:
                value = float(groups["value"].replace(",", "."))
            except (TypeError, ValueError, KeyError):
                continue
            source = default_source
            hint = (groups.get("src") or "").lower()
            if "imdb" in hint:
                source = "imdb"
            elif "tmdb" in hint:
                source = "tmdb"
            if groups.get("scale"):
                add(_to_rating(value, float(groups["scale"]), source))
            elif "%" in match.group(0):
                add(_to_rating(value, 100.0, source))
            else:
                add(_to_rating(value, 10.0, source))
    return found


def normalize_genre(value: str | None) -> str | None:
    text = clean_text(value)
    if not text:
        return None
    key = strip_accents(text).lower().strip()
    if key in _GENRE_MAP:
        return _GENRE_MAP[key]
    # «Anime, Animación» u otros compuestos
    for part in re.split(r"[,/|]", key):
        part = part.strip()
        if part in _GENRE_MAP:
            return _GENRE_MAP[part]
    return text[:1].upper() + text[1:]


def normalize_genres(values: list[str] | None) -> list[str]:
    out: list[str] = []
    for value in values or []:
        genre = normalize_genre(value)
        if genre and genre not in out:
            out.append(genre)
    return out


def canonical_key(title: str, year: int | None, content_type: str) -> str:
    """Clave de deduplicación entre espejos: slug + año + tipo."""
    slug = slugify(title) or "sin-titulo"
    return f"{slug}|{year or ''}|{content_type}"


def record_id(key: str) -> str:
    """Hash corto estable a partir de la clave canónica."""
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]


def merge_preferred(primary: str | None, secondary: str | None) -> str | None:
    """Prefiere el texto más informativo (más largo) sin duplicar."""
    primary = clean_text(primary) or None
    secondary = clean_text(secondary) or None
    if not primary:
        return secondary
    if not secondary:
        return primary
    return primary if len(primary) >= len(secondary) else secondary
