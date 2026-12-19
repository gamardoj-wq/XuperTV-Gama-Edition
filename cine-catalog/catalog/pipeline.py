"""Orquestación: fuentes → fichas → normalización → clasificación → almacenamiento."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from .assets import AssetStore
from .classify import classify
from .config import Settings, SourceConfig
from .fetch import Fetcher
from .models import RunReport, SourceStats, TitleRecord, VideoRef
from .normalize import canonical_key, record_id
from .parse import _classify_video, discover_items, parse_detail
from .render import Renderer, RenderUnavailable
from .report import render_console, write_reports
from .store import CatalogStore

log = logging.getLogger("catalog.pipeline")

TYPE_FIELD = {"movie": "movies", "series": "series", "anime": "anime"}
_JS_MARKERS = ("enable javascript", "just a moment", "cf-chl", "challenge-platform", "__next_data__")


@dataclass
class PipelineOptions:
    out_dir: Path
    db_path: Path
    download_assets: bool | None = None
    download_videos: bool = False
    verify_videos: bool | None = None
    render_mode: str | None = None       # auto | always | never
    limit: int | None = None             # ítems por sección
    source_ids: list[str] | None = None
    dry_run: bool = False


class CatalogPipeline:
    """Ejecuta la catalogación completa y devuelve un :class:`RunReport`."""

    def __init__(self, settings: Settings, options: PipelineOptions):
        self.settings = settings
        self.options = options
        self.assets = AssetStore(Path(options.out_dir) / "assets")

    # ------------------------------------------------------------------ run
    def run(self) -> RunReport:
        started = datetime.now(timezone.utc)
        report = RunReport(started_at=started, output_dir=str(self.options.out_dir))
        store = CatalogStore(self.options.db_path)
        try:
            sources = self.settings.enabled()
            if self.options.source_ids:
                wanted = {s.lower() for s in self.options.source_ids}
                sources = [s for s in sources if s.id.lower() in wanted]
            if not sources:
                log.warning("No hay fuentes habilitadas que coincidan.")
            for source in sources:
                log.info("=== Fuente %s (%s) ===", source.name, source.base_url)
                stats = self._run_source(source, store)
                report.sources.append(stats)
            counts = store.export_json(Path(self.options.out_dir) / "catalog")
            log.info("Exportación final: %s", counts)
        finally:
            store.close()
        finished = datetime.now(timezone.utc)
        report.finished_at = finished
        report.duration_seconds = round((finished - started).total_seconds(), 1)
        report.merge_totals()
        json_path, md_path = write_reports(report, Path(self.options.out_dir))
        log.info("Reportes: %s · %s", json_path, md_path)
        print(render_console(report))
        return report

    # -------------------------------------------------------------- source
    def _run_source(self, source: SourceConfig, store: CatalogStore) -> SourceStats:
        stats = SourceStats(source_id=source.id, source_name=source.name)
        fetcher = Fetcher(source)
        renderer: Renderer | None = None
        mode = (self.options.render_mode or source.render_mode or "auto").lower()
        if mode != "never":
            renderer = Renderer(user_agent=(source.user_agents or [None])[0])
            try:
                renderer.start()
            except RenderUnavailable as exc:
                log.info("[%s] Render JS no disponible: %s", source.id, exc)
                renderer = None
        try:
            for kind in ("movies", "series", "anime"):
                for section_url in source.section_urls(kind):
                    self._run_section(source, kind, section_url, fetcher, renderer, store, stats)
        finally:
            fetcher.close()
            if renderer is not None:
                renderer.close()
        return stats

    def _run_section(
        self,
        source: SourceConfig,
        kind: str,
        section_url: str,
        fetcher: Fetcher,
        renderer: Renderer | None,
        store: CatalogStore,
        stats: SourceStats,
    ) -> None:
        try:
            html, _ = self._fetch_page(section_url, source, fetcher, renderer)
            items = discover_items(html, section_url, source, kind)
            # si la sección es de series, prioriza enlaces de series
            if kind == "series":
                pattern = source.item_url_patterns.get("series")
                if pattern:
                    rx = re.compile(pattern, re.I)
                    preferred = [u for u in items if rx.search(urlparse(u).path)]
                    items = preferred or items
            stats.discovered += len(items)
            stats.sections_ok += 1
            log.info("[%s] sección %s %s: %d ítems", source.id, kind, section_url, len(items))
        except Exception as exc:
            stats.sections_failed += 1
            stats.errors.append(f"sección {section_url}: {exc}")
            log.warning("[%s] sección fallida %s: %s", source.id, section_url, exc)
            return

        limit = self.options.limit or source.max_items_per_section
        for item_url in items[:limit]:
            try:
                self._process_item(source, kind, item_url, fetcher, renderer, store, stats)
            except Exception as exc:
                stats.failed += 1
                stats.errors.append(f"ítem {item_url}: {exc}")
                log.warning("[%s] ítem fallido %s: %s", source.id, item_url, exc)

    # --------------------------------------------------------------- item
    def _process_item(
        self,
        source: SourceConfig,
        kind: str,
        item_url: str,
        fetcher: Fetcher,
        renderer: Renderer | None,
        store: CatalogStore,
        stats: SourceStats,
    ) -> None:
        html, media_urls = self._fetch_page(item_url, source, fetcher, renderer, want_videos=True)
        parsed = parse_detail(html, item_url, source, section=kind)
        if not parsed or not parsed.title:
            stats.failed += 1
            stats.errors.append(f"sin título: {item_url}")
            return

        content_type = classify(
            section=kind,
            url=item_url,
            title=parsed.title,
            genres=parsed.genres,
            has_seasons=bool(parsed.seasons),
            has_episodes=bool(parsed.episodes),
        )
        key = canonical_key(parsed.title, parsed.year, content_type)
        if store.exists(key):
            stats.duplicates += 1
            log.debug("[%s] duplicado omitido: %s", source.id, key)
            return

        videos = list(parsed.videos)
        seen = {v.url for v in videos}
        for media_url in media_urls:
            if media_url not in seen:
                seen.add(media_url)
                videos.append(VideoRef(url=media_url, kind=_classify_video(media_url, parsed.title), host=urlparse(media_url).netloc.lower()))  # type: ignore[arg-type]

        record = TitleRecord(
            id=record_id(key),
            canonical_key=key,
            title=parsed.title,
            original_title=parsed.original_title,
            title_es=parsed.title,
            type=content_type,  # type: ignore[arg-type]
            genres=parsed.genres,
            year=parsed.year,
            synopsis=parsed.synopsis,
            ratings=parsed.ratings,
            poster_url=parsed.poster_url,
            source_url=item_url,
            source_domain=urlparse(source.base_url).netloc,
            source_id=source.id,
            language="es",
            duration=parsed.duration,
            seasons=parsed.seasons,
            episodes=parsed.episodes,
            videos=videos,
        )

        download_assets = self.options.download_assets if self.options.download_assets is not None else source.download_assets
        verify_videos = self.options.verify_videos if self.options.verify_videos is not None else source.verify_videos

        if download_assets and record.poster_url:
            record.poster_path = self.assets.download_poster(fetcher, record.poster_url)
            if record.poster_path:
                stats.posters_downloaded += 1

        if verify_videos:
            for video in record.videos[:10]:
                status, note = fetcher.verify(video.url)
                video.status = status
                video.verified = bool(status and status < 400)
                video.note = note[:160] if note else None
                stats.videos_found += 1
                if video.verified:
                    stats.videos_verified += 1
                else:
                    stats.videos_failed += 1
                if self.options.download_videos and video.verified and video.kind == "trailer":
                    video.downloaded = self.assets.download_video(fetcher, video.url)

        if self.options.dry_run:
            log.info("[dry-run] %s (%s) %s", record.title, record.type, record.source_url)
            stats.parsed += 1
            setattr(stats, TYPE_FIELD[content_type], getattr(stats, TYPE_FIELD[content_type]) + 1)
            return

        inserted = store.upsert(record)
        if inserted:
            stats.parsed += 1
            setattr(stats, TYPE_FIELD[content_type], getattr(stats, TYPE_FIELD[content_type]) + 1)
            log.info("[%s] + %s [%s]", source.id, record.title, record.type)
        else:
            stats.duplicates += 1

    # -------------------------------------------------------------- fetch
    def _fetch_page(
        self,
        url: str,
        source: SourceConfig,
        fetcher: Fetcher,
        renderer: Renderer | None,
        want_videos: bool = False,
    ) -> tuple[str, list[str]]:
        """HTML de la página (estático o renderizado) + URLs de media interceptadas."""
        return fetch_page(url, source, fetcher, renderer, self.options.render_mode, want_videos)


def needs_js(html: str, want_videos: bool = False) -> bool:
    low = (html or "").lower()
    if len(low) < 2000:
        return True
    if any(marker in low for marker in _JS_MARKERS):
        return True
    if want_videos and not any(token in low for token in ("<video", "<iframe", ".mp4", ".m3u8")):
        return True
    return False


def fetch_page(
    url: str,
    source: SourceConfig,
    fetcher: Fetcher,
    renderer: Renderer | None,
    render_mode: str | None,
    want_videos: bool = False,
) -> tuple[str, list[str]]:
    """Descarga una página; si hace falta y hay Playwright, la renderiza."""
    mode = (render_mode or source.render_mode or "auto").lower()
    static_html = ""
    if mode != "always":
        static_html = fetcher.get(url).text
        if mode == "never" or not needs_js(static_html, want_videos):
            return static_html, []
    if renderer is None:
        if mode == "always":
            log.warning("Render forzado pero Playwright no está disponible: %s", url)
        return static_html or fetcher.get(url).text, []
    try:
        result = renderer.fetch(url)
        return result.html or static_html, result.media_urls
    except Exception as exc:
        log.warning("Render JS falló (%s): %s", url, exc)
        return static_html or fetcher.get(url).text, []
