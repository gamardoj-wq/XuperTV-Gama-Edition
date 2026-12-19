"""Descarga y almacenamiento de assets (pósteres, tráilers) con hash."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path
from urllib.parse import urlparse

from .fetch import Fetcher

log = logging.getLogger("catalog.assets")

POSTER_MAX_BYTES = 15 * 1024 * 1024
VIDEO_MAX_BYTES = 120 * 1024 * 1024
_EXT_BY_TYPE = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
}


def url_hash(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()[:20]


class AssetStore:
    """Guarda assets en disco con nombre normalizado por hash de la URL."""

    def __init__(self, root: Path):
        self.root = Path(root)
        self.posters = self.root / "posters"
        self.videos = self.root / "videos"

    def _ext(self, url: str, content_type: str = "") -> str:
        suffix = Path(urlparse(url).path).suffix.lower()
        if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm"}:
            return ".jpg" if suffix == ".jpeg" else suffix
        for key, ext in _EXT_BY_TYPE.items():
            if content_type.startswith(key):
                return ext
        return ".bin"

    def download_poster(self, fetcher: Fetcher, url: str, subdir: str = "") -> str | None:
        """Descarga el póster y devuelve la ruta relativa (posters/xxxx.jpg)."""
        if not url or not url.lower().startswith(("http://", "https://")):
            return None
        folder = self.posters / subdir if subdir else self.posters
        dest = folder / (url_hash(url) + self._ext(url))
        if dest.exists() and dest.stat().st_size > 0:
            return dest.relative_to(self.root).as_posix()
        ok, note = fetcher.download(url, dest, max_bytes=POSTER_MAX_BYTES, timeout=45)
        if not ok:
            log.warning("póster no descargado (%s): %s", url[:90], note)
            return None
        return dest.relative_to(self.root).as_posix()

    def download_video(self, fetcher: Fetcher, url: str) -> str | None:
        """Descarga un tráiler directo (mp4/webm) con límite de tamaño."""
        if not url or not url.lower().startswith(("http://", "https://")):
            return None
        if not url.lower().split("?")[0].endswith((".mp4", ".webm")):
            return None  # m3u8/embeds no son archivos descargables directamente
        dest = self.videos / (url_hash(url) + self._ext(url))
        if dest.exists() and dest.stat().st_size > 0:
            return dest.relative_to(self.root).as_posix()
        ok, note = fetcher.download(url, dest, max_bytes=VIDEO_MAX_BYTES, timeout=120)
        if not ok:
            log.warning("video no descargado (%s): %s", url[:90], note)
            return None
        return dest.relative_to(self.root).as_posix()
