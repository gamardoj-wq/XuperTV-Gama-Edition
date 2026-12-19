# Análisis de Xuper Hydra TV (HidraTV) y replicación en XuPer TV Gama Edition

Análisis hecho directamente sobre la app instalada en este PC dentro de WSA
(`base.apk` extraído del subsistema Android), sin usar repositorios externos.

## 1. Ficha técnica

| Dato | Valor |
| --- | --- |
| Nombre | Xuper Hydra 4.34.4 |
| Paquete | `com.xuper.netxxus` (versionCode 43404) |
| Base real de la app | `com.interactive.brasiliptv` sobre el framework `coolx.tvframework` |
| SDK | minSdk 19 · target/compile 33 (Android 13) |
| Tipo | App nativa Java/Kotlin (no WebView), arquitectura MVP |
| Pantalla | Diseñada a 1920×1080 con auto-layout (`com.zhy.autolayout`) |

Librerías principales detectadas en el APK:

- **Reproducción**: ijkplayer (`libijkplayer.so`, `libijkffmpeg.so`, `libijksdl.so`).
- **Red**: OkHttp/OkGo, Retrofit, Alibaba anet/TNet (`libtnet-3.1.14.so`), Ranger
  (`libranger-jni.so`), DNS propio y PCDN.
- **Datos**: DBFlow (SQLite), RxJava 2, Gson.
- **Imágenes**: Glide con integración OkHttp.
- **UI/routing**: TheRouter, Leanback, RecyclerView.
- **Servicios**: Umeng (analytics/push/crash), Firebase (messaging, crashlytics), SDK de anuncios propio (`com.advertlib`, `com.adimage`).

## 2. Estructura

- 3 archivos `dex` (~17 MB de código) muy ofuscados: el grueso de la app vive en
  paquetes de una o dos letras. Solo quedan legibles los modelos de API
  (`com.request.bean/result`), los eventos (`com.module.event`) y algunas vistas.
- Modelos del portal legibles: `GetHomeResult`, `GetColumnContentsResult`,
  `GetLiveDataResult`, `StartPlayVODBean`, `StartPlayLiveBean`, `EpgResult`,
  `GetSlbInfoBeanResult`, `HeartBeatResult`, etc. Es el mismo protocolo Magis que
  usa XuPer TV (`portalCore`, `getHome`, `getNextColumns`, `getLiveData`,
  `startPlayVOD`, `startPlayLive`, `getSlbInfo`, `heartBeat`…).
- Base de datos local DBFlow con tablas propias como `Album_2_0` (favoritos,
  historial, colección) y `Link_2_0`, más `UmengPush`. El catálogo en sí **no** se
  guarda en estas tablas.
- Servicios Android: acceso a USB, descargas, reproductor en PIP, receptor de red.

## 3. Cómo actualiza el catálogo a diario

No lleva un catálogo empaquetado: **el servidor manda**.

1. Al arrancar, la app pide al portal Magis las raíces (`getHome`, `getNextColumns`,
   `getLiveData`, EPG…).
2. Cada respuesta trae una **versión** (hash por columna/raíz). El cliente la
   guarda en `SharedPreferences` («cache.config»).
3. En la siguiente petición envía `version=<hash>`. Si el contenido no cambió, el
   portal responde **`returnCode = 304`** (Not Modified) y la app reutiliza los
   datos que ya tiene en memoria/BD sin descargarlos otra vez.
4. Si cambió, llega el JSON nuevo y se actualiza la versión guardada.
5. `GetLiveData` y `GetNextColumn` también manejan 304, y además OkGo mantiene
   una caché HTTP en SQLite de las respuestas.

Resultado: el catálogo del día lo publica el servidor y cada dispositivo
descarga solo lo que cambió.

## 4. Por qué se siente fluida

- **Vídeo nativo**: ijkplayer con decodificación por hardware (MediaCodec), no
  un reproductor web.
- **Imágenes**: Glide con OkHttp (reutiliza conexiones, timeouts de 15 s) y
  **100 MB de caché en disco**; en equipos con poca RAM usa `RGB_565` y la mitad
  de memoria para caché.
- **Datos**: SQLite local para favoritos/historial + RxJava (con prioridad de
  hilos IO) para no bloquear la UI + respuestas 304 que evitan trabajo de red.
- **Red**: anet/HttpDNS mide y elige la mejor IP del dominio, con PCDN para el
  vídeo; keep-alive y HTTP/2 reutilizados.
- **Precarga**: eventos de «pre-cargar datos live» y EPG antes de entrar a la
  pantalla.

## 5. Por qué es tan versátil y manejable

Funciones detectadas (manifiesto, strings y modelos):

- TV en vivo con EPG y guía, VOD y series con temporadas/capítulos.
- Favoritos, historial, suscripciones, «mi lista».
- Multi-audio y subtítulos, ajustes de reproducción, PIP, descarga de subtítulos.
- Control parental con PIN, canales bloqueados y recuperación por email.
- Cuenta de usuario: email/teléfono, login por QR, varios dispositivos, cupones
  y membresía.
