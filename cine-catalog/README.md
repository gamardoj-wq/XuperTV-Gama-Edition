# Cine Catalog

Proyecto modular en Python para extraer, normalizar, clasificar y distribuir el catálogo
(Películas / Series / Anime) de varios dominios espejo mediante scraping de HTML/DOM:

- `cinecalidad.onl` · `www.cinecalidad.am` · `cinecalidad2.mobi` · `cinecalidad.fm`
- `cuevanafilm.online`

> Uso responsable: respeta los términos de cada sitio, `robots.txt`, la frecuencia de
> peticiones y los derechos de autor del contenido. El proyecto está pensado para
> catalogación de metadatos.

## Estructura

```
cine-catalog/
├── config/sources.yaml          # dominios, secciones y selectores (sin tocar código)
├── catalog/
│   ├── config.py                # carga de YAML → dataclasses
│   ├── models.py                # modelos Pydantic (TitleRecord, VideoRef, Rating…)
│   ├── fetch.py                 # httpx: timeouts, reintentos, backoff, rotación UA, proxy
│   ├── render.py                # Playwright opcional + interceptación de media
│   ├── parse.py                 # BeautifulSoup: descubrir fichas y parsear detalles
│   ├── normalize.py             # ratings, años, géneros, slugs y clave canónica
│   ├── classify.py              # reglas Película / Serie / Anime
│   ├── assets.py                # descarga de pósteres/tráileres con hash
│   ├── store.py                 # SQLite + exportación JSON por colección
│   ├── pipeline.py              # orquestación, errores parciales y contadores
│   └── report.py                # reporte final (consola, JSON y Markdown)
├── schema/catalog.schema.json   # JSON Schema generado de los modelos
├── tests/                       # pytest (normalización, clasificación, parseo, SQLite)
├── tools/export_schema.py       # regenera el JSON Schema
├── run.py                       # CLI
└── data/                        # salida (ignorada por git): db, catálogo, assets, reportes
```

## Instalación

```powershell
cd cine-catalog
python -m pip install -r requirements.txt

# opcional: renderizado JS + interceptación de red
python -m pip install -r requirements-optional.txt
python -m playwright install chromium
```

Probado con Python 3.13, `httpx 0.29`, `beautifulsoup4 4.15`, `pydantic 2.14`, `PyYAML 6`.

## Uso rápido

```powershell
# 1) Ver fuentes configuradas
python run.py --list-sources

# 2) Prueba pequeña: 5 ítems por categoría, sin descargar assets
python run.py --sources cinecalidad2_mobi --limit 5 --no-assets

# 3) Una fuente concreta con pósteres y verificación de videos
python run.py --sources cuevanafilm_online --limit 5

# 4) Todas las fuentes habilitadas
python run.py

# 5) Sin render JS y sin escribir en la base de datos
python run.py --limit 3 --render never --dry-run
```

Opciones principales:

| Opción | Descripción |
|---|---|
| `--sources id ...` | limita a esas fuentes |
| `--limit N` | máximo de ítems por sección (3 secciones × fuente) |
| `--assets/--no-assets` | descargar pósteres (por defecto sí) |
| `--verify-videos/--no-verify-videos` | comprobar que los videos/embeds respondan |
| `--download-videos` | descargar tráileres directos verificados (mp4/webm) |
| `--render auto\|always\|never` | renderizado JS con Playwright |
| `--db ruta.db` | SQLite alternativo (por defecto `data/catalog.db`) |
| `--dry-run` | extrae pero no persiste |

## Salidas (`data/`)

```
data/
├── catalog.db                # SQLite: tablas titles y assets
├── catalog/
│   ├── movies.json           # colección Películas
│   ├── series.json           # colección Series
│   ├── anime.json            # colección Anime
│   └── all.json              # todo junto
├── assets/
│   ├── posters/<hash>.jpg    # póster por hash SHA-256 corto de la URL
│   └── videos/<hash>.mp4     # solo con --download-videos
└── reports/report-*.json|md  # reporte final de cada ejecución
```

Cada documento exportado tiene la forma `{generated_at, collection, count, items[]}`.
El esquema completo está en `schema/catalog.schema.json` (regenerable con
`python tools/export_schema.py`).

## Configuración (`config/sources.yaml`)

Todo lo específico de un dominio vive en el YAML:

```yaml
sources:
  - id: cinecalidad2_mobi
    base_url: https://cinecalidad2.mobi
    family: wordpress_tpost        # hereda selectores de la familia
    enabled: true
    sections:                     # páginas de listado por categoría
      movies: ["/nuevas/"]
      series: ["/ultimas-series/"]
      anime: ["/peliculas-anime/"]
    selectors:                    # opcional: sobreescribe la familia
      title: ["h1.Title"]
```

- **Añadir un espejo**: copia un bloque `sources`, cambia `id`/`base_url`. Si el HTML es el
  mismo tema, no hace falta nada más.
- **Desactivar un dominio**: `enabled: false`.
- **Cambios de HTML**: ajusta solo `selectors` (listas de CSS con fallback en orden).
- **Patrones de ficha**: `item_url_patterns` acepta expresiones regulares sobre la ruta
  (`^/pelicula/[^/]+/?$`).

`defaults` controla timeout, reintentos, backoff, rotación de `User-Agent`, proxy,
`render_mode`, descarga de assets y verificación de videos.

## Flujo por ítem

1. **Descubrir** enlaces de fichas desde la página de sección (menú).
2. **Fetch** con reintentos/backoff; si la página es dinámica o bloquea, opcionalmente
   **renderiza con Playwright** e intercepta peticiones `.mp4/.m3u8`.
3. **Parsear** título, título original, sinopsis, año, géneros, ratings, póster y videos.
4. **Normalizar** ratings a 0-10, géneros, años y generar la **clave canónica**
   `slug|año|tipo` (hash corto como id) para deduplicar entre espejos.
5. **Clasificar** en `movie` / `series` / `anime` (sección → ruta → géneros →
   temporadas/episodios → heurística).
6. **Assets**: descarga el póster con nombre por hash (y tráileres si se pide).
7. **Verificar videos** con una petición `Range` mínima: estado HTTP, tipo de contenido,
   `trailer` vs. `embed/stream`.
8. **Persistir** en SQLite (los duplicados guardan su URL alternativa) y **exportar** JSON.
9. **Reportar** contadores por fuente: descubiertos, extraídos, películas, series, anime,
   duplicados, fallidos, videos, videos OK y pósteres.

Los errores son aislados por ítem/sección: un dominio caído o un video no descargable no
detiene el lote.

## Pruebas

```powershell
python -m pytest tests -q
```

Cubren normalización de ratings/años/géneros, deduplicación entre espejos, reglas de
clasificación, parseo de fichas (película y serie) con fixtures HTML y el upsert/export
de SQLite.

## Limitaciones conocidas

- Dominios espejo caídos (HTTP 522, timeouts) o con anti-bot: el pipeline los reporta y
  continúa; se pueden desactivar en el YAML o resolver con proxy/render JS.
- El HTML de un mismo tema puede variar entre espejos: los selectores por familia tienen
  fallback genérico, pero conviene revisar `selectors` al añadir un dominio nuevo.
- Los reproductores cargan por JavaScript: para capturar `.mp4/.m3u8` reales hace falta
  Playwright (`--render always`) o revisar la red desde el navegador.
- La descarga de videos se limita a **tráileres directos** (`--download-videos`); los
  embeds y los streams en `m3u8` solo se verifican, no se descargan.
