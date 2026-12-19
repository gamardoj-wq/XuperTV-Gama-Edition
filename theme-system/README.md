# Xuper TV · Temas estacionales remotos y catálogo dinámico

Implementación de referencia de una configuración remota de temas (Navidad, Halloween, por defecto) y un catálogo servido por el backend, con cliente vanilla sin build.

## Estructura

```
theme-system/
├─ schemas/
│  ├─ app-config.schema.json        # JSON Schema de GET /api/v1/app-config
│  ├─ catalog-home.schema.json     # JSON Schema de GET /api/v1/catalog/home
│  └─ examples/                    # Respuestas reales de ejemplo
├─ server/
│  ├─ server.js                    # Express: temas + catálogo + playback
│  ├─ package.json
│  ├─ data/
│  │  ├─ themes/                   # navidad_2026.json · halloween.json · default.json
│  │  ├─ catalog.json              # ítems + raíles base
│  │  └─ playback.json             # fuentes de vídeo (resueltas bajo demanda)
│  └─ db/
│     ├─ schema.sql                # PostgreSQL
│     └─ repository.example.js     # Repositorio pg de ejemplo
├─ client/
│  ├─ index.html
│  ├─ css/app.css
│  └─ js/
│     ├─ main.js                   # orquestador
│     ├─ theme-loader.js           # caché + variables CSS + assets
│     ├─ catalog.js                # fetch, caché por revisión y render
│     ├─ particles.js              # nieve/confeti/luces en Canvas
│     └─ lottie-loader.js           # carga perezosa de Lottie
├─ assets/                         # SVG del tema navideño, logos y carátulas
└─ tools/
   ├─ generate-assets.js
   └─ (import-anime-sources vive en ../tools)
```

## Ejecutar

```bash
cd server
npm install
npm start
# http://127.0.0.1:4100
```

Endpoints:

| Ruta | Descripción |
|---|---|
| `GET /api/v1/app-config` | Tema activo según fecha (o `?theme=halloween`, `?now=2026-10-31T20:00:00Z`) |
| `GET /api/v1/catalog/home` | Catálogo + filas estacionales (`?category=anime` para filtrar) |
| `GET /api/v1/playback/:id` | Resolución del stream **bajo demanda** |
| `GET /api/v1/health` | Estado |

## Respuesta de ejemplo · `/api/v1/app-config` (Navidad activa)

La respuesta completa está en `schemas/examples/app-config.example.json`. Resumen:

```json
{
  "schemaVersion": 1,
  "features": { "seasonalRails": true, "dynamicCatalog": true, "lottie": true, "particles": true },
  "theme": {
    "themeId": "navidad_2026",
    "name": "Navidad 2026",
    "enabled": true,
    "activeFrom": "2026-12-01T00:00:00.000Z",
    "activeUntil": "2027-01-07T03:59:59.000Z",
    "colors": {
      "primary": "#c1121f",
      "secondary": "#0b6e4f",
      "accent": "#f4c430",
      "surface": "#0f1418",
      "surfaceAlt": "#161d22",
      "text": "#f7f4ec",
      "textMuted": "#b9b3a6",
      "cardBorder": "rgba(244, 196, 48, 0.45)",
      "bgGradient": "radial-gradient(1200px 700px at 80% -10%, #3a0d12 0%, #101418 55%, #080b0e 100%)",
      "heroGradient": "linear-gradient(90deg, rgba(15,20,24,0.97) 0%, rgba(15,20,24,0.55) 55%, rgba(15,20,24,0) 100%)"
    },
    "assets": {
      "logoUrl": "/assets/themes/navidad/logo.svg",
      "splashBannerUrl": "/assets/themes/navidad/splash.svg",
      "backgroundUrl": "/assets/themes/navidad/background.svg",
      "backgroundOpacity": 0.18,
      "cardFrameUrl": "/assets/themes/navidad/card-frame.svg",
      "badgeIconUrl": "/assets/themes/navidad/badge.svg"
    },
    "animation": { "type": "particles", "particleKind": "snow", "particleDensity": 55, "maxFps": 60, "disableOnLowEnd": true }
  }
}
```

## Respuesta de ejemplo · `/api/v1/catalog/home`

Completa en `schemas/examples/catalog-home.example.json`. Resumen:

```json
{
  "schemaVersion": 1,
  "revision": "20261214200000-demo",
  "themeId": "navidad_2026",
  "categories": [
    { "id": "estrenos", "title": "Estrenos", "cardType": "hero", "order": 10,
      "items": [{ "id": "movie:demo:estreno-1", "title": "Horizonte Rojo", "poster": "/assets/posters/poster-1.svg", "backdrop": "/assets/posters/backdrop-1.svg", "year": 2026, "rating": 7.8, "category": "estrenos", "type": "movie", "seasons": 0, "episodes": 0 }] }
  ],
  "seasonalRails": [
    { "id": "especial_navidad", "title": "Especial de Navidad", "cardType": "poster_vertical", "priority": 5, "badge": "navidad",
      "activeFrom": "2026-12-01T00:00:00.000Z", "activeUntil": "2027-01-07T03:59:59.000Z",
      "items": [{ "id": "movie:demo:navidad-1", "title": "Nochebuena en el Pueblo", "...": "..." }] }
  ],
  "playback": { "resolver": "on_demand", "endpoint": "/api/v1/playback/{id}" }
}
```