- USB, backup/restauración, búsqueda por voz, anuncios y push.
- UI de 10 pies (Leanback) escalable a cualquier resolución (auto-layout).

## 6. Carga rápida del catálogo

Resumen: **versión + 304** (no re-descarga), **caché de imágenes en disco**,
modelos JSON ligeros, conexiones reutilizadas, DNS inteligente, BD local y
precarga en segundo plano.

## 7. Replicación en XuPer TV Gama Edition

Lo que XuPer TV ya tenía (entradas 65 y anteriores de `ADAPTACION-PC.md`):

- Misma sesión del portal con pool de semillas y refresco diario de las raíces.
- Catálogo canónico versionado en `<userData>/catalog` (snapshots + manifiesto).
- Calentamiento del catálogo del portal y caché de TV en vivo.

Lo replicado ahora (entrada 117):

- `service/magis.js`: **caché persistente de versiones por raíz/página** en
  `<userData>/portal-cache/*.json` (`{version, items, at}`).
- Se envía `version=<hash>` al portal y, si responde **304**, se sirven los
  ítems guardados. Si hay un error de red y la caché es reciente (< 3 días), se
  usa igualmente (modo resiliente).
- Verificado en la app real: tras reiniciar, las seis raíces (featured, movies,
  series, anime, kids, free) reutilizaron la caché sin reescribirla (304 del
  portal) y la UI siguió mostrando el catálogo.

Siguientes pasos sugeridos (no aplicados aún):

- Versionar también `getLiveData` y la lista de categorías en vivo.
- Cachear los pósters en disco con cabeceras HTTP propias.
- Precargar la EPG de la categoría visible.

## 4. Reproductor en vivo (APK 4.34.4 y port webOS)

Lo que hace Hydra al abrir un canal en directo, comprobado en el código:

- **Reproductor nativo**: ijkplayer (FFmpeg + MediaCodec) con `live-streaming=1`,
  `delay-optimization=1`, `framedrop=1`, `skip_loop_filter=48`,
  `reconnect=1`/`reconnect_delay_max=5`, `timeout`/`get-av-frame-timeout` de
  20 s, `flush_packets=1`, `render-wait-start=1`, `http_multiple=0` y un búfer
  corto (`cache-buffer-duration` 2 s, `max-cache-buffer-duration` 4 s,
  `min-frames` 30). Es un reproductor de baja latencia, no de gran búfer.
- **Conexión**: `v4/startPlayLive` (canal, con reintento por columna y rotación
  de semillas hasta 3 veces) devuelve `liveAddressList`; se elige una dirección
  con `playCode` y `license`; `v15/getSlbInfo` (o `v14`) devuelve los CDN de
  vivo; se arma `http://<cflHost>/live/<playCode>.m3u8` con cabeceras
  `Content-Auth`, `Content-License`, `User-Agent: Ranger/4.9.4`, `App`,
  `App-Version` y `X-Buffer: 0`. Los demás hosts del CDN quedan como respaldo.
- **Sesión**: el portal entrega `heartBeatTime` (minutos) al entrar y la app
  envía `heartbeat` periódicamente; la respuesta puede renovar `userToken` y el
  tiempo disponible. No toca al stream, pero mantiene viva la sesión del portal.
- **Proxy del port webOS**: normaliza `#EXT-X-MEDIA-SEQUENCE` por URL de
  segmento; en canales 24/7 recorta 1-3 segmentos viejos según
  `TARGETDURATION`, ajusta MEDIA-SEQUENCE y DISCONTINUITY-SEQUENCE, conserva
  KEY/MAP y añade `#EXT-X-START:TIME-OFFSET=-15`; reintenta con SNI camuflado
  (CacheFly), cambio de protocolo, renovación de DNS por DoH y CDN alternativa.
- **App del port**: al zapear desmonta la señal anterior (`pause`,
  `removeAttribute("src")`, `load()`) y descarta resoluciones viejas con un
  contador; el vigilante de parón no hace seek en vivo (el demuxer nativo de
  webOS se rompe), reintenta 2 veces y recarga.

### Estado en XuPer TV

Ya replicado antes o en las entradas 129-131: DoH con proveedores múltiples,
rotación de IP, SNI camuflado, reintento de protocolo/DNS/CDN alternativo,
normalización de secuencia (129), reintentos 5xx y refresco de token (130),
recorte 24/7 + `EXT-X-START` y salida MPEG-TS con `resend_headers` (131),
zapeo con descarte de respuestas viejas y watchdog de directo.

No es portable a XuPer PC: el decodificador nativo de ijkplayer y su búfer de
2-4 s (XuPer usa Chromium con hls.js/mpegts.js/FFmpeg), ni el heartbeat del
portal, que requeriría una llamada `/api/portalCore/v5/heartbeat` con
`agreement` e `ip` que hoy no se emite.
