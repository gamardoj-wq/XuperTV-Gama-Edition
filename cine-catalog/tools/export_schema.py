#!/usr/bin/env python3
"""Genera schema/catalog.schema.json a partir de los modelos Pydantic."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from catalog.models import CatalogExport, RunReport, TitleRecord, VideoRef


def main() -> None:
    schema = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "https://xuper.tv/schemas/catalog.schema.json",
        "title": "Catálogo multimedia multi-fuente",
        "description": "Esquema de las fichas unificadas y de los documentos exportados por colección.",
        "oneOf": [
            {"$ref": "#/$defs/TitleRecord"},
            {"$ref": "#/$defs/CatalogExport"},
            {"$ref": "#/$defs/RunReport"},
        ],
        "$defs": {
            "VideoRef": VideoRef.model_json_schema(),
            "TitleRecord": TitleRecord.model_json_schema(),
            "CatalogExport": CatalogExport.model_json_schema(),
            "RunReport": RunReport.model_json_schema(),
        },
    }
    target = ROOT / "schema" / "catalog.schema.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(schema, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Esquema escrito en {target}")


if __name__ == "__main__":
    main()
