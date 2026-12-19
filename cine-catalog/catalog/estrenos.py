"""Scraper paginado de la sección Estrenos con checkpoint y reanudación.

Recorre las páginas de `release/<año>/page/N`, entra a cada ficha, extrae
metadatos, sinopsis, calificaciones, póster y videos, y los carga en la
colección `estrenos` de la base SQLite única (sin duplicar registros).
"""

from __future__ import annotations

import json
import logging
import random
import shutil
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from .assets import AssetStore
from .classify import classify
from .config import EstrenosConfig, Settings, SourceConfig
from .fetch import FetchError, Fetcher
from .models import TitleRecord, VideoRef
from .normalize import canonical_key, record_id
from .parse import _classify_video, parse_detail
from .pipeline import fetch_page
from .render import Renderer, RenderUnavailable
from .releases import ReleaseCard, parse_release_page
from .store import CatalogStore

log = logging.getLogger("catalog.estrenos")

STATE_VERSION = 1


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class EstrenosOptions:
    out_dir: Path
    db_path: Path
    state_path: Path
    start_page: int = 1
    end_page: int | None = None
    download_assets: bool = True
    download_videos: bool = False
    verify_videos: bool = True
    render_mode: str | None = None
    limit_per_page: int | None = None
    force: bool = False
    publish_dir: Path | None = None


@dataclass
class EstrenosReport:
    started_at: datetime
    finished_at: datetime | None = None
    duration_seconds: float = 0
    pages_processed: int = 0
    pages_skipped: int = 0
    pages_failed: int = 0
    titles_found: int = 0
    extracted: int = 0
    posters_downloaded: int = 0
    duplicates: int = 0
    failed: int = 0
    videos_found: int = 0
    videos_ok: int = 0
    trailers_downloaded: int = 0
    published_to: str = ""
    error_urls: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        data = self.__dict__.copy()
        data["started_at"] = self.started_at.isoformat()
        data["finished_at"] = self.finished_at.isoformat() if self.finished_at else None
        return data