## Respuesta de ejemplo · `/api/v1/playback/:id`

```json
{
  "id": "movie:demo:estreno-1",
  "resolvedAt": "2026-12-14T22:15:00.000Z",
  "expiresAt": "2026-12-14T22:20:00.000Z",
  "protocol": "hls",
  "url": "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  "headers": {},
  "audioTracks": [
    { "index": 0, "lang": "es", "label": "Español", "default": true },
    { "index": 1, "lang": "en", "label": "English", "default": false }
  ],
  "subtitles": [{ "lang": "es", "label": "Español" }]
}
```

## Cómo funciona el cliente

1. **Cache-first**: `theme-loader.js` aplica el tema guardado en `localStorage` antes de cualquier red y luego pide `/api/v1/app-config`. Si falla, sigue con la caché.
2. **Variables CSS**: los colores del JSON se inyectan en `document.documentElement` (`--primary-color`, `--accent-color`, `--bg-gradient`, `--hero-gradient`, `--card-border`…).
3. **Assets**: `logoUrl`, `splashBannerUrl`, `backgroundUrl` (con `backgroundOpacity`), `cardFrameUrl` y `badgeIconUrl` se aplican por `src` o variables CSS (`--card-frame-image`).
4. **Animación sin bloquear**:
   - `particles.js` dibuja nieve/confeti/luces en Canvas 2D: densidad configurable, DPR máx. 2, tope de FPS, pausa con la pestaña oculta y reducción automática en equipos de bajos recursos.
   - Con `prefers-reduced-motion` se desactiva.
   - `lottie-loader.js` carga `lottie-web` desde CDN solo en tiempo libre si el tema lo pide.
5. **Catálogo**: `catalog.js` pinta primero la caché, pide el catálogo, y re-renderiza con las filas estacionales primeras (ordenadas por `priority`) y luego las categorías. Las imágenes usan `loading="lazy"`.
6. **Reproducción separada**: la tarjeta solo lleva metadatos. Al pulsar ▶ se llama a `/api/v1/playback/:id`, se muestran URL, caducidad y pistas de audio, y se reproduce con `<video>`/HLS.js si el navegador lo permite.

## Cambiar de tema

- Automático por fechas (`activeFrom`/`activeUntil`).
- Manual para pruebas: `/api/v1/app-config?theme=halloween`.
- Simular otra fecha: `/api/v1/app-config?now=2026-10-31T20:00:00Z`.
- El tema `default` es el respaldo y nunca compite por fecha con uno especial.

## Backend: JSON o PostgreSQL/MySQL

La demo lee JSON (`server/data/*.json`). Para base de datos:

1. Ejecuta `server/db/schema.sql` (PostgreSQL).
2. Instala `pg` y usa `server/db/repository.example.js`.
3. Sustituye en `server.js` las funciones `loadThemes`/`readJson` por el repositorio:
   `const repo = createPostgresRepository(pool)` y `await repo.getActiveTheme(now)`.

En MySQL cambian los tipos: `JSON` en vez de `jsonb`, `DATETIME` en vez de `timestamptz` y las etiquetas pasan a tabla o `JSON`.

## Integración con XuperTV

El sistema es deliberadamente independiente, pero encaja con la app actual:

- Los endpoints pueden añadirse al servicio local (`service/index.js`) junto a `catalogApi`.
- Los ítems del catálogo pueden mapearse al modelo canónico que ya usa la app (`movie|series|anime|novel:origen:id`).
- Las variables CSS se pueden inyectar en `#app` desde un módulo cargado después de `app.js` (`document.documentElement.style.setProperty(...)`).
- El tema puede condicionar solo la capa visual (logo, banner, fondo, marcos) sin tocar la lógica de reproducción.

## Seguridad y rendimiento

- Valida las URLs del tema (http/https, sin `javascript:`) antes de aplicarlas como `src` o `url()`.
- No metas tokens en el catálogo: la resolución de reproducción va aparte y con caducidad.
- Prefiere CDN para assets inmutables y `Cache-Control: no-store` para configuración y playback.
- Mantén el número de partículas acotado (≤200) y el canvas pausado cuando la pestaña no está visible.

## Verificado

- API: tema navideño activo por fecha, `?theme=default`, `?now=halloween`, catálogo con 7 categorías + 2 filas estacionales y playback bajo demanda.
- Cliente en Chrome headless: variables CSS aplicadas (`#c1121f`/`#f4c430`), logo y splash navideños, fondo y marco de tarjeta, 9 raíles y 23 tarjetas, modal de reproducción resolviendo `BigBuckBunny.mp4` con pista de audio en español.
