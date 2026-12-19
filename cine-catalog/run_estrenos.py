#!/usr/bin/env python3
"""CLI del scraper de Estrenos (release/2026, 42 páginas).

Prueba con las páginas 1 y 2:
    python run_estrenos.py --pages 1-2 --limit-per-page 3

Lote completo (reanudable):
    python run_estrenos.py

Publicar en la app:
    python run_estrenos.py --publish "%APPDATA%\\Super TV\\estrenos"
"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from catalog.config import Settings
from catalog.estrenos import EstrenosOptions, EstrenosScraper

ROOT = Path(__file__).resolve().parent


def parse_pages(value: str | None) -> tuple[int, int | None]:
    """'1-2' → (1, 2); '7' → (7, 7); None → (1, None) = todas."""
    if not value:
        return 1, None
    text = value.strip()
    if "-" in text:
        start, end = text.split("-", 1)
        return max(1, int(start)), max(1, int(end))
    page = max(1, int(text))
    return page, page


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="estrenos", description="Scraper paginado de estrenos con checkpoint.")
    parser.add_argument("--config", default=str(ROOT / "config" / "sources.yaml"))
    parser.add_argument("--pages", default=None, help="rango de páginas, ej. 1-2 (por defecto todas las configuradas)")
    parser.add_argument("--out", default=str(ROOT / "data"), help="carpeta de salida")
    parser.add_argument("--db", default=None, help="SQLite (por defecto <out>/catalog.db)")
    parser.add_argument("--state", default=None, help="checkpoint (por defecto <out>/state_estrenos.json)")
    parser.add_argument("--publish", default=None, help="carpeta donde publicar estrenos.json + pósteres para la app")
    parser.add_argument("--assets", action=argparse.BooleanOptionalAction, default=True, help="descargar pósteres")
    parser.add_argument("--verify-videos", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--download-videos", action="store_true", help="descargar tráileres directos verificados")
    parser.add_argument("--render", choices=["auto", "always", "never"], default=None, help="renderizado JS con Playwright")
    parser.add_argument("--limit-per-page", type=int, default=None, help="máximo de fichas por página (pruebas)")
    parser.add_argument("--force", action="store_true", help="ignora el checkpoint y re-procesa páginas ya hechas")
    parser.add_argument("--log-level", default="INFO", choices=["DEBUG", "INFO", "WARNING", "ERROR"])
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    logging.basicConfig(
        level=getattr(logging, args.log_level),
        format="%(asctime)s %(levelname)-7s %(name)s: %(message)s",
        datefmt="%H:%M:%S",
    )
    settings = Settings.load(args.config)
    start, end = parse_pages(args.pages)
    out = Path(args.out)
    options = EstrenosOptions(
        out_dir=out,
        db_path=Path(args.db) if args.db else out / "catalog.db",
        state_path=Path(args.state) if args.state else out / "state_estrenos.json",
        start_page=start,
        end_page=end,
        download_assets=args.assets,
        download_videos=args.download_videos,
        verify_videos=args.verify_videos,
        render_mode=args.render,
        limit_per_page=args.limit_per_page,
        force=args.force,
        publish_dir=Path(args.publish) if args.publish else None,
    )
    try:
        scraper = EstrenosScraper(settings, options)
    except ValueError as exc:
        print(f"Error de configuración: {exc}", file=sys.stderr)
        return 2
    scraper.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