class EstrenosScraper:
    """Recorre las 42 páginas de estrenos con checkpoint por página."""

    def __init__(self, settings: Settings, options: EstrenosOptions):
        if not settings.estrenos:
            raise ValueError("Falta la sección `estrenos` en config/sources.yaml")
        self.settings = settings
        self.cfg: EstrenosConfig = settings.estrenos
        self.options = options
        source = settings.get(self.cfg.source_id)
        if source is None:
            raise ValueError(f"No existe la fuente {self.cfg.source_id!r} para estrenos")
        self.source: SourceConfig = source
        self.fetcher = Fetcher(self.source)
        self.store = CatalogStore(options.db_path)
        self.assets = AssetStore(options.out_dir / "assets")
        self.state = self._load_state()
        self.renderer: Renderer | None = None
        self._render_unavailable = False

    # ----------------------------------------------------------------- state
    def _load_state(self) -> dict:
        try:
            data = json.loads(self.options.state_path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("pages"), dict):
                return data
        except (OSError, ValueError):
            pass
        return {"version": STATE_VERSION, "release_url": self.cfg.section_url(), "max_pages": self.cfg.max_pages, "pages": {}}

    def _save_state(self) -> None:
        self.state["updated_at"] = _now_iso()
        self.options.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.options.state_path.write_text(json.dumps(self.state, ensure_ascii=False, indent=2), encoding="utf-8")

    # --------------------------------------------------------------- render
    def _get_renderer(self) -> Renderer | None:
        mode = (self.options.render_mode or self.source.render_mode or "auto").lower()
        if mode == "never" or self._render_unavailable:
            return None
        if self.renderer is None:
            renderer = Renderer(user_agent=(self.source.user_agents or [None])[0])
            try:
                renderer.start()
                self.renderer = renderer
            except RenderUnavailable as exc:
                log.info("Render JS no disponible: %s", exc)
                self._render_unavailable = True
                return None
        return self.renderer

    def _pause(self) -> None:
        delay = random.uniform(self.cfg.min_pause, self.cfg.max_pause)
        log.debug("pausa entre páginas: %.1fs", delay)
        time.sleep(delay)

    # ------------------------------------------------------------------ run
    def run(self) -> EstrenosReport:
        report = EstrenosReport(started_at=datetime.now(timezone.utc))
        start = max(1, self.options.start_page)
        end = self.options.end_page or self.cfg.max_pages
        discovered_max: int | None = None
        try:
            for page in range(start, end + 1):
                if discovered_max is not None and page > discovered_max:
                    log.info("Página %s fuera del máximo detectado (%s). Fin.", page, discovered_max)
                    break
                page_key = str(page)
                info = self.state["pages"].get(page_key) or {}
                if info.get("status") == "done" and not self.options.force:
                    report.pages_skipped += 1
                    log.info("Página %s ya procesada (checkpoint); se omite.", page)
                    continue
                if report.pages_processed or report.pages_skipped:
                    self._pause()
                url = self.cfg.page_url(page)
                try:
                    html, _ = fetch_page(url, self.source, self.fetcher, self._get_renderer(), self.options.render_mode)
                except FetchError as exc:
                    if "404" in str(exc):
                        log.info("Página %s no existe (404). Fin de la sección.", page)
                        self.state["pages"][page_key] = {"status": "missing", "at": _now_iso()}
                        self._save_state()
                        break
                    report.pages_failed += 1
                    report.error_urls.append(url)
                    self.state["pages"][page_key] = {"status": "error", "error": str(exc)[:300], "at": _now_iso()}
                    self._save_state()
                    log.warning("Página %s falló: %s", page, exc)
                    continue

                cards, max_page = parse_release_page(html, url, self.cfg.selectors)
                if max_page:
                    discovered_max = max_page
                    self.state["max_pages"] = max_page
                if not cards:
                    log.info("Página %s sin resultados. Fin de la sección.", page)
                    self.state["pages"][page_key] = {"status": "empty", "at": _now_iso()}
                    self._save_state()
                    break

                report.pages_processed += 1
                report.titles_found += len(cards)
                counts = {"saved": 0, "duplicates": 0, "failed": 0}
                selected = cards[: self.options.limit_per_page] if self.options.limit_per_page else cards
                for card in selected:
                    try:
                        outcome = self._process_card(card, report)
                        counts[outcome] += 1
                    except Exception as exc:  # un ítem no detiene el lote
                        counts["failed"] += 1
                        report.failed += 1
                        report.error_urls.append(card.url)
                        log.warning("Ficha fallida %s: %s", card.url, exc)
                self.state["pages"][page_key] = {
                    "status": "done",
                    "items": len(cards),
                    "processed": len(selected),
                    **counts,
                    "at": _now_iso(),
                }
                self._save_state()
                log.info(
                    "Página %s/%s: %d tarjetas · %d guardadas · %d duplicadas · %d fallidas",
                    page, discovered_max or end, len(cards), counts["saved"], counts["duplicates"], counts["failed"],
                )
            self._export_and_publish(report)
        finally:
            self.fetcher.close()
            if self.renderer is not None:
                self.renderer.close()
            self.store.close()

        finished = datetime.now(timezone.utc)
        report.finished_at = finished
        report.duration_seconds = round((finished - report.started_at).total_seconds(), 1)
        self._write_report(report)
        return report

    # ----------------------------------------------------------------- item
    def _process_card(self, card: ReleaseCard, report: EstrenosReport) -> str:
        html, media_urls = fetch_page(
            card.url, self.source, self.fetcher, self._get_renderer(), self.options.render_mode, want_videos=True
        )
        parsed = parse_detail(html, card.url, self.source, section=None)
        if not parsed or not parsed.title:
            return "failed"

        # completar con lo que ya traía la tarjeta del listado
        if not parsed.year and card.year:
            parsed.year = card.year
        if not parsed.synopsis and card.synopsis:
            parsed.synopsis = card.synopsis
        if not parsed.poster_url and card.poster_url:
            parsed.poster_url = card.poster_url

        content_type = classify(
            url=card.url,
            title=parsed.title,
            genres=parsed.genres,
            has_seasons=bool(parsed.seasons),
            has_episodes=bool(parsed.episodes),
        )
        key = canonical_key(parsed.title, parsed.year, content_type)
        if self.store.exists(key):
            return "duplicates"

        videos = list(parsed.videos)
        seen = {v.url for v in videos}
        for media_url in media_urls:
            if media_url not in seen:
                seen.add(media_url)
                videos.append(VideoRef(url=media_url, kind=_classify_video(media_url, parsed.title), host=urlparse(media_url).netloc.lower()))  # type: ignore[arg-type]

        trailer_url = next((v.url for v in videos if v.kind == "trailer"), None)
        video_sources = [v.url for v in videos if v.kind != "trailer"]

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
            source_url=card.url,
            source_domain=urlparse(self.source.base_url).netloc,
            source_id=self.source.id,
            language="es",
            duration=parsed.duration,
            seasons=parsed.seasons,
            episodes=parsed.episodes,
            videos=videos,
            is_estreno=True,
            collection="estrenos",
            trailer_url=trailer_url,
            video_sources=video_sources,
        )

        if self.options.download_assets and record.poster_url:
            record.poster_path = self.assets.download_poster(self.fetcher, record.poster_url, subdir="estrenos")
            if record.poster_path:
                report.posters_downloaded += 1

        if self.options.verify_videos:
            for video in record.videos[:10]:
                status, note = self.fetcher.verify(video.url)
                video.status = status
                video.verified = bool(status and status < 400)
                video.note = note[:160] if note else None
                report.videos_found += 1
                if video.verified:
                    report.videos_ok += 1
                if self.options.download_videos and video.verified and video.kind == "trailer":
                    downloaded = self.assets.download_video(self.fetcher, video.url)
                    if downloaded:
                        video.downloaded = downloaded
                        record.local_video_path = downloaded
                        report.trailers_downloaded += 1

        if self.store.upsert(record):
            report.extracted += 1
            log.info("+ %s [%s] %s", record.title, record.type, card.url)
            return "saved"
        return "duplicates"

    # ------------------------------------------------------- export/publish
    def _export_and_publish(self, report: EstrenosReport) -> None:
        counts = self.store.export_json(self.options.out_dir / "catalog")
        log.info("Catálogo exportado: %s", counts)
        if not self.options.publish_dir:
            return
        target = Path(self.options.publish_dir)
        target.mkdir(parents=True, exist_ok=True)
        source_json = self.options.out_dir / "catalog" / "estrenos.json"
        shutil.copyfile(source_json, target / "estrenos.json")
        posters_src = self.options.out_dir / "assets" / "posters" / "estrenos"
        if posters_src.exists():
            shutil.copytree(posters_src, target / "posters" / "estrenos", dirs_exist_ok=True)
        videos_src = self.options.out_dir / "assets" / "videos"
        if videos_src.exists():
            shutil.copytree(videos_src, target / "videos", dirs_exist_ok=True)
        report.published_to = str(target)
        log.info("Catálogo y assets publicados en %s", target)

    # --------------------------------------------------------------- report
    def _write_report(self, report: EstrenosReport) -> None:
        reports = self.options.out_dir / "reports"
        reports.mkdir(parents=True, exist_ok=True)
        stamp = report.started_at.strftime("%Y%m%d-%H%M%S")
        payload = report.as_dict()
        (reports / f"estrenos-{stamp}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        lines = [
            "# Reporte Estrenos",
            "",
            f"- Inicio: {payload['started_at']}",
            f"- Duración: {report.duration_seconds} s",
            f"- Páginas procesadas: {report.pages_processed} · omitidas por checkpoint: {report.pages_skipped} · fallidas: {report.pages_failed}",
            f"- Títulos encontrados: {report.titles_found}",
            f"- Extraídos: {report.extracted} · duplicados: {report.duplicates} · fallidos: {report.failed}",
            f"- Pósteres descargados: {report.posters_downloaded}",
            f"- Videos detectados: {report.videos_found} · responden: {report.videos_ok} · tráileres descargados: {report.trailers_downloaded}",
            f"- Publicado en: {report.published_to or '—'}",
        ]
        if report.error_urls:
            lines.append("")
            lines.append("## URLs con error")
            lines.extend(f"- {url}" for url in report.error_urls[:60])
        (reports / f"estrenos-{stamp}.md").write_text("\n".join(lines), encoding="utf-8")

        print("")
        print("=" * 70)
        print(f"REPORTE ESTRENOS · {report.duration_seconds}s")
        print("=" * 70)
        print(f"páginas procesadas : {report.pages_processed}   (omitidas: {report.pages_skipped}, fallidas: {report.pages_failed})")
        print(f"títulos encontrados: {report.titles_found}")
        print(f"extraídos          : {report.extracted}   (duplicados: {report.duplicates}, fallidos: {report.failed})")
        print(f"pósteres           : {report.posters_downloaded}")
        print(f"videos             : {report.videos_found} detectados, {report.videos_ok} responden, {report.trailers_downloaded} tráileres descargados")
        if report.published_to:
            print(f"publicado en       : {report.published_to}")
        if report.error_urls:
            print(f"URLs con error     : {len(report.error_urls)} (ver reporte)")
        print("=" * 70)
