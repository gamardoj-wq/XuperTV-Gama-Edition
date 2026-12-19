"""Cliente HTTP resiliente: timeouts, reintentos, backoff y rotación de UA."""

from __future__ import annotations

import logging
import random
import time
from dataclasses import dataclass
from pathlib import Path

import httpx

from .config import SourceConfig

log = logging.getLogger("catalog.fetch")

RETRY_STATUS = {403, 408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 524}


class FetchError(RuntimeError):
    """Error definitivo tras agotar reintentos."""


@dataclass
class FetchResult:
    url: str
    final_url: str
    status: int
    text: str = ""
    content_type: str = ""


class Fetcher:
    """Cliente por fuente con throttling y backoff exponencial con jitter."""

    def __init__(self, source: SourceConfig):
        self.source = source
        self._last_request_at = 0.0
        kwargs: dict = {
            "timeout": source.timeout,
            "follow_redirects": True,
            "headers": {
                "User-Agent": (source.user_agents or ["XuperCatalog/1.0"])[0],
                **source.headers,
            },
        }
        if source.proxy:
            try:
                kwargs["proxy"] = source.proxy  # httpx >= 0.28
                self._client = httpx.Client(**kwargs)
            except TypeError:  # pragma: no cover - versiones antiguas
                kwargs.pop("proxy")
                kwargs["proxies"] = source.proxy
                self._client = httpx.Client(**kwargs)
        else:
            self._client = httpx.Client(**kwargs)

    # ------------------------------------------------------------------ utils
    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "Fetcher":
        return self

    def __exit__(self, *exc) -> None:
        self.close()

    def _rotate_ua(self) -> None:
        agents = self.source.user_agents
        if agents:
            self._client.headers["User-Agent"] = random.choice(agents)

    def _throttle(self) -> None:
        wait = self.source.min_interval - (time.monotonic() - self._last_request_at)
        if wait > 0:
            time.sleep(wait)
        self._last_request_at = time.monotonic()

    def _backoff(self, attempt: int, retry_after: float | None = None) -> float:
        if retry_after:
            return min(retry_after, self.source.max_backoff)
        delay = self.source.backoff_base ** attempt + random.uniform(0, 0.8)
        return min(delay, self.source.max_backoff)

    # ------------------------------------------------------------------- main
    def get(self, url: str) -> FetchResult:
        """Descarga una URL como texto con reintentos."""
        attempts = max(1, self.source.retries + 1)
        last_error: str = ""
        for attempt in range(attempts):
            self._throttle()
            self._rotate_ua()
            try:
                response = self._client.get(url)
            except httpx.HTTPError as exc:
                last_error = f"{type(exc).__name__}: {exc}"
                log.warning("[%s] error de red en %s (intento %d/%d): %s", self.source.id, url, attempt + 1, attempts, last_error)
            else:
                if response.status_code in RETRY_STATUS and attempt < attempts - 1:
                    retry_after = None
                    try:
                        retry_after = float(response.headers.get("retry-after") or 0) or None
                    except ValueError:
                        retry_after = None
                    delay = self._backoff(attempt, retry_after)
                    log.warning("[%s] HTTP %d en %s; reintento en %.1fs", self.source.id, response.status_code, url, delay)
                    time.sleep(delay)
                    continue
                if response.status_code >= 400:
                    raise FetchError(f"HTTP {response.status_code} en {url}")
                return FetchResult(
                    url=url,
                    final_url=str(response.url),
                    status=response.status_code,
                    text=response.text,
                    content_type=response.headers.get("content-type", ""),
                )
            if attempt < attempts - 1:
                delay = self._backoff(attempt)
                log.info("[%s] reintento %d/%d en %.1fs: %s", self.source.id, attempt + 1, attempts, delay, url)
                time.sleep(delay)
        raise FetchError(f"No se pudo descargar {url}: {last_error or 'sin respuesta'}")

    def verify(self, url: str, timeout: float = 8.0) -> tuple[int | None, str]:
        """Comprueba si un video/embed responde (GET con Range, se corta al recibir).

        Devuelve ``(status, nota)``. No descarga el archivo completo.
        """
        try:
            with self._client.stream(
                "GET",
                url,
                headers={"Range": "bytes=0-1024", "Accept": "*/*"},
                timeout=timeout,
                follow_redirects=True,
            ) as response:
                status = response.status_code
                content_type = response.headers.get("content-type", "")
                # leer un bloque mínimo y cortar
                for _ in response.iter_bytes(chunk_size=512):
                    break
                return status, content_type
        except httpx.HTTPError as exc:
            return None, f"{type(exc).__name__}: {exc}"

    def download(self, url: str, dest: Path, max_bytes: int = 30 * 1024 * 1024, timeout: float = 60.0) -> tuple[bool, str]:
        """Descarga un archivo (póster/tráiler) con límite de tamaño."""
        dest.parent.mkdir(parents=True, exist_ok=True)
        try:
            with self._client.stream("GET", url, timeout=timeout, follow_redirects=True) as response:
                if response.status_code >= 400:
                    return False, f"HTTP {response.status_code}"
                written = 0
                tmp = dest.with_suffix(dest.suffix + ".part")
                with tmp.open("wb") as fh:
                    for chunk in response.iter_bytes(chunk_size=65536):
                        written += len(chunk)
                        if written > max_bytes:
                            fh.close()
                            tmp.unlink(missing_ok=True)
                            return False, f"excede el límite de {max_bytes} bytes"
                        fh.write(chunk)
                tmp.replace(dest)
                return True, f"{written} bytes"
        except (httpx.HTTPError, OSError) as exc:
            return False, f"{type(exc).__name__}: {exc}"
