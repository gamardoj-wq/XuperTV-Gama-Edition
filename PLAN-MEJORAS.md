# Revisión completa y plan de mejoras

**XuPer TV Gama Edition 2.0 · 2026-12-20**

Revisión de estructura, enlaces, diseño, funcionamiento, acceso, reproducción
y seguridad sobre la copia mantenida (`v2.0.0/data/resources/app`), la app en
ejecución y sus registros.

## 1. Método

- Lectura del árbol del proyecto y de los módulos principales (`main.js`,
  `preload.js`, `service/index.js`, `service/*`, `ui/js/*`, `ui/css/*`,
  `ui/index.html`, `ui/data/*`).
- Sondeo del servicio local (`127.0.0.1:8915`) con tiempos de respuesta.
- Pruebas reales de reproducción en vivo (P1 HLS y P2 FFmpeg), VOD de
  MovieZone/Cuevana/PelisPlusHD y anime (TioAnime, JKAnime).
- Revisión de `desktop.log` y `xuper-relay.log`.
- Comprobación de referencias locales de `index.html` y CSS (0 faltantes).
- Búsqueda de secretos en el repositorio (0 tokens expuestos).
- Comprobación de caracteres corruptos (mojibake / U+FFFD).

## 2. Mapa de la aplicación

| Capa | Archivos | Responsabilidad |
| --- | --- | --- |
| Escritorio | `main.js`, `preload.js`, `desktop-dlna.js` | Ventana, IPC, DLNA, mantenimiento |
| Servicio | `service/index.js` + 33 módulos | Portal Magis, catálogo, proxy, relay FFmpeg, TV en vivo, anime, Xtream, Stalker, etc. |
| Interfaz | `ui/index.html`, `ui/js/*` (22), `ui/css/*` (12), `ui/data/*` | Pantallas TV/PC, reproductor, catálogo completo, ajustes |
| Dependencias | `hls.js 1.7.4`, `mpegts.js 1.8.2`, `ffmpeg-static 5.3.0` | Reproducción |

Puertos propios: API `127.0.0.1:8915`, relay `127.0.0.1:8795`, proxy efímero.

## 3. Hallazgos

### 3.1 Estructura y mantenimiento

| ID | Severidad | Hallazgo | Evidencia |
| --- | --- | --- | --- |
| E1 | Alta | Hay varias copias de la app y el lanzador de la raíz abre una **copia vieja**: `INICIAR XUPERTV 3.1.96.bat` hace `cd /d "%~dp0data"`, y ese `data` es de diciembre 2 (`proxy.js` 27.907 bytes, sin `pcVersion`) frente al actual `v2.0.0` (39.150 bytes). | `data/resources/app/package.json`, `service/proxy.js` |
| E2 | Media | `README.md`/`LEEME.txt` describen la v1.0.0 y remiten al zip/release viejos. | `README.md` |
| E3 | Media | Versiones/nombres inconsistentes: `package.json` 3.1.97, `preload.js` `appVersion 3.1.96`, `productName "Super TV"`, título de ventana "XuPer Tv Gama Edition 2.0", README v1.0.0. | `package.json`, `preload.js` |
| E4 | Alta | Sin pruebas, lint ni verificación de codificación. El mojibake reapareció varias veces (última, entrada 135). | No hay carpeta `tests/` |
| E5 | Baja | Zip de 209 MB en la raíz (no versionado) y backups pesados. | `XuperTV-PC-v1.0.0-win64.zip` |

### 3.2 Estabilidad y arranque

| ID | Severidad | Hallazgo | Evidencia |
| --- | --- | --- | --- |
| S1 | Alta | El renderer se cerró inesperadamente **11 veces**. `main.js` solo lo registra: no recarga, no avisa ni desactiva GPU. A veces la ventana queda oculta o en negro. | `desktop.log`: `render-process-gone crashed` |
| S2 | Media-Alta | Perfil de vídeo por defecto `nvidia` sin detección; la GPU real es una **GeForce GT 730** (gama muy baja, sin decodificación HEVC moderna). Puede causar tirones en HEVC/1080p. | `main.js` `readVideoProfile`, `Win32_VideoController` |
| S3 | Media | Errores 502/456 de mpegts.js al zapear (CDN del proveedor). | `desktop.log` |
| S4 | Media | 47 avisos `[MP4Remuxer] Large audio timestamp gap`: posible deriva A/V en P2. | `desktop.log` |
| S5 | Media | Los registros no tienen fecha/hora, lo que dificulta atribuir cierres y errores. | `main.js` `log()` |

### 3.3 Reproducción

