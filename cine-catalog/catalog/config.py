"""Carga y validación de la configuración de fuentes (config/sources.yaml)."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml


DEFAULT_SELECTORS: dict[str, list[str]] = {
    "title": ["h1"],
    "synopsis": ["article p", "meta[property='og:description']"],
    "rating": ["[class*='rating']", "[class*='imdb']"],
    "poster": ["meta[property='og:image']", "article img[src]"],
    "genres": ["a[href*='/genero/']"],
    "genre_line": [],
    "season_links": ["a[href*='temporada']", "a[href*='season']"],
    "episode_links": ["a[href*='episodio']", "a[href*='episode']"],
    "video": ["video", "video source", "iframe[src]", "[data-video]", "[data-url]"],
}


@dataclass
class Selectors:
    """Selectores CSS por campo, con fallback genérico."""

    title: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["title"]))
    synopsis: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["synopsis"]))
    rating: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["rating"]))
    poster: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["poster"]))
    genres: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["genres"]))
    genre_line: list[str] = field(default_factory=list)
    season_links: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["season_links"]))
    episode_links: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["episode_links"]))
    video: list[str] = field(default_factory=lambda: list(DEFAULT_SELECTORS["video"]))

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> "Selectors":
        data = data or {}
        out = cls()
        for key in DEFAULT_SELECTORS:
            if key in data and data[key]:
                value = data[key]
                setattr(out, key, [value] if isinstance(value, str) else list(value))
        return out


@dataclass
class SourceConfig:
    id: str
    name: str
    base_url: str
    family: str
    enabled: bool
    sections: dict[str, list[str]]
    selectors: Selectors
    item_url_patterns: dict[str, str] = field(default_factory=dict)
    options: dict[str, Any] = field(default_factory=dict)

    # --- opciones heredadas de defaults -------------------------------------
    @property
    def timeout(self) -> float:
        return float(self.options.get("timeout", 30))

    @property
    def retries(self) -> int:
        return int(self.options.get("retries", 3))

    @property
    def backoff_base(self) -> float:
        return float(self.options.get("backoff_base", 1.5))

    @property
    def max_backoff(self) -> float:
        return float(self.options.get("max_backoff", 20))

    @property
    def min_interval(self) -> float:
        return float(self.options.get("min_interval", 0.6))

    @property
    def proxy(self) -> str | None:
        return self.options.get("proxy") or None

    @property
    def render_mode(self) -> str:
        return str(self.options.get("render_mode", "auto"))

    @property
    def max_items_per_section(self) -> int:
        return int(self.options.get("max_items_per_section", 40))

    @property
    def download_assets(self) -> bool:
        return bool(self.options.get("download_assets", True))

    @property
    def verify_videos(self) -> bool:
        return bool(self.options.get("verify_videos", True))

    @property
    def user_agents(self) -> list[str]:
        return list(self.options.get("user_agents") or [])

    @property
    def headers(self) -> dict[str, str]:
        return dict(self.options.get("headers") or {})

    def section_urls(self, kind: str) -> list[str]:
        """URLs absolutas de una sección (movies/series/anime)."""
        out = []
        for path in self.sections.get(kind, []):
            if path.startswith("http://") or path.startswith("https://"):
                out.append(path)
            else:
                out.append(self.base_url.rstrip("/") + "/" + path.lstrip("/"))
        return out


@dataclass
class EstrenosConfig:
    """Configuración de la sección de estrenos paginada."""

    source_id: str
    base_url: str
    release_path: str
    page_url_template: str
    max_pages: int = 42
    selectors: dict[str, Any] = field(default_factory=dict)
    options: dict[str, Any] = field(default_factory=dict)

    def section_url(self) -> str:
        return self.base_url.rstrip("/") + "/" + self.release_path.lstrip("/")

    def page_url(self, page: int) -> str:
        if page <= 1:
            return self.section_url()
        path = self.page_url_template.replace("{page}", str(page))
        return self.base_url.rstrip("/") + "/" + path.lstrip("/")

    @property
    def min_pause(self) -> float:
        return float(self.options.get("min_pause", 1.5))

    @property
    def max_pause(self) -> float:
        return float(self.options.get("max_pause", 3.5))


@dataclass
class Settings:
    sources: list[SourceConfig]
    estrenos: EstrenosConfig | None = None

    @classmethod
    def load(cls, path: str | Path) -> "Settings":
        raw = yaml.safe_load(Path(path).read_text(encoding="utf-8")) or {}
        defaults = dict(raw.get("defaults") or {})
        families = dict(raw.get("families") or {})
        estrenos_raw = dict(raw.get("estrenos") or {})
        estrenos_cfg = None
        if estrenos_raw:
            estrenos_cfg = EstrenosConfig(
                source_id=str(estrenos_raw.get("source_id") or ""),
                base_url=str(estrenos_raw.get("base_url") or "").rstrip("/"),
                release_path=str(estrenos_raw.get("release_path") or "/"),
                page_url_template=str(estrenos_raw.get("page_url_template") or "/page/{page}/"),
                max_pages=int(estrenos_raw.get("max_pages") or 42),
                selectors=dict(estrenos_raw.get("selectors") or {}),
                options={**defaults, **dict(estrenos_raw.get("options") or {})},
            )
        sources: list[SourceConfig] = []
        for entry in raw.get("sources") or []:
            family = families.get(entry.get("family") or "", {}) or {}
            family_selectors = family.get("selectors") or {}
            own_selectors = entry.get("selectors") or {}
            merged_selectors = {**family_selectors, **own_selectors}
            options = {**defaults, **{k: v for k, v in entry.items() if k not in ("id", "name", "base_url", "family", "enabled", "sections", "selectors", "item_url_patterns")}}
            patterns = dict(family.get("item_url_patterns") or {})
            patterns.update(entry.get("item_url_patterns") or {})
            sources.append(
                SourceConfig(
                    id=str(entry.get("id") or "").strip(),
                    name=str(entry.get("name") or entry.get("id") or "").strip(),
                    base_url=str(entry.get("base_url") or "").rstrip("/"),
                    family=str(entry.get("family") or ""),
                    enabled=bool(entry.get("enabled", True)),
                    sections={k: list(v or []) for k, v in (entry.get("sections") or {}).items()},
                    selectors=Selectors.from_dict(merged_selectors),
                    item_url_patterns={k: str(v) for k, v in patterns.items()},
                    options=options,
                )
            )
        return cls(sources=sources, estrenos=estrenos_cfg)

    def get(self, source_id: str) -> SourceConfig | None:
        for src in self.sources:
            if src.id == source_id:
                return src
        return None

    def enabled(self) -> list[SourceConfig]:
        return [s for s in self.sources if s.enabled]
