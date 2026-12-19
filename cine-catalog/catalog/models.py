"""Modelos de datos del catálogo unificado (Pydantic v2)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field


ContentType = Literal["movie", "series", "anime"]
VideoKind = Literal["trailer", "embed", "stream"]


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class VideoRef(BaseModel):
    """Trailer, embed o stream detectado en la ficha."""

    url: str
    kind: VideoKind
    host: str = ""
    verified: bool = False
    status: int | None = None
    downloaded: str | None = None
    note: str | None = None


class Rating(BaseModel):
    """Calificación normalizada a escala 0-10."""

    source: str = "site"          # imdb | tmdb | site
    value: float
    scale: float = 10.0
    normalized: float = Field(ge=0, le=10)


class TitleRecord(BaseModel):
    """Ficha unificada de película, serie o anime."""

    id: str
    canonical_key: str
    title: str
    original_title: str | None = None
    title_es: str | None = None
    type: ContentType
    genres: list[str] = Field(default_factory=list)
    year: int | None = None
    synopsis: str | None = None
    ratings: list[Rating] = Field(default_factory=list)
    poster_url: str | None = None
    poster_path: str | None = None
    source_url: str
    source_domain: str
    source_id: str
    language: str = "es"
    duration: str | None = None
    seasons: int | None = None
    episodes: int | None = None
    videos: list[VideoRef] = Field(default_factory=list)
    # --- marcadores de colección y videos desglosados -----------------------
    is_estreno: bool = False
    collection: str = ""          # p. ej. "estrenos"
    trailer_url: str | None = None
    video_sources: list[str] = Field(default_factory=list)
    local_video_path: str | None = None
    scraped_at: datetime = Field(default_factory=_utcnow)

    @property
    def best_rating(self) -> float | None:
        if not self.ratings:
            return None
        return max(r.normalized for r in self.ratings)


class CatalogExport(BaseModel):
    """Documento exportado por colección."""

    generated_at: datetime = Field(default_factory=_utcnow)
    collection: str
    count: int
    items: list[TitleRecord]


class SourceStats(BaseModel):
    source_id: str
    source_name: str
    sections_ok: int = 0
    sections_failed: int = 0
    discovered: int = 0
    parsed: int = 0
    movies: int = 0
    series: int = 0
    anime: int = 0
    duplicates: int = 0
    failed: int = 0
    posters_downloaded: int = 0
    videos_found: int = 0
    videos_verified: int = 0
    videos_failed: int = 0
    errors: list[str] = Field(default_factory=list)


class RunReport(BaseModel):
    """Reporte final de una ejecución del pipeline."""

    started_at: datetime
    finished_at: datetime | None = None
    duration_seconds: float = 0
    sources: list[SourceStats] = Field(default_factory=list)
    totals: dict[str, int] = Field(default_factory=dict)
    output_dir: str = ""

    def merge_totals(self) -> None:
        totals: dict[str, int] = {}
        for s in self.sources:
            for key, value in s.model_dump().items():
                if isinstance(value, int):
                    totals[key] = totals.get(key, 0) + value
        totals.pop("source_id", None)
        totals.pop("source_name", None)
        self.totals = totals