| ID | Severidad | Hallazgo | Evidencia |
| --- | --- | --- | --- |
| R1 | Alta | **VOD en P2 falla en cadena**: 3 de 3 títulos (MovieZone, Cuevana, PelisPlusHD) no arrancaron. El relay FFmpeg agota sus 4 planes con 403 del CDN de Vimeo (`p6.vimeos.zip`) y la UI queda 17 s en negro, sin mensaje y sin volver a P1. | `xuper-relay.log`, prueba CDP |
| R2 | Alta | El mismo título en **P1 sí reproduce** (hls.js, readyState 4). El fallo es del camino relay, no de la fuente. | Prueba CDP |
| R3 | Media | No hay fallback automático entre motores: si falla el motor elegido, no se intenta el otro. | `desktop-controls.js`, `desktop-media.js` |
| R4 | Baja | Hosts de anime sin soporte (p. ej. Voe) devuelven "no soportado". | `anime-sources.js` |
| R5 | OK | En vivo: P1 y P2 estables en las pruebas recientes (watchdog, reintentos CDN, refresco de token). | Entradas 129/130 |

### 3.4 Seguridad y acceso

| ID | Severidad | Hallazgo | Evidencia |
| --- | --- | --- | --- |
| A1 | Alta | La API local no pide credencial: responde `Access-Control-Allow-Origin: *` y acepta `Origin: null` (iframe sandbox de cualquier web) y cualquier `127.0.0.1:<puerto>`. Una web maliciosa podría leer datos locales o disparar acciones (`/refreshCatalog`, `/media/abort`). | Prueba HTTP: origen `null` → 200; `https://evil.example` → 403 |
| A2 | Alta | Ejecutable **sin firma digital** → SmartScreen y desconfianza. | `Get-AuthenticodeSignature: NotSigned` |
| A3 | Media | El control parental vive en `localStorage` del renderer; se puede saltar. | `app.js` `xuper_parental_v1` |
| A4 | Media | El actualizador consulta el repositorio **Jeremy200045/XuperTV-webOS-Desktop** (no el del proyecto) y la pantalla de PC muestra ese nombre. `applyUpdate` ejecuta rutas de webOS que no existen en Windows. | `updater.js`, `service/index.js` |
| A5 | Media | `preload.js` expone `openEmbedView`/`setEmbedBounds`/`closeEmbedView` pero `main.js` **no registra esos canales**: la vista embebida de SoloLatino falla con "No handler registered". | Lista de `ipcMain.handle` |
| A6 | Baja | Semillas del portal (`seeds-fallback.json`) dentro del paquete. | `service/` |

### 3.5 Diseño y experiencia

| ID | Severidad | Hallazgo |
| --- | --- | --- |
| D1 | Media | Textos heredados de la TV en una app de PC: "Demuxer nativo webOS", "ONN TV", Bluetooth, etc. |
| D2 | Baja | El contador del Catálogo Completo se desborda en dos líneas. |
| D3 | Baja | Sin filtro por fuente en el catálogo, aunque cada portada ya lleva su etiqueta. |
| D4 | Baja | Conviven paginación, scroll infinito y "Cargar más" (redundante). |
| D5 | Media | Estados de error pobres: al fallar el VOD se borra el mensaje y queda pantalla negra. |
| D6 | Baja | Pósters con lazy-load dejan huecos negros hasta cargar. |
| D7 | Baja | Falta revisión de accesibilidad (foco, contraste, tamaños). |

### 3.6 Rendimiento

| ID | Severidad | Hallazgo |
| --- | --- | --- |
| P1 | Media | Catálogo del servicio con **899.352 ítems**; `/catalogPage` tarda 0,6-1,1 s por página por el merge de 6-7 fuentes en cada petición. |
| P2 | Baja | Arranque con ~2,2 MB de JS/CSS + 507 KB de `portal.js`. |
| P3 | Baja | Fuentes externas (TioAnime, JKAnime, SoloLatino…) se consultan en cada página de su pestaña; ya hay límites de 12-20 s. |
| P4 | OK | `/ping` 12 ms, `/catalogApi?op=stats` 3 ms, caché de catálogo y warm-up funcionan. |

## 4. Fases propuestas

### Fase 1 - Estabilidad de arranque y ventana (prioridad máxima)

Objetivo: que la app abra siempre y se recupere sola.

- Recuperar el renderer ante `render-process-gone`: recargar una vez; si se repite, reintentar con `--disable-gpu` (marcador en userData) y avisar en pantalla.
- Registrar motivo y código de salida del cierre, y volcar los últimos errores de consola antes del cierre.
- Añadir fecha/hora a `desktop.log` y rotación del log del relay.
- Detectar la GPU: perfil `auto` por defecto y recomendar `low_end` en equipos como GT 730; mostrarlo en Ajustes.
- Aceptación: 20 arranques seguidos sin ventana oculta; si un renderer cae, la app vuelve a estar usable sin reiniciar a mano.

### Fase 2 - Reproducción VOD y relay

Objetivo: que un título que funciona en P1 no se quede en negro en P2.

