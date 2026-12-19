"""Clasificación automática Películas / Series / Anime con reglas y heurísticas."""

from __future__ import annotations

import re

from .normalize import strip_accents

ContentType = str  # "movie" | "series" | "anime"

_ANIME_HINTS = (
    "anime",
    "animacion japonesa",
    "japones",
    "japanese",
    "shonen",
    "shoujo",
    "seinen",
    "isekai",
    "manga",
    "otaku",
)
_SERIES_HINTS = (
    "serie",
    "series",
    "temporada",
    "season",
    "tv show",
    "tvshows",
    "miniserie",
    "capitulo",
    "episodio",
)
_ANIME_PATH = re.compile(r"/(?:anime|animes|peliculas-anime|anime-peliculas|animacion-japonesa)(?:/|$)", re.I)
_SERIES_PATH = re.compile(r"/(?:series?|tv-?shows?|temporadas?|ver-serie)(?:/|$)", re.I)
_MOVIE_PATH = re.compile(r"/(?:peliculas?|movies?|film|films?|ver-pelicula)(?:/|$)", re.I)


def _text_has(text: str, hints: tuple[str, ...]) -> bool:
    plain = strip_accents(text).lower()
    return any(h in plain for h in hints)


def classify(
    *,
    section: str | None = None,
    url: str = "",
    title: str = "",
    genres: list[str] | None = None,
    has_seasons: bool = False,
    has_episodes: bool = False,
) -> ContentType:
    """Devuelve ``movie``, ``series`` o ``anime``.

    Prioridad:
    1. Sección explícita del menú (/anime/, /series/, /peliculas/).
    2. Ruta de la URL.
    3. Géneros/etiquetas de la ficha.
    4. Señales de temporadas/episodios (serie) y heurística de título.
    5. Por defecto: película.
    """
    section = (section or "").lower()
    genre_text = " ".join(genres or [])
    haystack = f"{title} {genre_text}"

    # 1. Sección del menú
    if section == "anime":
        return "anime"
    if section == "series":
        # una serie de anime sigue siendo anime
        return "anime" if _text_has(haystack, _ANIME_HINTS) else "series"
    if section == "movies":
        return "anime" if _text_has(haystack, _ANIME_HINTS) else "movie"

    # 2. Ruta
    if _ANIME_PATH.search(url):
        return "anime"
    if _SERIES_PATH.search(url):
        return "anime" if _text_has(haystack, _ANIME_HINTS) else "series"
    if _MOVIE_PATH.search(url):
        return "anime" if _text_has(haystack, _ANIME_HINTS) else "movie"

    # 3. Géneros y etiquetas
    if _text_has(genre_text, _ANIME_HINTS):
        return "anime"
    if has_seasons or has_episodes:
        return "series"
    if _text_has(genre_text, _SERIES_HINTS):
        return "series"

    # 4. Heurística de título
    if _text_has(title, _ANIME_HINTS):
        return "anime"
    if re.search(r"\b(?:T|Temp\.?|Temporada)\s*\d{1,2}\b", title, re.I):
        return "series"

    # 5. Por defecto
    return "movie"
