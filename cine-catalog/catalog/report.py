"""Generación del reporte final de ejecución (consola, JSON y Markdown)."""

from __future__ import annotations

from pathlib import Path

from .models import RunReport

_COLUMNS = (
    ("discovered", "descubiertos"),
    ("parsed", "extraídos"),
    ("movies", "películas"),
    ("series", "series"),
    ("anime", "anime"),
    ("duplicates", "duplicados"),
    ("failed", "fallidos"),
    ("videos_found", "videos"),
    ("videos_verified", "videos OK"),
    ("posters_downloaded", "pósteres"),
)


def render_console(report: RunReport) -> str:
    lines: list[str] = ["", "=" * 78, f"REPORTE DE CATALOGACIÓN · {report.duration_seconds:.1f}s · salida: {report.output_dir}", "=" * 78]
    header = "fuente".ljust(22) + "".join(label[:10].rjust(11) for _, label in _COLUMNS)
    lines.append(header)
    lines.append("-" * len(header))
    for source in report.sources:
        row = (source.source_name or source.source_id)[:21].ljust(22)
        row += "".join(str(getattr(source, key, 0)).rjust(11) for key, _ in _COLUMNS)
        lines.append(row)
        if source.errors:
            for error in source.errors[:5]:
                lines.append(f"    ! {error[:110]}")
    lines.append("-" * len(header))
    total_row = "TOTAL".ljust(22) + "".join(str(report.totals.get(key, 0)).rjust(11) for key, _ in _COLUMNS)
    lines.append(total_row)
    lines.append("=" * 78)
    return "\n".join(lines)


def render_markdown(report: RunReport) -> str:
    lines = [f"# Reporte de catalogación", "", f"- Inicio: {report.started_at.isoformat()}", f"- Fin: {report.finished_at.isoformat() if report.finished_at else ''}", f"- Duración: {report.duration_seconds:.1f} s", f"- Salida: `{report.output_dir}`", "", "| Fuente | Descubiertos | Extraídos | Películas | Series | Anime | Duplicados | Fallidos | Videos | Videos OK | Pósteres |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    for source in report.sources:
        lines.append(
            f"| {source.source_name} | {source.discovered} | {source.parsed} | {source.movies} | {source.series} | "
            f"{source.anime} | {source.duplicates} | {source.failed} | {source.videos_found} | {source.videos_verified} | {source.posters_downloaded} |"
        )
    lines.append("")
    errors = [(s.source_name, e) for s in report.sources for e in s.errors]
    if errors:
        lines.append("## Errores")
        for source_name, error in errors[:40]:
            lines.append(f"- **{source_name}**: {error}")
    return "\n".join(lines)


def write_reports(report: RunReport, outdir: Path) -> tuple[Path, Path]:
    outdir = Path(outdir)
    reports = outdir / "reports"
    reports.mkdir(parents=True, exist_ok=True)
    stamp = report.started_at.strftime("%Y%m%d-%H%M%S")
    json_path = reports / f"report-{stamp}.json"
    md_path = reports / f"report-{stamp}.md"
    json_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")
    md_path.write_text(render_markdown(report), encoding="utf-8")
    return json_path, md_path
