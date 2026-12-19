"""Renderizado opcional con Playwright e interceptación de peticiones de video."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field

log = logging.getLogger("catalog.render")

MEDIA_RE = re.compile(r"\.(?:mp4|m3u8|mpd|webm|mkv|avi|mov)(?:[?#]|$)", re.I)


class RenderUnavailable(RuntimeError):
    """Playwright no está instalado o no hay navegador disponible."""


@dataclass
class RenderResult:
    url: str
    html: str
    media_urls: list[str] = field(default_factory=list)


class Renderer:
    """Renderiza páginas dinámicas y captura URLs de media de la red.

    Requiere ``playwright`` y el navegador Chromium:
        pip install playwright && python -m playwright install chromium
    Si no está disponible, el pipeline continúa con HTML estático.
    """

    def __init__(self, headless: bool = True, user_agent: str | None = None):
        self.headless = headless
        self.user_agent = user_agent
        self._playwright = None
        self._browser = None

    # --------------------------------------------------------------- lifecycle
    def start(self) -> None:
        if self._browser is not None:
            return
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:  # pragma: no cover - depende del entorno
            raise RenderUnavailable("playwright no está instalado (pip install playwright)") from exc
        self._playwright = sync_playwright().start()
        try:
            self._browser = self._playwright.chromium.launch(headless=self.headless)
        except Exception as exc:  # pragma: no cover - navegador no instalado
            self._playwright.stop()
            self._playwright = None
            raise RenderUnavailable(f"No se pudo iniciar Chromium: {exc}") from exc
        log.info("Playwright/Chromium iniciado (headless=%s)", self.headless)

    def close(self) -> None:
        if self._browser is not None:
            try:
                self._browser.close()
            finally:
                self._browser = None
        if self._playwright is not None:
            try:
                self._playwright.stop()
            finally:
                self._playwright = None

    def __enter__(self) -> "Renderer":
        self.start()
        return self

    def __exit__(self, *exc) -> None:
        self.close()

    # -------------------------------------------------------------------- main
    def fetch(self, url: str, wait_ms: int = 2500, timeout_ms: int = 30000) -> RenderResult:
        """Carga la URL, espera JS y devuelve HTML + URLs de media interceptadas."""
        self.start()
        assert self._browser is not None
        context = self._browser.new_context(
            user_agent=self.user_agent,
            viewport={"width": 1366, "height": 900},
        )
        page = context.new_page()
        media: list[str] = []
        seen: set[str] = set()

        def on_request(request) -> None:
            target = request.url
            if MEDIA_RE.search(target) and target not in seen:
                seen.add(target)
                media.append(target)

        page.on("request", on_request)
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            page.wait_for_timeout(wait_ms)
            html = page.content()
        finally:
            page.close()
            context.close()
        return RenderResult(url=url, html=html, media_urls=media)
