# Análisis de Nova y plan de integración en XuPer TV

**2026-12-22**

## 1. Qué es Nova

| Componente | Qué es |
| --- | --- |
| `novahd.cc` | Aplicación web ("NOVA - Watch Movies & TV Series Free in HD") tras Cloudflare. Usa imágenes de TMDB (`image.tmdb.org`). |
| `cloudorchestranova.com` | "EDN - Edge Delivery Network": entrega enlaces embed de películas y series ("Get Embed Links Now"). Es su CDN de embeds. |
| `github.com/NOVAtvapp/nova-app` | Releases con **NOVA.apk** (47-95 MB) para Android y Android TV: 1.2.7 (ago 2026) → 1.3.1 (19 dic 2026). |

Nova es un cliente cerrado: APK Android + web + CDN propio de embeds. No hay código fuente público.

## 2. Funciones que anuncia su changelog

- Más opciones de servidor por título, añadidas mientras eliges.
- Cambio automático de servidor si uno falla repetidamente.
- Sincronización/ajuste de subtítulos.
- Catálogos torrent, validando título y año antes de mostrar el resultado.
- TV en vivo y Deportes rehechos; continuar viendo; tráilers; categorías en Inicio.

## 3. Cobertura actual en XuPer TV

| Función pedida | Estado en XuPer |
| --- | --- |
| Servidores VOD y sitios de películas | **Sí**: MovieZone (lamovie), Cuevana, SoloLatino, PelisPlusHD, Animax, TioAnime, JKAnime, Pluto VOD, Xtream, Stalker y M3U. |
| Pluto TV para canales | **Sí**: `pluto.js` (canales) y `pluto-vod.js` (películas). |
| Cambio automático si un servidor falla | **Sí**: escalera P2 → P1 → P2 en VOD (entrada 136) y paso a modo directo en el directo (entrada 148). |
| Subtítulos | Parcial: los que traen las fuentes. **Falta OpenSubtitles**. |
| Metadatos TMDB | Parcial: solo URLs de imagen. **Falta consultar metadatos**. |
| Deportes de Sofascore | **No**. |
| Torrentio + motor BitTorrent | **No**. |

## 4. Qué necesita cada integración

### TMDB (metadatos)
- Clave de API gratuita (o token de lectura) de themoviedb.org.
- Sin clave, la API responde 401: no se puede verificar la integración.
- Uso: póster, sinopsis, géneros, año, reparto, episodios y temporadas.

### OpenSubtitles (subtítulos)
- Clave de API de opensubtitles.com (cuenta gratuita) y un User-Agent propio.
- Uso: buscar por título/temporada/episodio, descargar `.srt`/`.vtt` y mostrar en el reproductor con ajuste de retardo.

### Sofascore (deportes)
- No hay API oficial. Desde esta red `api.sofascore.com` responde **403**.
- Alternativas: una API deportiva con clave (API-Football, TheSportsDB...) o scraping frágil.

### Torrentio + BitTorrent
- Requiere un motor torrent en Node (p. ej. webtorrent) y agrega torrents de películas y series protegidas por copyright.
- **No se va a implementar** por motivos legales. Si el uso es de contenido con derechos (por ejemplo, distribuciones de Linux), se podría hablar de un cliente torrent genérico.

## 5. Cómo opera Nova (deducido de la web y los releases)

1. Catálogo por metadatos TMDB.
2. Por título, reúne varias opciones: embeds propios (EDN), servidores externos y catálogos torrent.
3. Antes de mostrar una opción torrent, valida que el título y el año coincidan.
4. Reproduce con cambio automático de servidor y sincronización de subtítulos.
5. TV en vivo y Deportes como secciones propias dentro de la misma app.

## 6. Fases propuestas

| Fase | Contenido | Requisito |
| --- | --- | --- |
| 8A | TMDB: módulo de metadatos y enriquecido del catálogo | clave TMDB |
| 8B | OpenSubtitles: búsqueda, descarga e integración con retardo | clave OpenSubtitles |
| 8C | Deportes: marcadores y partidos en vivo | endpoint/API con acceso |
| 8D | Torrent | descartado |

## 7. Estado

- Análisis de Nova: hecho.
- Cobertura de funciones: 3 de 7 ya están en XuPer (VOD, Pluto, cambio de servidor).
- 8A/8B/8C en espera de claves o acceso.
- 8A (TMDB) y 8B (OpenSubtitles) ya tienen módulo y operaciones en el servicio
  (entrada 149); falta la clave real para verificarlos y conectarlos a la interfaz.
