#!/usr/bin/env python3
"""CLI del catálogo multimedia multi-fuente.

Ejemplos:
    python run.py --list-sources
    python run.py --sources cinecalidad2_mobi --limit 5 --no-assets
    python run.py --sources cuevanafilm_online --limit 5 --render never
    python run.py --limit 5 --download-videos
"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from catalog.config import Settings
from catalog.pipeline import CatalogPipeline, PipelineOptions

ROOT = Path(__file__).resolve().parent


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="cine-catalog",
        description="Extrae y cataloga películas, series y anime de varios dominios espejo.",
    )
    parser.add_argument("--config", default=str(ROOT / "config" / "sources.yaml"), help="ruta de sources.yaml")
    parser.add_argument("--out", default=str(ROOT / "data"), help="carpeta de salida (db, catálogo, assets, reportes)")
    parser.add_argument("--db", default=None, help="ruta SQLite (por defecto <out>/catalog.db)")
    parser.add_argument("--sources", nargs="*", default=None, help="ids de fuentes a ejecutar (por defecto todas las habilitadas)")
    parser.add_argument("--limit", type=int, default=None, help="máximo de ítems por sección (ej. 5 para pruebas)")
    parser.add_argument("--assets", action=argparse.BooleanOptionalAction, default=None, help="descargar pósteres")
    parser.add_argument("--verify-videos", action=argparse.BooleanOptionalAction, default=None, help="comprobar que los videos/embeds respondan")
    parser.add_argument("--download-videos", action="store_true", help="descargar tráileres directos verificados (mp4/webm)")
    parser.add_argument("--render", choices=["auto", "always", "never"], default=None, help="renderizado JS con Playwright")
    parser.add_argument("--dry-run", action="store_true", help="no escribe en la base de datos")
    parser.add_argument("--list-sources", action="store_true", help="muestra las fuentes configuradas y sale")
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

    if args.list_sources:
        print(f"{'id':<24}{'habilitada':<12}{'familia':<20}url")
        for source in settings.sources:
            print(f"{source.id:<24}{('sí' if source.enabled else 'no'):<12}{source.family:<20}{source.base_url}")
        return 0

    out = Path(args.out)
    options = PipelineOptions(
        out_dir=out,
        db_path=Path(args.db) if args.db else out / "catalog.db",
        download_assets=args.assets,
        download_videos=args.download_videos,
        verify_videos=args.verify_videos,
        render_mode=args.render,
        limit=args.limit,
        source_ids=args.sources,
        dry_run=args.dry_run,
    )
    pipeline = CatalogPipeline(settings, options)
    report = pipeline.run()
    return 0 if report.sources else 2


if __name__ == "__main__":
    sys.exit(main())