- Si el relay no arranca en N segundos o falla, reintentar automáticamente en P1 (HLS/directo).
- Mantener el mensaje de error visible y ofrecer "Reintentar" / "Cambiar de reproductor".
- Investigar los 403 de `p6.vimeos.zip` (headers, IP, token) y los 502/456 de mpegts.
- Reducir la deriva A/V: revisar `-avoid_negative_ts`, cola de muxing y flags de mpegts.
- Aceptación: 10/10 títulos de muestra reproducen en P1 y, si el relay falla, cambian solos a P1; sin pantallas negras mudas.

### Fase 3 - Seguridad y acceso

- Token local por instalación/sesión para la API (inyectado al renderer con preload), obligatorio en todas las peticiones; rechazar orígenes externos y `null` sin token.
- Firmar el ejecutable (certificado) o documentar claramente SmartScreen.
- Control parental verificado en el servicio, no solo en la UI.
- Actualizador al repositorio correcto con verificación de hash/firma; quitar las rutas de webOS del flujo de PC.
- Implementar los canales `xuper:embed:*` en `main.js` o retirarlos de `preload.js` y de `desktop-xtream.js`.
- Revisar CSP del renderer.
- Aceptación: petición sin token = 403; embed de SoloLatino funciona o no existe; actualización apunta al repo del proyecto.

### Fase 4 - Orden del proyecto

- Dejar **una sola copia de trabajo** (`v2.0.0`) y marcar/archivar la vieja `data` sin borrarla; redirigir el lanzador raíz o renombrarlo.
- Actualizar README/LEEME a 2.0.0 y unificar versiones (`package.json`, preload, títulos).
- Añadir `tools/check.js`: `node --check` de todos los JS + escáner de U+FFFD/mojibake + referencias locales de HTML/CSS.
- Aceptación: cualquier archivo nuevo pasa el chequeo; no quedan dos lanzadores que abran apps distintas.

### Fase 5 - Diseño y UX

- Filtros por fuente y chips compactos en el Catálogo Completo.
- Unificar estados de carga/error (toast + mensaje persistente).
- Revisar textos de PC (quitar webOS/ONN/Bluetooth donde no aplica).
- Placeholder de póster y skeletons; accesibilidad de foco y contraste.
- Aceptación: mismo flujo con teclado y mouse, sin mensajes de TV, sin solapamientos.

### Fase 6 - Rendimiento

- Índice en memoria del catálogo y caché por página para evitar el merge completo en cada petición.
- Medir arranque, memoria y tiempos de zapeo antes/después.
- Aceptación: `/catalogPage` < 400 ms y arranque en frío < 6 s en este equipo.

### Fase 7 - Calidad y entrega

- Suite mínima de pruebas: arranque, API, catálogo, en vivo, VOD, seguridad.
- Instalador firmado y release en GitHub con el zip correcto.
- Aceptación: release reproducible y verificable.

## 5. Orden recomendado

1. Fase 1 (arranque) y Fase 2 (VOD) - afectan directamente al uso.
2. Fase 3 (seguridad/acceso) y Fase 4 (orden del proyecto).
3. Fase 5 (diseño), Fase 6 (rendimiento) y Fase 7 (calidad).

## 6. Estado de avance (2026-12-20)

- **Fase 1**: hecha (entrada 136): recuperación del renderer, logs con fecha, perfil de vídeo `auto`.
- **Fase 2**: parcial (entrada 136): reintento escalonado P2 → P1 → P2. Los 403 del CDN de
  Vimeo quedan cubiertos por el fallback; la deriva A/V sigue pendiente de datos.
- **Fase 3**: parcial: token local de la API y vista embebida IPC hechos (entrada 137);
  actualizador corregido, lanzador y versiones ordenados (entrada 138). Pendientes:
  firma de código y control parental aplicado en el servicio.
- **Fase 4**: hecha en su mayor parte: lanzador raíz redirigido, README/LEEME al día y
  `tools/check.js` (entrada 138).
- **Fase 5**: hecha (entrada 139): filtro por fuente, contador compacto, esqueleto de
  portadas, foco visible y textos de PC.
- **Fase 6**: hecha (entrada 140): caché de 15 s por página en `/catalogPage`
  (máx. 20 páginas); repeticiones de 3-5 ms.
- **Fase 7**: hecha la suite (`tools/smoke.js`, 14/14). Pendiente la entrega:
  firma del ejecutable (requiere certificado) y release en GitHub.
- Pendiente: control parental aplicado en el servicio.
- **Fase 8 (Nova)**: análisis en `NOVA-ANALISIS.md`. 8A TMDB y 8B OpenSubtitles
  tienen módulo y operaciones (entrada 149), esperando clave real. El catálogo de
  Nova se integró (entrada 150) y se retiró a petición del usuario (entrada 156);
  8D Torrent descartado.
- **Sustitutos de catálogo**: lamovie.org y sololatino.net ya integrados; cuevanafone.lat,
  cuevana3x.art y cuevana.gs (cuevanav.link) integrados por scraping/API (entradas
  157-159). Pendientes: filmin.es y cinecalidad.my.


