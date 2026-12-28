# Adaptación a PC — notas locales

Versión instalada: **Super TV PC 2.0.0** (paquete `XuperTV-PC-v2.0.0-win64.zip`, base `3.1.97`).
Carpeta: `C:\laragon\www\tvxuper\v2.0.0`.
Equipo: Windows 11, i7-6700 (4C/8T), 1920×1080 al 110 %, NVIDIA GT 730 (driver 475.14).

La v1.0.0 sigue intacta en `C:\laragon\www\tvxuper` por si hace falta volver atrás.

## Ajustes aplicados en la v2.0.0

1. **Bug `firstFocusable is not defined`**
   - Síntoma: `ReferenceError` al abrir/cerrar diálogos sin un elemento enfocado.
   - Archivo: `v2.0.0\data\resources\app\ui\js\desktop-compat.js`
   - Se agregó un helper global `firstFocusable()` que devuelve el primer elemento visible y enfocable.

2. **Actualización OTA de webOS desactivada en Windows**
   - Síntoma: la app ofrecía paquetes `.ipk` de webOS, imposibles de instalar en PC.
   - Archivo: `v2.0.0\data\resources\app\service\index.js` (handler `checkUpdate`).
   - En `win32` responde `updateAvailable: false`, conserva la versión actual y remite a los
     Releases de GitHub del port PC (`Jeremy200045/XuperTV-webOS-Desktop`).

3. **Ventana y acceso directo**
   - `%APPDATA%\Super TV\window-settings.json` con `"maximized": true`.
   - Acceso directo en el Escritorio: **`Super TV PC.lnk`**
     → `C:\laragon\www\tvxuper\v2.0.0\data\XuperTV 3.1.96.exe`,
     con "Iniciar en" `...\v2.0.0\data` (icono del ejecutable de la v2).
     Se eliminó el antiguo `XuperTV PC.lnk` de la v1.
   - Alternativa manual: `INICIAR XUPERTV 3.1.96.bat` en la raíz de `v2.0.0`
     (configura los mismos puertos y la ruta de FFmpeg).

4. **Perfil de GPU**
   - La v2 usa por defecto el perfil `nvidia`, adecuado para la GT 730.
   - Se puede cambiar desde la app o en `%APPDATA%\Super TV\gpu-profile.json`
     (`auto`, `nvidia`, `amd_intel`, `opengl`, `low_end`).

5. **Ayuda y Feedback convertido en guía de funcionamiento**
   - Se eliminó el bloque de contacto/QR y el botón "Ayuda" sin acción.
   - El panel muestra una guía en dos columnas: navegación general, botones de la
     barra superior, películas/series ("Ver más", ficha, temporadas y capítulos)
     y controles del reproductor (pausa, saltos, barra de tiempo, ajustes y salida).
   - Archivos: `ui/js/app.js` (función `nt.feedback`), `ui/css/help-guide.css` (nuevo)
     y `ui/index.html` (enlace al CSS).
   - Copias previas en `C:\laragon\www\tvxuper\backups\`:
     `app.js.before-help` e `index.html.before-help`.

6. **Sobre nosotros convertido en ficha técnica**
   - Se sustituyó la versión/actualizaciones por tres columnas: **Requisitos mínimos**
     (8 puntos), **Componentes y herramientas** (8 puntos) y **Recomendaciones** (10 puntos).
   - Se añadió un pie con el equipo de prueba: Windows 11 · i7-6700 · 8 GB · GT 730 ·
     1920×1080 al 110 %.
   - Archivos: `ui/js/app.js` (función `nt.about`), `ui/css/about-info.css` (nuevo)
     y `ui/index.html` (enlace al CSS y caché `app.js?v=3.1.97-about`).
   - Copias previas en `C:\laragon\www\tvxuper\backups\`:
     `app.js.before-about` e `index.html.before-about`.

7. **Menú lateral fijo y diseño adaptable a cualquier pantalla**
   - El menú queda siempre desplegado (`is-expanded`) aunque el puntero pase al
     contenido; se fuerza también `is-rail-open` y un fondo sólido legible.
   - Las pestañas de catálogo (Películas, Series, Kids, Anime…) se reacomodan a la
     derecha del menú con la clase `home-page-grid`: `left: 434.36px` (354 px de menú
     entre 0.815), `height: 1154px` y `zoom: 0.815`. La pestaña TV conserva su propia
     disposición de video en vivo.
   - Escalado global: `#app` se ajusta al viewport con `transform` (`scaleX`/`scaleY`);
     si la diferencia de aspecto es ≤6 % rellena la ventana (sin barras negras) y se
     recalcula con `resize`, `visualViewport`, `ResizeObserver`, `fullscreenchange`
     y una comprobación cada 800 ms.
   - Tamaño mínimo de ventana reducido a 640×360.
   - Archivos: `ui/js/app.js` (foco `kt`, clase `home-page-grid` y función de escalado),
     `ui/css/pc-layout.css` (nuevo) e `ui/index.html`; `main.js` y
     `ui/js/desktop-window.js` (mínimo 640×360).
   - Copias previas en `C:\laragon\www\tvxuper\backups\`:
     `app.js.before-fixed-rail`, `index.html.before-fixed-rail`,
     `main.js.before-fixed-rail` y `desktop-window.js.before-fixed-rail`.

8. **Reproductor 1/2 y selector de códec**
   - **Reproductor 1**: reproducción directa con HLS.js, mpegts.js o `<video>`, sin
     recodificar. Es el modo de menor consumo.
   - **Reproductor 2 (compatible)**: FFmpeg local convierte el video a **H.264** y el
     audio a **AAC**, con escala máxima de 1080p. En TV en vivo usa
     `/liveTs?src=<url>` (MPEG-TS); en VOD usa el relay `8795` con `video:"h264"`,
     conservando `?start=<segundos>`, las pistas de audio y los subtítulos.
   - **Selector Auto / H.264 / Original** en la barra flotante superior derecha del
     reproductor y en **Ajustes → REPRODUCTOR (PC)**. `Auto` respeta el reproductor
     elegido; `H.264` fuerza el Reproductor 2; `Original` fuerza el Reproductor 1 sin
     recodificar. Los botones antiguos de modo quedan ocultos para no romper `app.js`.
   - **Fallback automático**: si hay audio pero no imagen durante unos 8 s (cuatro
     comprobaciones de 2 s), cambia una sola vez por contenido al Reproductor 2 y avisa
     con un toast. También se puede cambiar manualmente en cualquier momento.
   - **Continuidad**: al cambiar de reproductor en VOD se conserva la posición actual
     (`currentTime` se traduce a `?start=<segundos>` en el relay).
   - La elección se guarda en `localStorage` (`xuper_player_prefs_v1`) y en
     `%APPDATA%\Super TV\playback-prefs.json`; el payload de `resolve` incluye
     `player` y `codec`, y el servicio cae a las preferencias guardadas si faltan.
   - Archivos: `ui/js/desktop-player.js` (nuevo), `ui/js/desktop-media.js`,
     `ui/js/app.js`, `ui/index.html`, `ui/css/pc-layout.css`, `service/index.js` y
     `service/ffmpeg-relay.js`.
   - Copias previas en `backups/`: `app.js.before-player2`,
     `service-index.js.before-player2`, `ffmpeg-relay.js.before-player2`,
     `desktop-media.js.before-player2` e `index.html.before-player2`.

9. **Flechas de desplazamiento de la lista de canales en vivo**
   - Las flechas superior e inferior de la lista de canales (pestaña TV) eran
     imágenes decorativas sin ninguna acción. Ahora son botones clicables: suben o
     bajan la lista aproximadamente un 80 % de su altura visible con desplazamiento
     suave, admiten Enter/Espacio y tienen una zona de clic ampliada.
   - Archivos: `ui/js/app.js` (creación de las flechas) y `ui/css/pc-layout.css`;
     caché de `app.js` y `pc-layout.css` actualizada en `ui/index.html`.
   - Copias previas en `backups/`: `app.js.before-live-arrows`,
     `pc-layout.css.before-live-arrows` e `index.html.before-live-arrows`.

10. **Mantenimiento dentro de Sistema**
    - Nueva entrada **Mantenimiento** en el grupo **Sistema** de Ajustes con cuatro
      acciones: **Limpiar temporales**, **Limpiar caché**, **Restablecer sistema** y
      **Reiniciar**. Cada tarjeta muestra su tamaño aproximado y una descripción.
    - **Limpiar temporales** borra únicamente entradas propias de la app en `%TEMP%`
      (prefijos `xuper`, `super tv` y `supertv`); nunca vacía `%TEMP%` completo.
    - **Limpiar caché** usa `session.clearCache()`, `clearCodeCaches({})` y elimina las
      carpetas de caché de Chromium. Tarda unos 8-9 s y muestra el estado ocupado.
    - **Restablecer sistema** conserva `xuper-session.json`, `xuper-seeds.json` y los
      canales; borra ajustes, historial, favoritos, addons, caché, `catalog-backup`,
      `ar_lista.m3u`, `xuper-proxy.json`, `gpu-profile.json` y `window-settings.json`.
      Al terminar reinicia la app automáticamente.
    - **Reiniciar** relanza la aplicación. Restablecer y reiniciar piden una segunda
      pulsación para confirmar y se cancelan solos a los 8 s; limpiar temporales y
      limpiar caché se ejecutan con una sola pulsación.
    - Implementado con IPC de Electron (`xuper:maintenance:info`,
      `xuper:maintenance:run`, `xuper:app:relaunch`) y el puente `preload.js`.
    - Archivos: `ui/js/app.js` (entrada de menú, icono, panel `nt.maintenance` y
      lógica de confirmación), `ui/css/pc-layout.css` (estilos `.mt-*`), `ui/index.html`,
      `main.js` (helpers e IPC) y `preload.js`.
    - Copias previas en `backups/`: `before-maintenance` y variantes `*.before-reset-test`.

11. **Listas M3U añadidas (Dibujos animados y Studio Ghibli Latino)**
    - Se agregaron dos listas al catálogo de addons de **Ajustes → Agregar Addons**:
      **Dibujos animados** (279 episodios) y **Studio Ghibli Latino** (23 películas),
      ambas servidas por `mametchikitty.github.io/Listas-IPTV`.
    - Quedan instaladas en la categoría **Addons M3U** del reproductor en vivo; los
      canales se cargan al abrir esa categoría y se reproducen con el reproductor
      normal (P1/P2).
    - La lista de Ghibli apunta a nodos `ia802200.us.archive.org` que ya no responden.
      El parser del servicio (`service/magis.js`) ahora reescribe cualquier URL
      `http(s)://ia<nnn>.us.archive.org/<n>/items/...` a
      `https://archive.org/download/...`, que sí funciona.
    - Archivos: `ui/js/app.js` (presets), `service/magis.js` (reescritura de URLs) y
      `ui/index.html` (caché `app.js?v=3.1.100-gama`).
    - Copias previas en `backups/`: `app.js.before-m3u-lists`,
      `index.html.before-m3u-lists` y `magis.js.before-m3u-lists`.

12. **Marca "Xuper TV Gama Edition 2027" e imagen de arranque**
    - La pantalla de inicio muestra la imagen `ui/images/welcome-hero.jpg`
      (1376×768, copia de `Gemini_Generated_Image_9z8yg09z8yg09z8y.jpg`) centrada a
      720×402 px, con sombra y borde azul; la mascota SVG y el logo pequeño quedan
      ocultos.
    - Textos de marca cambiados en la pantalla de inicio, el menú lateral, el título de
      la ventana (`main.js`), el diálogo de error de arranque y **Ajustes → Sobre
      nosotros**.
    - Las fuentes siguen siendo `format.json` (parte de la app web), sin recompilar:
      solo se editaron `ui/index.html`, `ui/css/desktop-patches.css`,
      `ui/js/app.js` y `main.js`.
    - `package.json` conserva `productName: "Super TV"` a propósito: `userData` es
      `%APPDATA%\Super TV` y renombrarlo perdería sesión, historial y ajustes.
      El nombre del EXE y del `.bat` (`3.1.96`) es solo cosmético.
    - Copias previas en `backups/`: `index.html.before-gama-brand`,
      `desktop-patches.css.before-gama-brand`, `app.js.before-gama-brand` y
      `main.js.before-gama-brand`.

13. **Pluto TV (canales en vivo)**
    - Entrada propia en la app: icono **Pluto TV** en el menú lateral derecho (junto a
      Buscar / Filtrar / Perfil), pestaña **PLUTO TV** en el menú lateral izquierdo y
      categoría **Pluto TV** en las píldoras de categorías del reproductor en vivo.
    - Al pulsar la pestaña **PLUTO TV** se muestra la lista de canales en la misma
      vista de inicio que la pestaña **TV**: vista previa a la izquierda y lista de
      canales a la derecha, sin saltar directamente al reproductor. Al volver a **TV**
      se restaura la lista original del portal. Si se pulsa un canal, reproduce.
    - Los canales se descargan de `https://i.mjh.nz/PlutoTV/es.xml.gz` (158 canales en
      español) y se cachean 6 horas en `service/pluto.js`.
    - **Ojo con las URLs**: el stitcher antiguo
      (`service-stitcher.clusters.pluto.tv/stitch/hls/channel/<id>/master.m3u8`)
      todavía responde 200, pero devuelve un clip de *takedown slate* para todos los
      países y regiones probados (ES, US, MX, AR, CL…). No sirve.
    - La reproducción real usa el playout nuevo:
      `https://ipv4.pluto.tv/api/tn/video/playout/v2/stitch/hls/channel/<id>/master.m3u8`
      con la cabecera `Authorization: Bearer <sessionJwt>`. Ese JWT se extrae del HTML
      renderizado en servidor de `https://pluto.tv/es/live-tv/` (no hacen falta cookies),
      dura unas 24 h y el servicio lo renueva solo cuando le quedan menos de 10 minutos.
    - El proxy HLS recibe la URL y la cabecera al resolver el canal
      (`resolveLive` con `streamUrl: "pluto:<id>"`), así que reescribe manifiestos,
      claves AES-128 y segmentos como con cualquier otra señal.
    - Estabilidad: `hlsChildUrl()` en `service/proxy.js` ya no llama a
      `url.resolve()` sin protección. Algunos manifiestos de Pluto traen URIs no
      estándar y provocaban `TypeError [ERR_INVALID_URL]` y el reinicio de la app;
      ahora hay respaldo con `new URL()` y, si falla, se deja la URI original.
    - Archivos: `service/pluto.js` (catálogo, token y `resolve`),
      `service/index.js` (rama Pluto en `resolveLive` y método `plutoChannels`),
      `ui/js/app.js` (menú, pestaña, categoría y `xpOpenPluto`) y `ui/index.html`.
    - Copias previas en `backups/`: `app.js.before-pluto`, `index.html.before-pluto` y
      `index.js.before-pluto`.

14. **Movie of the Night (MOTN): descartado**
    - Se evaluó la API `https://api.movieofthenight.com/v4` (cabecera `X-API-Key`).
      Devuelve metadatos y disponibilidad: título, sinopsis, reparto, póster, tráiler y
      enlaces a plataformas (Netflix, Apple TV, Movistar, SkyShowtime…).
    - **No devuelve ninguna URL de vídeo**: no se puede conectar al reproductor. Solo
      habría servido como sección informativa de "dónde verlo".
    - Decisión: **no se integra**. Pluto TV cubre el contenido en vivo gratuito y el
      catálogo/VOD del portal sigue igual.

15. **Plex TV (canales en vivo)**
    - Pestaña **PLEX TV** en el menú lateral izquierdo (debajo de PLUTO TV) y
      categoría **Plex TV** en las píldoras del reproductor en vivo.
    - Al pulsarla se carga la lista de canales en la vista de inicio, igual que
      PLUTO TV, con la pestaña resaltada. Al volver a **TV** se restaura la lista del
      portal.
    - El catálogo se obtiene de la guía de Plex
      (`https://epg.provider.plex.tv/lineups/plex/channels`) con un `X-Plex-Token`.
      El token público se toma de `https://i.mjh.nz/Plex/.channels.json`; también se
      puede usar un token propio con la variable `XUPER_PLEX_TOKEN` o el archivo
      `plex-token.txt` en `%APPDATA%\Super TV`. Se cachean 6 horas en
      `service/plex.js`.
    - Cada canal trae su `Media → Part → key` (master.m3u8 del playout de Plex) y se
      reproduce a través del proxy HLS con `streamUrl: "plex:<partId>"`.
    - **Estado de la reproducción (verificado el 2026-12-06)**: el catálogo funciona
      (240 canales en la región VE) y el `master.m3u8` responde HTTP 200 en todos los
      canales probados. El endpoint de variantes aplica un **límite por tasa (HTTP
      429)** sobre el token público compartido: tras un reposo se comprobó un canal
      completo (master 200 → variante 200 → segmento 200 de 1,9 MB), pero al hacer
      varias peticiones seguidas vuelve el 429. Por eso la reproducción en la app es
      intermitente con el token público. Con un token de cuenta Plex propia (variable
      `XUPER_PLEX_TOKEN` o `plex-token.txt` en `%APPDATA%\Super TV`) el límite es
      mucho más holgado. `https://app.plex.tv/desktop/` exige cuenta ("Conectarse"),
      así que no hay reproducción anónima desde el sitio.
    - Archivos: `service/plex.js`, `service/index.js` (método `plexChannels` y rama
      `resolveLive`), `ui/js/app.js` (pestaña, icono, categoría y `xpOpenPlex`), y
      `ui/index.html` (`app.js?v=3.1.102-plex`).

16. **Controles y conexiones (Ajustes → Sistema)**
    - Nueva entrada **Controles y conexiones** en el menú de ajustes, con tarjetas:
      **Control Bluetooth**, **Wi-Fi**, **Control universal**, **Controles de Smart
      TV**, **ONN TV** y **Probar control**.
    - Bluetooth y Wi-Fi abren el panel correspondiente de Windows mediante
      `shell.openExternal("ms-settings:...")` desde el proceso principal
      (`xuper:system:open-settings`, expuesto en `preload.js` como
      `openSystemSettings`). Si `openExternal` falla, se usa `cmd /c start` como
      respaldo.
    - Las tarjetas de control universal, Smart TV y ONN TV muestran la guía de
      conexión (receptor IR USB, HDMI-CEC, emparejamiento Bluetooth del mando ONN).
    - **Probar control** es un detector: al enfocarlo, muestra qué tecla llega a la
      app, útil para saber si el mando o control está conectado. Las teclas se
      consumen (salvo Esc) para no navegar mientras se prueba.
    - Archivos: `ui/js/app.js` (entrada de menú y panel `nt.controls`), `main.js`
      (IPC), `preload.js` y `ui/index.html`.

17. **Configuración global de reproducción: orden y botones 3D**
    - Se reorganizaron las filas del panel con más separación (pitch de 96 px en vez
      de 84) y se corrigió el solape de la fila **Estilo** con **Tamaño**.
    - El separador y la sección **Subtítulos** (título + interruptor) se movieron
      debajo del segundo separador, sin cruzarse.
    - Los botones de opción (`.pb-opt`) son ahora píldoras ovaladas con degradado,
      sombra inferior sólida, sombra proyectada, brillo interior y efecto de
      elevación al enfocar. El interruptor de subtítulos también lleva sombra.
    - La marca de seleccionado es un **punto dorado con centro blanco** (degradado
      radial) en lugar del escudo dorado con tilde; el texto baja a 21 px y los
      botones son más anchos para que las etiquetas largas no rocen el punto.

21. **Carga de listas IPTV Xtream en Addons y Actualizaciones**
    - El panel incluye servidor, puerto (opcional), usuario, contraseña y país
      (opcional), con el botón **Probar y añadir IPTV**.
    - `service/xtream.js` valida la cuenta con `player_api.php` y construye los
      canales en vivo con `get_live_categories` + `get_live_streams` (URLs
      `<servidor>/live/<usuario>/<clave>/<id>.ts`), útil cuando el panel no sirve
      `get.php`.
    - Las cuentas se guardan como addons con datos Xtream en
      `xuper_m3u_addons` y se cargan en En Vivo → Addons M3U junto a las M3U.
    - Probadas 8 cuentas de `line.queen-pro.cc`: todas responden Active en la API;
      la primera (`Xiaomi`) devuelve 19.681 canales en vivo.

22. **Pantalla completa en TV en vivo**
    - En pantalla completa, la barra de información del canal (menú y botones) ya
      no se oculta sola a los 5 s: permanece visible hasta salir de pantalla
      completa. En ventana normal se sigue ocultando automáticamente como antes.
    - También queda visible la barra de herramientas superior (Salir, Formato,
      Transmitir, Pantalla completa).
    - Archivo: `ui/js/app.js` (`jr()` comprueba la clase `is-fullscreen` del
      reproductor) y `ui/index.html` (`app.js?v=3.1.115-fullscreen`).

23. **Subtítulos e idioma en canales en vivo**
    - En el reproductor en vivo, la barra superior añade **CC** (subtítulos) y
      **Audio** (pista de idioma), solo en directo.
    - Usan el motor HLS (`window.__xuperHls`): `subtitleTracks`/`subtitleTrack` y
      `audioTracks`/`audioTrack`; si no hay pistas HLS, CC cae a los textTracks
      nativos del vídeo.
    - Atajos de teclado en vivo: **S** subtítulos, **A** audio.
    - El botón CC prioriza las pistas en **español latino** (`latam/419`) o español,
      después inglés y luego el resto; muestra «CC ES-LAT» cuando la pista es
      latina. Si el canal solo emite subtítulos en inglés no hay forma de generar
      español en vivo: los subtítulos dependen de lo que incluya la señal (no es
      un problema de códec).
    - Verificado en un canal Pluto en emisión: CC desactivado → «CC EN» (pista
      mostrada) → desactivado; Audio muestra «Audio ES»; la tecla S alterna.
    - Archivo: `ui/js/desktop-controls.js` (`desktop-controls.js?v=2.0.2`).

24. **Catálogo IPTV en el menú superior**
    - Nuevo botón en el menú superior que abre el catálogo de **todas** las listas
      M3U/M3U8 e IPTV (Xtream) instaladas: 89.312 canales únicos en la prueba.
    - Filtros por **género** (grupo del canal), **país** (detectado del nombre/grupo)
      y búsqueda por nombre; lista paginada de 200 en 200.
    - Al elegir un canal se abre en el reproductor en vivo.
    - Archivos: `ui/js/app.js` (bloque `xpOpenIptvCatalog`), `ui/css/desktop-patches.css`
      y `ui/index.html` (`app.js?v=3.1.124-iptvcat`).
    - Archivos: `ui/js/app.js` (posiciones), `ui/css/style.css` (posición de la
      sección de subtítulos) y `ui/css/desktop-patches.css` (estilos 3D).
    - `ui/index.html`: `app.js?v=3.1.103-playback` y
      `desktop-patches.css?v=2.0.3-gama`.

19. **Addons y Actualizaciones**
    - Se quitó **Compartir APP** del menú de ajustes y del acceso rápido de Mi cuenta.
    - **Agregar Addons** y **Actualizaciones** se unificaron en una sola entrada
      **Addons y Actualizaciones** (Sistema), con:
      - **Administrar Addons** (abre el gestor de listas existente).
      - **Buscar actualización** de la app (usa `checkUpdate`; en Windows informa
        que se actualiza desde GitHub Releases).
      - **Buscar listas M3U / IPTV**: consulta los repositorios de GitHub
        `Free-TV/IPTV` (playlists HLS por país) e `iptv-org/iptv` (streams M3U por
        país) y muestra 424 listas. Al seleccionar una se instala en
        **En Vivo → Addons M3U**.
      - **Añadir por URL**: instala cualquier enlace M3U/M3U8 propio.
      - Filtro por país o fuente y contador de resultados.
    - Servicio nuevo `service/m3u-catalog.js` (método `m3uCatalog`), con caché de
      30 minutos y aviso si GitHub limita las consultas (60/h por IP sin token).
    - `https://github.com/Free-TV/IPTV/blob/master/playlists/playlist_spain.m3u8`
      (raw) contiene **48 canales de TV española** en HLS, entre ellos RTVE (La 1,
      La 2, 24h, Teledeporte, Clan, TVE Internacional), Atreseries y Divinity. Se
      puede instalar desde el panel o abrir directamente en Addons M3U.
    - El **menú lateral de Ajustes** se compactó (tarjetas de 62 px, etiqueta de
      22 px, grupos más ajustados) para que las 11 entradas quepan sin scroll, sin
      cortes de texto y sin solapes.

20. **Controles y conexiones: estado y guía más abajo**
    - El estado y la guía de cada tarjeta se movieron debajo de las 6 tarjetas
      (antes se solapaban con la tercera fila). Ahora: tarjetas 174–521 px,
      estado 545–625 y guía 645–846, sin solapes.

18. **Control parental con contraseña**
    - Ajustes → **Control parental** ahora permite **crear** una contraseña de
      4 dígitos, **activar** el control con esa contraseña, **desactivarlo** (también
      pidiendo la contraseña) y **cambiarla** (pidiendo la actual y confirmando la
      nueva).
    - Al activarlo se oculta el contenido +18 (categorías, canales y títulos) y el
      interruptor «Contenido +18» queda bloqueado hasta desactivar el control.
    - La contraseña no se guarda en texto plano: se guarda un SHA-256 con sal
      aleatoria en `localStorage` (`xuper_parental_v1`). La comprobación se hace en
      el renderer con una implementación propia de SHA-256.
    - Si el control está activo, al arrancar la app se fuerza `adultEnabled=false`
      antes de cargar catálogos, así el contenido +18 no aparece nunca.
    - Entrada con PIN de 4 dígitos sobre las cajas `.pl-box` originales (reutilizadas)
      y botones ovalados 3D. La contraseña se puede escribir con el teclado físico o
      con las teclas numéricas del mando.
    - Olvido de contraseña: al no haber correo asociado, se recupera con
      **Mantenimiento → Restablecer sistema** (borra ajustes y reinicia).
    - Archivos: `ui/js/app.js` (panel `nt.parent` y bloqueo al inicio),
      `ui/css/desktop-patches.css` (estilos del PIN y botones) y `ui/index.html`
      (`app.js?v=3.1.104-parental`, `desktop-patches.css?v=2.0.4-gama`).

19. **Catálogo IPTV por listas: columnas y comprobación de señal**
    - El botón **Catálogo IPTV** del menú superior ya no mezcla todos los canales:
      muestra las listas instaladas (M3U/M3U8, Xtream y curadas) como tarjetas en
      varias columnas, con su tipo, URL o servidor y estado.
    - Al seleccionar una lista se cargan sus canales en el menú principal de canales
      (raíl derecho) y se cierra el catálogo.
    - Interruptor **Comprobar señal** (activado por defecto): antes de cargar se prueban
      todos los canales de la lista con 16 peticiones simultáneas y 3,5 s de espera
      máxima; solo se conservan los que responden y el resto se descarta. Si ninguno
      responde, avisa y no carga.
    - Se añadió el método `probeStream` en `service/index.js` (GET con User-Agent de
      navegador, cabecera Range, redirecciones y tiempo límite).
    - Archivos: `ui/js/app.js`, `ui/css/desktop-patches.css`, `ui/index.html`
      (`app.js?v=3.1.126-iptv-lists`, `desktop-patches.css?v=2.0.26-gama`) y
      `service/index.js`.


20. **Lista de canales completa y numerada + espaciado del menú lateral**
    - El raíl derecho de canales es virtualizado: se puede desplazar por **todos** los
      canales cargados (hasta 19.681 en una cuenta Xtream) mediante topes superior e
      inferior, manteniendo solo ~48 filas en memoria para que la app siga fluida.
    - Cada fila muestra su **número** (1..N) junto al logo, igual que el raíl del
      reproductor.
    - Los grupos del menú lateral («En vivo», «Explorar», «Tu biblioteca») quedan
      separados 30 px de sus botones, y se retiró el rótulo «OK Abrir · ◀ ▶ Navegar»
      del pie del menú.
    - Archivos: `ui/js/app.js` y `ui/css/desktop-patches.css`
      (`app.js?v=3.1.127-live-all`, `desktop-patches.css?v=2.0.27-gama`).


21. **Escalado automático a cualquier pantalla**
    - El lienzo de 1920×1080 se escala de forma uniforme cuando la relación de
      aspecto no es ~16:9 (tolerancia del 6 %): en 16:10, 21:9, 5:4 o ventanas
      pequeñas la interfaz se centra con barras negras en vez de deformarse.
    - En pantallas 16:9 (TV y monitores Full HD/4K) sigue ocupando el 100 %.
    - Se mantiene el seguimiento de cambios de tamaño: evento resize, ResizeObserver,
      orientación, pantalla completa y comprobación cada 800 ms.
    - Archivos: `ui/js/app.js` (`app.js?v=3.1.136-escalado-auto`).


22. **Paneles de Opciones: legibilidad, espaciado y ayuda actualizada**
    - Todos los paneles de Opciones llevan la nota explicativa justo bajo el título
      (sin solaparse ni recortarse) y textos ajustados: títulos 42 px, secciones
      18–19 px, filas 15 px y notas 13 px.
    - **Agregar y actualizaciones**: campos IPTV separados, botones «Guía y glosario»
      y «Revisar listas»; **Controles y conexiones**: tarjetas de 104 px y textos
      21/14/13 px; **Diagnóstico de red**: filas de 38 px e informes de 14 px.
    - **Control parental**: título 34 px, etiquetas 18 px, cajas del PIN 54 px y
      botones 15/16 px, con los bloques redistribuidos sin solapes.
    - **Configuración global**: nota bajo el título y filas con más separación
      (Reproductor, Calidad, Formato, Audio, Subtítulos, Idioma, Tamaño, Estilo).
    - **Mi cuenta**: nombre 30 px, insignias 14 px, etiquetas/subtítulos 14 px,
      valores 22 px y avatar de 92 px; se mantienen las 6 tarjetas de seguridad.
    - **Ayuda y funcionamiento**: contenido reescrito en 7 secciones y adaptado a la
      app actual (menú lateral, barra superior con Opciones, listas M3U/M3U8/Xtream,
      «Revisar listas» y «Comprobar señal», reproductor con S/A, P1/P2 y Modo Fluido,
      y seguridad); textos 27→19 px, 23→15 px y nota 18→13 px, con guía desplazable.
    - Archivos: `ui/js/app.js` (`app.js?v=3.1.145-ayuda`) y
      `ui/css/desktop-patches.css` (`desktop-patches.css?v=2.0.37-gama`).


## Verificación realizada en la v2.0.0

- Servicio local OK en `127.0.0.1:8915`; relay FFmpeg en `127.0.0.1:8795`.
- Sesión del portal lista (`session.ready = true`), TV en vivo reproduciendo HLS 1280×720.
- 74 categorías en vivo, incluidas Argentina, Latinoamérica, España, México, Colombia,
  Chile, Perú, Uruguay, EE. UU. y Brasil.
- Resolución VOD → MP4 fragmentado por FFmpeg y salto con `?start=<segundos>`.
  Prueba HEVC Main 1280×640: HTTP 200, remux FFmpeg correcto.
- Decodificación por hardware confirmada: `D3D11VideoDecoder`, 0 frames perdidos.
- Guía de "Ayuda y Feedback" verificada a 1920×1080 con escala 110 %: entra completa,
  sin scroll, solapamientos ni desbordes.
- "Sobre nosotros" verificado a 1920×1080 con escala 110 %: 8 requisitos, 8 componentes
  y 10 recomendaciones; las tres columnas y el pie entran sin scroll ni solapamientos.
- Menú fijo verificado: al enfocar o pasar el puntero por un bento, el menú sigue
  desplegado (`is-expanded`), el fondo queda visible y la pantalla conserva `is-rail-open`.
- Contenido reacomodado verificado en PELÍCULA: menú de 294 px, contenido desde 312 px,
  sin solapamientos y con el borde derecho ajustado al de la app.
- Rueda del mouse: tres pasos bajan 140 px cada uno (0 → 141 → 281 → 422) y dos pasos
  suben 140 px (422 → 281 → 141).
- Navegación con flechas: el contenido acompaña al elemento enfocado
  (0 → 87 → 364 → 732 → 1142 → 1573) sin quedar tapado por el menú.
- Escalado verificado a 1597×875, 1366×768 y 946×506: `#app` ocupa exactamente el
  viewport de la ventana (`fill: true`).
- Sin errores de renderer/arranque en el log tras los ajustes.
- Arranque limpio sin puerto de depuración, ventana maximizada.
- Reproductor 2 verificado con FFmpeg local: fuente 1920×1080 → H.264 Constrained
  Baseline 1920×1080 + AAC 48 kHz; relay VOD con `video:"h264"` → MP4 H.264 1080p +
  AAC, duración 6,06 s.
- `resolve` real del portal (`xuper-masterplan`) devuelve el relay con `video:"h264"` y
  las pistas de subtítulos; el CDN `p7.vimeos.zip` no responde desde esta red
  (limitación externa), por lo que la reproducción final no se pudo completar.
- Barra flotante verificada a 1746×918 (1920×1080 al 110 %): P1/P2/códec visibles arriba
  a la derecha; **Ajustes → REPRODUCTOR (PC)** ocupa 1593 px y entra sin recortes.
- Fallback automático simulado (audio avanzando, `videoWidth = 0`): tras ~10 s cambia de
  P1/Auto a P2/Auto, actualiza la UI y muestra el toast; no repite para la misma URL.
- Persistencia y hooks: P1/P2 y Auto/H.264/Original actualizan
  `window.X.streamMode/streamPlayer/streamCodec`, `localStorage` y
  `playback-prefs.json`; P2 en vivo reescribe `.ts` y `.m3u8` a `/liveTs`, y
  Original/P1 usan la URL directa.
- Pruebas CDP sin excepciones en el renderer; `node --check` correcto en los archivos
  modificados. Preferencias finales restauradas a `player: 1`, `codec: "auto"`.
- Flechas de canales verificadas en la pestaña TV: clic real en la flecha inferior
  desplaza la lista de 0 → 507 → 1015 px y la superior la devuelve a 507 → 0; no cambia
  de canal, pestaña ni foco. La zona de clic ampliada también responde 9 px fuera del
  icono visible.
- **Mantenimiento** verificado: limpiar temporales eliminó `%TEMP%\xuper-relay.log`
  (871 B); limpiar caché liberó unos 313,8 MB (quedaron ~8,6 MB y bajó a ~95,9 MB con
  uso normal); restablecer mostró la confirmación, se canceló sola a los 8 s y al
  confirmar reinició con sesión local nueva, historial vacío y prefs por defecto,
  conservando `xuper-session.json`; reiniciar relanzó la app con servicio `8915` y
  relay `8795` activos y `player:1`, `codec:"auto"`.
- Panel de Mantenimiento revisado a 1746×918: título y nota en la misma fila (nota a la
  derecha, sin solape), cuatro tarjetas alineadas, estado y ayuda sin recortes.
- Listas nuevas verificadas: `fetchM3u` devuelve 279 canales de Dibujos animados y 23 de
  Studio Ghibli Latino; las 23 URL de Ghibli salen reescritas a `archive.org/download`.
  Reproducción real comprobada con *Las aventuras de Tintin - E1* (480×360) y
  *Cuentos de Terramar* (640×360), ambos con audio y vídeo avanzando.
- Preferencias restauradas a `player: 1`, `codec: "auto"` tras las pruebas.
- Marca verificada a 1746×918: la imagen de arranque carga (`naturalWidth` 1376×768) y
  ocupa 654,7×341,7 px en pantalla, con el nombre justo debajo (26 px de separación) y
  sin solape con versión, loader ni la línea inferior. El título de la ventana y de la
  página es "Xuper TV Gama Edition 2027". En inicio, el rótulo
  "Xuper TV GAMA EDITION 2027" termina en x≈980 y los iconos empiezan en x≈1257.
- **Pluto TV** verificado a 1746×918: el botón del menú derecho y la pestaña izquierda
  cargan los 158 canales en español y abren el reproductor con el raíl de canales.
  Se probaron tres canales seguidos (*¡Llama a la Comadrona!*, *Águila Roja*,
  *Alice Nevers*, *Barbie & Friends*): vídeo 1216×684, `readyState 4`, tiempo
  avanzando y contenido distinto en cada canal (brillo medio 46 y 112, cientos de
  colores), sin errores en consola. El `sessionJwt` se renueva solo y el cambio de
  canal re-resuelve la URL con la cabecera `Bearer` correcta.
- Se descartó el stitcher antiguo tras comprobar que devuelve el mismo *takedown slate*
  en ES, US, MX, AR y CL incluso con `X-Forwarded-For` de la región.
- **Pestañas PLUTO TV y PLEX TV** verificadas: al pulsarlas, la lista de canales se
  muestra en la vista de inicio (preview + lista a la derecha) y la pestaña queda
  resaltada; al volver a **TV** se restaura la lista del portal (La Granja VIP 1 HD…) y
  se quita el resaltado. Se añadió un contador de generación para que una carga
  asíncrona tardía no pise la lista restaurada.
- **Pantalla completa**: el botón «✕ Salir pantalla completa» del reproductor ahora
  sale también de pantalla completa y abandona el reproductor. Antes el «← Salir»
  enviaba el evento Escape a `window`, pero la app escucha en `document`, así que no
  hacía nada; ahora se envía a `document` y se repite hasta salir del reproductor.
  Verificado: fs `true → false` y pantalla `player → home`.
- **Controles y conexiones**: el panel renderiza las 6 tarjetas; el detector captura
  teclas (probado con `ArrowUp` → «Botón detectado: ArrowUp (código 38)»); el IPC
  `openSystemSettings("bluetooth")` devuelve `{ok:true, uri:"ms-settings:bluetooth"}`
  y `openSystemSettings("no-existe")` responde «Panel no soportado».
- **MovieZone**: resolución verificada de película (`Obsesión`, `p6.vimeos.zip`),
  otra película (`p7.vimeos.zip`) y serie (`s1.vimeos.net`), todas con cabecera
  `X-XVS-Playback`. A través del proxy de la app: master 200 (8 KB) → variante 200
  (412 KB) → segmento 200 (516 KB). Un anime de prueba falló porque todos sus embeds
  están caídos, no por la app.
- **Control parental**: probado crear PIN 1234 → activar con PIN incorrecto
  (rechazado) → activar con 1234 (control activo y +18 oculto) → interruptor +18
  bloqueado → desactivar con 1234 → cambio de contraseña a 5678 → activar con 5678.
  Con el control desactivado, el interruptor +18 vuelve a alternar normalmente.
  Corregido el solape del interruptor «OFF» con la etiqueta «Contenido +18»:
  ahora el interruptor queda a la derecha (x 707–800) y la etiqueta termina en
  x 673, alineados verticalmente.
- **Actualizaciones**: el menú ya no muestra Compartir APP y sí Addons y
  Actualizaciones. El catálogo M3U devolvió 424 listas (Free-TV + iptv-org), el
  filtro «españa» mostró las dos fuentes de España, la instalación de prueba
  apareció en `xuper_m3u_addons` (y se retiró después), y la búsqueda de
  actualización de la app respondió con la versión actual y la nota de GitHub
  Releases. El botón Administrar Addons abre y cierra el gestor correctamente.
- **Menú lateral de Ajustes**: con las 11 entradas, el menú mide 1080/1080 (sin
  scroll), sin etiquetas ni descripciones recortadas y sin solapes entre tarjetas.
- **Sobre nosotros**: la introducción muestra «Xuper TV Gama Edition 2027 ·
  Creado por Javier Gamardo · 100% gratis · Port nativo para Windows…».
- **Mi cuenta**: se quitó el número de dispositivo (TV-…), la insignia LG WEBOS y
  VIP PREMIUM; ahora muestra «Xuper TV Gama Edition» con las insignias
  «100% GRATIS» y «GAMA EDITION 2027». También se retiró la tarjeta
  «Almacenamiento Local Seguro».
- **Menú superior**: HISTORIAL pasó del menú lateral izquierdo a la fila superior
  (junto a Buscar, Filtrar, Pluto TV y Mi cuenta), con botones 3D (degradado,
  relieve, sombra y elevación al enfocar) y tooltip con el nombre al pasar el
  ratón. Se añadieron **Favoritos** y **Todos los canales** (7 iconos en total) y
  se ocultaron los 4 botones rápidos de la TV en vivo del inicio
  (Buscar/Favoritos/Todos/Categorías), dejando la lista con sus flechas de
  desplazamiento arriba y abajo.


- **Catálogo IPTV por listas** verificado a 1746×918: 25 listas instaladas en 5
  columnas; al elegir «España - Canales Nacionales y TDT» cargó 319 canales en el menú
  de canales (48 filas visibles) y cerró el catálogo. Con comprobación activada,
  «Dibujos animados»: 279 canales → 279 comprobados → 195 cargados y 84 sin señal
  ocultados (aviso en pantalla).
- **Revisión de las 16 listas M3U/M3U8** (muestra de 12 canales por lista): todas
  responden HTTP 200. Responden 12/12: Colombia, Chile, Series, Deportes y Dibujos
  animados. México y Argentina: 4/12 sin señal. Animación: 8/12 bloqueados. Studio
  Ghibli Latino: los 23 canales responden desde la app (las URLs se reescriben a
  archive.org/download; las originales del .m3u tardan más de 12 s). MyUltraTV:
  42.645 canales, 12/12 bloqueados (403) en la muestra.


- **Lista de canales completa y numerada** verificada: con la cuenta Xtream
  «Queen Pro · Xiaomi» (19.681 canales) la fila inicial es la 1 y al desplazarse hasta
  el final aparecen las 19.634–19.681; solo se mantienen 48 filas en el DOM y la altura
  de desplazamiento es la de la lista completa (2.361.599 px). En «España - Canales
  Nacionales y TDT» (319 canales) el desplazamiento llega al canal 319.


- **Escalado adaptativo** verificado a 1366×768, 1920×1080, 1920×1200, 3440×1440,
  1280×1024, 3840×2160 y 800×600: la interfaz queda siempre dentro de la ventana;
  a 16:9 ocupa todo y en el resto de relaciones se centra sin deformar
  (p. ej. 3440×1440 → 2560×1440 centrada; 1280×1024 → 1280×720 centrada).


- **Paneles de Opciones verificados por CDP**: Control parental y Configuración global
  sin solapes entre título, nota, etiquetas y botones; Mi cuenta con nombre de 30 px,
  insignias de 14 px y valores de 22 px; Ayuda y funcionamiento con 7 secciones y
  tamaños 19/15/13 px. `app.js` pasa `node --check` y la app arranca sin errores.


## Limitación externa detectada

El proveedor MovieZone: los hosts `*.vimeos.zip` **sí responden** desde esta red (se
comprobó `p2`–`p7.vimeos.zip`, además de `vimeos.net` y `videoapp.zip`). El problema real
era que los embeds de vimeos.net entregan primero un formulario anti-bot
(`pg_challenge`) y el reproductor real esconde la URL del CDN en
`CONFIG.pgRuntimeGrant`, que exige la cabecera `X-XVS-Playback` en todas las peticiones
de media. `service/moviezone.js` ahora envía ese formulario, lee la autorización y la
pasa al proxy, que la reenvía al master, variantes, segmentos y claves. Verificado en
la cadena completa a través del proxy de la app (master 200 → variante 200 → segmento
200). Algunos títulos siguen sin responder porque todos sus embeds están caídos
(p. ej. un anime con «Contenido no disponible» en videoapp.zip y solo un bootstrap JS
en vimeos.net); eso depende del contenido, no de la app.

El servidor `tv.m3uts.xyz` (usuario `m`, contraseña `m`) responde a la API tipo Xtream
(`player_api.php`) con 496 canales en vivo, 14.848 películas y 4.606 series, pero **no
expone ninguna URL de reproducción**: `get.php` y las rutas `/live/...` devuelven 404, y
los puertos 8080/8443 responden 521 de Cloudflare. Solo 5 de los 496 canales traen una URL
directa. Por eso esa lista no se puede usar todavía; hace falta el enlace de lista o el
puerto exacto que da el proveedor.

## Si se vuelve a descomprimir el ZIP

Reaplicar los puntos 1 y 2 (el 3 y 4 son configuración de usuario) o conservar esta carpeta
`v2.0.0\data\resources\app` ya adaptada.

- Log de diagnóstico: `%APPDATA%\Super TV\desktop.log`
- Log del relay: `%APPDATA%\Super TV\xuper-relay.log`
- Puertos: `8915` (servicio) y `8795` (relay). Solo puede correr una instancia (v1 o v2).
- El ejecutable y el `.bat` conservan el nombre heredado `3.1.96`; es solo cosmético.

## Ajustes de imagen del reproductor y marca sin año

25. **Marca «Xuper TV Gama Edition» y controles de imagen en el reproductor**
    - Se retiró «2027» de la marca en toda la interfaz: título de la ventana,
      pantalla de inicio, crédito del inicio, pantalla de transmisión y ficha de
      Requisitos. Ahora es **Xuper TV Gama Edition**. `productName` sigue siendo
      «Super TV» para no perder `%APPDATA%\Super TV`.
    - El panel de ajustes del reproductor (botón ↓ sobre el vídeo) añade una fila
      **ZOOM** con **− Alejar 2 niveles** y **+ Ampliar 2 niveles**: cada pulsación
      cambia 2 niveles (10 %) y el rango va de 50 % a 200 %.
    - Nueva fila **IMAGEN** con **brillo**, **contraste**, **saturación**
      (0–200 %, pasos de 10) y **matiz** (−180° a 180°, pasos de 15°), más el botón
      **Restablecer valores**.
    - La fila **RELACIÓN DE ASPECTO** renombra sus opciones: **Panorámico** (16:9) y
      **Estándar 4:3**, conservando Pantalla completa y Normal.
    - En PC, el **clic derecho sobre la pantalla del vídeo** abre o cierra el panel
      de ajustes (equivale a la tecla Menú). Se habilitó también en **TV en vivo**:
      antes el panel solo se abría en VOD con la flecha abajo o la tecla Menú.
    - El zoom se aplica con `transform: scale()` sobre `#player-video`; los ajustes
      de imagen, con `filter: brightness() contrast() saturate() hue-rotate()`.
      Se guardan en `localStorage` (`xuper_video_tune_v1`) y se restauran al abrir.
    - Archivos: `ui/index.html`, `ui/js/desktop-video-tune.js` (nuevo),
      `ui/css/desktop-patches.css`, `ui/js/app.js` (marca de Requisitos) y
      `main.js` (título de la ventana).
    - Verificado por CDP sobre la app en marcha: las filas nuevas aparecen en el
      panel, la navegación con flechas y OK funciona (zoom 120 %, brillo 110 %,
      restablecer a 100 %), «Panorámico» aplica `aspect-16-9` y «Estándar 4:3»
      aplica `aspect-4-3`, sin errores en el renderer. El clic derecho abre el panel
      en VOD y en TV en vivo (zoom 110 % comprobado en vivo) y lo cierra al
      repetirlo.

26. **PIP · segunda pantalla en el reproductor**
    - Nueva fila **PIP · SEGUNDA PANTALLA** en los ajustes del reproductor:
      **Activar PIP**, **Canal siguiente** y el nombre del canal en miniatura.
    - Al activarlo se abre un segundo `<video>` arriba a la derecha (640×360,
      `object-fit: contain`) con otro canal. Pide el proxy HLS del canal a
      `resolveLive` del servicio local y usa su propio reproductor HLS.js o
      mpegts.js, independiente del principal.
    - El PIP está siempre silenciado: el canal a pantalla completa conserva su
      audio. Con PIP activo, la lista de canales se despliega automáticamente
      debajo de la segunda pantalla (640×532, a la derecha), con el fondo
      transparente para ver el vídeo de fondo.
    - El PIP limita el HLS a 720p cuando el canal ofrece varios niveles (menos
      carga de decodificación); si solo hay un nivel, usa el que exista.
    - Con la lista abierta, al desplazarse el canal enfocado se carga en el PIP
      (retardo de 400 ms) y **Enter no cambia el canal principal**: el principal se
      mantiene hasta elegir otro canal en la miniatura.
    - **Doble clic** sobre el PIP: ese canal pasa al reproductor principal a pantalla
      completa, con sonido, y el PIP se cierra. Al salir de la pantalla del
      reproductor, el PIP se detiene solo.
    - Se expusieron `playChannel`, `currentChannel`, `openChannels` y
      `closeChannels` en `window.__xuper` para que el PIP pueda cambiar de canal y
      cerrar la lista.
    - Archivos: `ui/index.html`, `ui/js/desktop-pip.js` (nuevo),
      `ui/css/desktop-patches.css` y `ui/js/app.js`.
    - Verificado por CDP: PIP en el canal 35 con el principal en 26; al enfocar el
      38 el PIP cambia y el principal sigue en 26; Enter real interceptado (sin
      cambio de principal); doble clic pasa el 38 a principal con audio y cierra el
      PIP; fondo de la lista `rgba(0,0,0,0)`; interruptor del panel de ajustes
      probado (activar y desactivar).

27. **TV en vivo en el Reproductor 2: «No se pudo abrir el stream (código 4)»**
    - Síntoma: con el Reproductor 2 activo, los canales en vivo no abrían y
      aparecía el error de vídeo código 4 (`MEDIA_ELEMENT_ERROR`,
      `DEMUXER_ERROR_COULD_NOT_OPEN`), también al entrar en pantalla completa.
      Con el Reproductor 1 el mismo canal reproducía bien.
    - Causa: el endpoint `/liveTs` lanza FFmpeg sobre el manifiesto HLS del proxy
      local. El demuxer HLS de FFmpeg rechazaba las URLs de segmentos del proxy
      (no tienen una extensión de la lista permitida) con el aviso
      `URL ... is not in allowed_segment_extensions`, así que FFmpeg terminaba
      sin producir ningún byte y mpegts.js abortaba con código 4.
    - Solución: añadir `-extension_picky 0` a los argumentos de FFmpeg de
      `/liveTs` en `service/index.js` (desactiva la comprobación de extensión del
      demuxer HLS).
    - Verificado: `/liveTs` entrega MPEG-TS (unos 3,1 MB en 15 s) y el canal 13
      (AXN WHITE HD) reproduce 1280×720 con Reproductor 2, en ventana y en
      pantalla completa, sin error.
    - Archivo: `service/index.js`.

28. **Código 4 con PIP activo: el proxy cerraba el stream del canal principal**
    - Síntoma: con PIP activo en TV en vivo, sobre todo al entrar en pantalla
      completa, el vídeo principal podía fallar con «No se pudo abrir el stream
      (código 4)» o quedarse pausado.
    - Causa: `service/proxy.js` mantenía **un solo** upstream activo
      (`activeToken !== n && killActiveStreams()`). Cada petición del segundo
      reproductor mataba la conexión del principal y viceversa, así que HLS.js
      agotaba reintentos y el elemento de vídeo terminaba en error.
    - Solución: se sustituyó por una lista LRU de hasta **dos tokens activos**
      (`touchToken`): el principal y el PIP conviven y solo se descarta el token
      menos usado cuando aparece un tercero. Cada conexión guarda su token para
      poder cerrarla de forma selectiva.
    - Verificado en pantalla completa con PIP activo en otro canal durante 24 s:
      ambos vídeos (principal 1080p por P2 y PIP 720p) siguen reproduciendo, sin
      error de media ni pausa; al hacer doble clic en el PIP, el canal pasa al
      principal con audio y la lista se cierra.
    - Archivo: `service/proxy.js`.

29. **PIP eliminado**
    - A petición del usuario se retiró la segunda pantalla PIP: el vídeo
      secundario, la fila de ajustes, el script `desktop-pip.js`, sus estilos y
      la API `playChannel`/`openChannels` añadida a `window.__xuper`.
    - Se conservan las correcciones independientes: `-extension_picky 0` en
      `/liveTs` (punto 27) y el proxy con hasta dos streams concurrentes
      (punto 28).

30. **Listas M3U curadas integradas en Addons M3U**
    - Se probaron las 5 listas de iptv-org (español, Colombia, series,
      documentales y animación): 3.200 canales únicos, **2.420 con señal** y 780
      caídos. Los archivos están en `C:\laragon\www\tvxuper\m3u-curadas\` y el
      proceso se repite con `curar.js`.
    - El servicio local sirve las listas curadas en
      `http://127.0.0.1:8915/m3u/<nombre>.m3u` desde `service/m3u-curadas/`
      (ruta estática añadida al puente HTTP).
    - Se agregaron 5 presets a las listas recomendadas de Addons:
      «Español · lista curada» (1.843), «Colombia» (137), «Series» (399),
      «Documentales» (179) y «Animación» (133).
    - Verificado: el método `fetchM3u` del servicio devuelve exactamente esos
      canales para las 5 URLs.
    - Archivos: `service/index.js`, `service/m3u-curadas/` (5 listas),
      `ui/js/app.js` y `ui/index.html`.

31. **Cuenta Xtream tv.m3uts.xyz (m/m): catálogo sin reproducción**
    - La API responde con 14.901 películas, 4.606 series y sus categorías, pero
      no expone URLs de reproducción: `/movie/...` y `/series/...` dan 404,
      `get_series_info` viene vacío y no hay categorías en vivo (`get_live_categories`
      da 404). Los puertos 8080/8443 siguen respondiendo 521 de Cloudflare.
    - No se agregó a Addons ni a Destacados para no crear fichas que no se pueden
      reproducir. Hace falta el enlace M3U real o el puerto/ruta de reproducción
      que entregue el proveedor.

32. **TV en vivo de tv.m3uts.xyz integrada en Addons M3U**
    - Magma Player (app Android en WSA) tiene la playlist Xtream
      `http://tv.m3uts.xyz` (m / m). Su reproducción en vivo usa
      `POST /stream/gen/<id>`, que devuelve
      `http://tv.m3uts.xyz/stream/secure/<token>/<id>.m3u8` (HLS), con los
      segmentos en `ts*.tvcluboficial.com` (CORS abierto).
    - El token debe estar **activado por una sesión real de Magma**: los tokens
      generados sin activación devuelven un bucle promocional
      (`magma_playstore`).
    - Se generó `tv-m3uts-live.m3u` con los 497 canales (nombre, logo, grupo) y se
      sirve en `http://127.0.0.1:8915/m3u/tv-m3uts-live.m3u`. Se añadió el preset
      **TV en vivo · tv.m3uts.xyz** a Addons M3U.
    - Regeneración: `node m3u-curadas\generar-tv-m3uts.js <token>`. El token
      caduca; para obtener otro hay que capturar el tráfico de Magma (tcpdump en
      WSA) mientras reproduce un canal.
    - Las películas y series se reproducen en Magma con enlaces a embeds
      externos (hgplaycdn, playmogo, vidhidefast…), no con este endpoint, así que
      no se pueden integrar en Destacados directamente.
    - **Retirada a petición del usuario (14/12/2026)**: se eliminó el preset
      «TV en vivo · tv.m3uts.xyz», la entrada instalada y el archivo M3U servido.

33. **Soporte Xtream Codes ampliado (Fase 1, servicio)**
    - Se revisó IPTVnator (`github.com/4gray/iptvnator`) para tomar su modelo de
      Xtream: API completa, URLs de reproducción, EPG, catch-up y cabeceras.
    - `service/xtream.js` se reescribió manteniendo `normalize`, `test` y
      `getChannels`:
      - Información de cuenta con respaldo (`get_account_info`, `get_profile`,
        petición simple) y validación por catálogo cuando el panel no expone la
        cuenta.
      - Catálogos de en vivo, películas y series (categorías + elementos).
      - Fichas `get_vod_info` y `get_series_info` con temporadas y capítulos.
      - EPG corta, EPG completa (con respaldo del error tipográfico
        `get_simple_date_table`) y XMLTV.
      - URLs `/live/...{m3u8|ts}`, `/movie/...`, `/series/...` y catch-up
        (`streaming/timeshift.php` y `/timeshift/...`).
      - Cabeceras por lista (User-Agent, Referer, Origin), redirecciones,
        gzip/deflate y tiempos de espera.
    - Nuevo método del servicio `xtreamApi` con `op`: `account`, `test`, `live`,
      `vod`, `series`, `vodInfo`, `seriesInfo`, `shortEpg`, `fullEpg`, `xmltv` y
      `url`.
    - Verificado sobre tv.m3uts.xyz: 496 canales en vivo, 14.903 películas y
      4.606 series a través de `xtreamApi`.
    - Pendiente (Fase 2): interfaz de catálogo Xtream en la app (películas,
      series, ficha, búsqueda) y EPG/catch-up en la lista de canales.

34. **Catálogo Xtream en la app (Fase 2)**
    - Nuevo botón **Catálogo Xtream** en la barra superior de inicio (a la derecha
      del último icono), navegable con las flechas y OK.
    - Superpuesto propio (`desktop-xtream.js` + estilos `.xt-*`): pestañas
      Películas/Series, selector de cuentas Xtream instaladas, chips de
      categorías, búsqueda por título, rejilla paginada de 60 en 60 y ficha
      lateral.
    - Ficha de película con carátula, sinopsis, reparto, duración y
      «Reproducir»; ficha de serie con temporadas y capítulos.
    - La reproducción usa `window.__xuper.playVod` (expuesto en `app.js`), que
      abre el reproductor VOD normal; al salir se vuelve al inicio con el foco en
      el botón.
    - Navegación propia con teclado (flechas, OK, Back) y ratón; los eventos se
      capturan para que la app de fondo no se mueva.
    - Verificado con una cuenta Xtream instalada: 41.929 películas y 9.914
      series, filtros y búsqueda, ficha de película y de serie (2 temporadas, 16
      capítulos), reproducción de película (`readyState` 4) y retorno al inicio.
    - Si el panel no ofrece la ficha (`get_vod_info` responde 404), se reintenta
      una vez y se muestra la información básica del catálogo con reproducción
      opcional, en vez de un error bloqueante.
    - Al abrir el catálogo se **pausa y silencia** la TV en vivo (o cualquier
      vídeo en reproducción) y al cerrarlo se reanuda. Si se elige un contenido,
      la pausa se libera sin reanudar la TV y se reproduce lo elegido.
    - La reproducción VOD Xtream pasa por el relay local (`relayUrl`): copia el
      vídeo y convierte el audio a AAC, porque Chromium no decodifica AC-3,
      E-AC-3 ni DTS. Verificado con una película MKV: antes 0 bytes de audio,
      ahora audio decodificado con `readyState` 4.
    - Selector de audio en el reproductor: `probeMedia` sondea las pistas con
      FFmpeg, se elige **español/castellano por defecto** si existe y el botón
      **Audio** permite cambiar de pista conservando el minuto
      (`?a=<pista>&start=<seg>`). Verificado con una película de 10 pistas:
      arranca en SPA y el cambio de pista sigue reproduciendo.

36. **Curado de todas las listas M3U del catálogo**
    - `m3u-curadas/curar-catalogo.js` descarga cada lista instalada por
      `fetchM3u`, prueba sus canales (32 en paralelo, 6 s máximo) y escribe
      `<id>-curada.m3u` en `service/m3u-curadas`.
    - Se agregaron 16 listas **«· curada»** junto a las originales (ambas quedan
      en Addons M3U): **8.634 canales vivos** en total. Ejemplos: SuperXLatino
      3.399/5.080, Latinoamérica 1.815/2.483, Música 608/782, España 247/314,
      Ghibli 23/23.
    - Las cuentas Xtream no se curaron: no son listas M3U estáticas y sus
      ~200.000 canales en vivo tardarían horas y castigarían a los proveedores.
    - La comprobación de señal de la app pasó de 16 en paralelo con 3,5 s a
      **12 en paralelo con 5 s** para no descartar canales lentos (la lista
      curada de SuperXLatino respondía 39/40 con 6 s y solo ~89 % con 3,5 s).

177. **Corregidos los congelamientos de los canales de SotoFlix (revisión profunda)**
    - Reporte del usuario: los canales cargados de la lista de SotoFlix se
      congelaban mucho. Se reprodujo con depuración CDP/red y se encontraron
      cinco causas encadenadas:
    - **1) P2/H.264 roto por el worker de mpegts**: con el códec H.264
      activo, `desktop-media.js` carga `/liveTs` con `mpegts.js` y
      `enableWorker: true`; las XHR del worker salen sin el token local
      `X-Xuper-Token`, el servicio respondía **403** y el reproductor repetía
      «Se cortó la señal del canal. Reintentando…» hasta caer a HLS directo
      (~15 s de espera por canal). Se desactiva el worker solo para
      `/liveTs` (`enableWorker: !alreadyTranscoded`): la petición pasa a la
      ventana principal y `desktop-local-auth.js` añade el token.
    - **2) Secuencia y URL de segmentos Xuper cambiantes**: `portal.sotoff.me`
      devuelve en cada refresco 6 segmentos con
      `#EXT-X-MEDIA-SEQUENCE` saltando +6 y URLs firmadas con `t=` nuevo.
      `normalizeHlsMediaSequence` de `proxy.js` buscaba `rd=` en la URL del
      segmento, pero `rd=N` está en la línea `#EXT-SEGMENT:.../rd=N`; al no
      encontrarlo usaba la URL completa (con `t=` cambiante) como clave, la
      secuencia saltaba, HLS.js saltaba fuera del búfer y se congelaba. Ahora
      se extrae `rd` de `#EXT-SEGMENT` para numerar cada segmento una sola vez.
    - **3) `media sequence mismatch` por URLs distintas del mismo segmento**:
      aunque la secuencia ya era estable, cada refresco firmaba el mismo
      segmento con otro `t=` y `hlsChildUrl` generaba una URL de proxy
      distinta; HLS.js comparaba las URLs solapadas, lanzaba
      `levelParsingError` («media sequence mismatch») y cortaba el directo.
      Ahora la clave pública del hijo en `/hls/<token>/...` usa solo el destino
      estable `u=` de `/api/xuper/hls` y el proxy guarda en `tok._hlsKids` la
      última URL real firmada.
    - **4) Límite del portal y segmentos directos del CDN**: el portal
      `portal.sotoff.me` devuelve 200 vacío o se cuelga al pedirle demasiados
      manifiestos/segmentos por `code`; los `.ts` reales de `u=`
      (`ccbab.faolmbghu.com/...`) responden 200 `video/mp2t` directos sin
      portal. `proxy.js` ahora mapea cada segmento Xuper a esa URL directa,
      usa conexión nueva (`agent:false`) para todos los `.m3u8`, cachea el
      último manifiesto válido por token y en un `manifestCache` por URL de
      1,5 s (compartido entre vista previa y reproductor para no duplicar
      peticiones), reintenta sin abusar si llega vacío y devuelve 502 en vez
      de un 200 vacío si no hay copia válida.
    - **5) Carrera de `abortMedia` al iniciar/reanudar**: `ns(false)` de
      `app.js` abortaba todos los streams activos del proxy
      (`proxy.killActiveStreams`) cuando no había token previo, pudiendo
      matar el manifiesto recién pedido; al reconectar el mismo canal con el
      mismo token en caché (120 s) también podía abortar su propia conexión.
      `service/index.js` ya no hace `killActiveStreams` en `abortMedia` sin
      token (solo `relay.stop()`), y `app.js` pasa la URL siguiente a `ns` y
      omite el abort si el token es el mismo.
    - Cache-busters en `ui/index.html`: `desktop-media.js?v=2.0.26` y
      `app.js?v=3.1.196-gama`.
    - Verificado en real (CDP): **directo (Auto/P1)** «GH VIP S9 HD» (portal
      Xuper) 22 s sin cortes (1280×720, 550 fotogramas, sin stalls, búfer
      hasta 49,9 s) y **SotoFlix Cine y Series** «NETFLIX HD» 55 s estable
      (1920×1080 30 fps, sin stalls, búfer avanzando). **P2/H.264**
      «NETFLIX HD» 30 s estable (1920×1080 30 fps, 0 drops, 0 stalls, sin
      403) y «GH VIP S9 HD» 19 s estable (1280×720, 0 stalls).
    - Nota: «Caracol | CO» y «ART MOSALSALAT 1» devuelven geo-bloqueo/403 del
      proveedor desde esta IP (canales no disponibles, no es congelamiento).
      El código GEN usado en las pruebas intensas quedó temporalmente limitado
      por el portal; el resto de canales y el refresco normal de 5 s funcionan.
    - Perfil de usuario restaurado (84 favoritos), `xuper_iptv_check` en `"1"`
      y preferencia de reproducción del usuario en H.264.

176. **SotoFlix TV en vivo carga la lista completa (corregido «solo carga un canal»)**
    - Reporte del usuario: la tarjeta «SotoFlix TV en vivo» del Catálogo IPTV
      solo cargaba un canal.
    - Causa: con el filtro de favoritos de la entrada 174, la tarjeta solo
      cargaba favoritos de esa lista; el único que coincidía era
      «13T (720p)» de SotoFlix, porque comparte URL con el favorito
      «13 Teleseries (720p)» de Nova TV (`fb_custom_nova_tv_my14i47h_181`).
      La lista completa y la fuente de TV sí tenían los 2.541 canales.
    - `ui/js/app.js`: nueva marca `full:!0` en los presets `sotoflix_tv` y
      `sotoflix_cine_series` y helper `xpIptvIsFullList` (también reconoce
      los ids `sotoflix_*` ya guardados en `xuper_m3u_addons`). Las tarjetas
      SotoFlix muestran «Cargar lista completa en el menú de canales» y
      cargan todos sus canales; el resto de listas del catálogo sigue
      cargando solo favoritos. Textos del catálogo actualizados.
    - `ui/index.html`: cache-buster `js/app.js?v=3.1.195-gama`.
    - Verificado en real (CDP): con «Comprobar señal: No», la tarjeta
      **SotoFlix TV en vivo** carga **2.541 canales** (aviso «SotoFlix TV en
      vivo: 2541 canales cargados en el menú de canales»; empieza por GEN,
      WIN Sports COL HD…) y queda «2,5k canales cargados»; **SotoFlix Cine y
      Series** carga **136 canales** (NETFLIX HD, Cinemax HD, Warner HD…).
      Con «Comprobar señal: Sí» inicia la comprobación de los 2.541 y
      «Cargar ya sin comprobar» los carga igualmente. La tarjeta **Nova TV**
      sigue mostrando «Cargar favoritos en el menú de canales».
    - Perfil de prueba restaurado (83 favoritos) y `xuper_iptv_check` en `"1"`.

175. **Listas de SotoFlix cargadas desde `SotoFlix-\estable-v2\catalogo`**
    - Petición del usuario: cargar en las listas de canales el catálogo
      extraído en `C:\laragon\www\SotoFlix-\estable-v2\catalogo`.
    - Se copiaron las dos listas M3U a `service/m3u-curadas/` sin tocar la
      carpeta original: `sotoflix-tv-en-vivo.m3u` (2.541 canales, 83 grupos)
      y `sotoflix-cine-y-series.m3u` (136 canales de Cine y Series; la
      «curada» es idéntica a la original).
    - `ui/js/app.js`: dos presets nuevos en `ca` con URL local
      `http://127.0.0.1:8915/m3u/sotoflix-tv-en-vivo.m3u` y
      `.../sotoflix-cine-y-series.m3u` (ids `sotoflix_tv` y
      `sotoflix_cine_series`), que `ua()` añade a `xuper_m3u_addons`.
    - `ui/index.html`: cache-buster `js/app.js?v=3.1.194-gama`.
    - Añadidas también como fuentes propias en TV/gestor mediante
      `customSourcesAdd`: **★ SotoFlix TV en vivo**
      (`fb_custom_sotoflix_tv_en_vivo_my7mzo3a`, 2.541 canales) y
      **★ SotoFlix Cine y Series**
      (`fb_custom_sotoflix_cine_y_seri_my7mzo63`, 136 canales). Quedan en
      `%APPDATA%\Super TV\custom-sources.json`,
      `service/catalog-backup/custom-sources.json` y sus respaldos de
      canales en `%APPDATA%\Super TV\catalog-backup`.
    - Verificado en real (CDP): el Catálogo IPTV pasa a **70 listas
      instaladas**; al buscar "Soto" aparecen las tarjetas **SotoFlix TV en
      vivo** (2,5k canales) y **SotoFlix Cine y Series** (136 canales). En
      el Gestor de canales IPTV el selector muestra **★ SotoFlix TV en
      vivo** con 2.541 canales (empieza por GEN, WIN Sports COL HD…) y
      **★ SotoFlix Cine y Series** con 136 canales (NETFLIX HD, Cinemax HD,
      Warner HD, Warner HD+, HBO HD+…).

174. **Favoritos en el Gestor de canales IPTV y carga solo de favoritos en el Catálogo IPTV**
    - Petición del usuario: en el gestor de canales IPTV mostrar la opción de
      agregar a favoritos y que, al cargar las listas del Catálogo IPTV, solo
      se carguen los favoritos.
    - Los favoritos del gestor son los mismos que los de la TV en vivo:
      `xuper_local_profile_v1` (`liveFavorites` + `liveFavoriteData`), con
      `window.__xuper.isFavorite`, `toggleFavorite` y `filterFavorites`.
    - `ui/js/desktop-iptv-manager.js`: cada fila de canal muestra el botón
      **☆ Añadir a favoritos** / **★ Favorito**, badge dorado **FAVORITO** y
      el contador superior suma **· N favoritos**; al pulsarlo se guarda al
      instante sin recargar la lista. Coincidencia por `channelCode` o URL
      (compatible con las claves `m3u_N` del catálogo y las `fb_custom_…`
      de las fuentes propias), sin duplicados.
    - `ui/css/desktop-patches.css`: estilos `.iptvm-badge.is-fav` y
      `.iptvm-act.is-fav`.
    - `ui/js/app.js`: `xpIptvSelect` filtra la lista con
      `xpFilterFavoriteChannels` antes de comprobar señal, así que solo se
      comprueban y cargan los favoritos. Si la lista no tiene ninguno, la
      tarjeta muestra **«Sin canales favoritos en esta lista»** y el estado
      indica marcarlos con ★ en Gestionar canales IPTV. Textos del catálogo
      actualizados («Cargar favoritos en el menú de canales», pie explicativo,
      toast «X: N favoritos cargados…»).
    - Cache-busters en `ui/index.html`: `desktop-iptv-manager.js?v=1.0.5`,
      `app.js?v=3.1.193-gama` y `desktop-patches.css?v=2.0.91-gama`.
    - Verificado en real (CDP): en **★ Nova TV**, búsqueda "Telefe", al pulsar
      **☆ Añadir a favoritos** pasa a **★ Favorito** con badge **FAVORITO** y
      contador de 3 → 4 favoritos; se guarda `fb_custom_nova_tv_my14i47h_8`
      en `liveFavorites/liveFavoriteData` y `__xuper.isFavorite` devuelve
      `true`; al desmarcarlo vuelve a 3 y al marcarlo de nuevo a 4.
    - Catálogo IPTV (68 listas): con "Comprobar señal: No", la tarjeta
      **Nova TV** carga **2 favoritos** de 1.039 canales (Telefe y Multimedios
      Bajío, ambos reconocidos por URL) y el menú queda solo con esos 2.
      Con "Comprobar señal: Sí" comprueba únicamente esos 2: responde 1 y
      avisa «Nova TV: 1 favorito cargado · 1 sin señal ocultado en el menú de
      canales». Con una lista sin favoritos (España - Canales Nacionales y
      TDT, 340 canales) muestra «Sin canales favoritos en esta lista» sin
      tocar los canales cargados.
    - Perfil de prueba restaurado a sus 3 favoritos originales y
      `xuper_iptv_check` en `"1"`.

173. **Nova TV agregada al Catálogo IPTV como tarjeta para cargar después**
    - Petición del usuario: agregar Nova TV al catálogo IPTV para poder
      cargarla después desde ahí.
    - `ui/js/app.js`: nueva lista integrada en `ca` con
      `{id:"nova_tv", name:"Nova TV", url:"https://syntorq.com/api/nova/channels.m3u", count:1039}`
      y descripción de la lista. Al iniciar, `ua()` la añade a
      `xuper_m3u_addons` sin eliminar ni modificar las demás listas
      instaladas; también aparece en la lista de presets de Addons M3U.
    - `ui/index.html`: cache-buster `js/app.js?v=3.1.192-gama`.
    - La tarjeta usa `fetchM3u`, que ya aplica el token automático de
      `service/nova-token.js` y el reintento ante 401/403.
    - Verificado en real: el Catálogo IPTV muestra **68 listas instaladas**;
      al buscar "Nova" aparece la tarjeta **Nova TV** (M3U) con la URL de
      Syntorq y "1,0k canales". Al pulsarla se cargan **1.089 canales** en el
      menú de canales con el aviso «Nova TV: 1089 canales en el menú de
      canales»; la lista empieza por America TV, Telefe, El Trece, Azteca 7,
      Univision…
    - Con "Comprobar señal: Sí" la tarjeta inicia la comprobación de los 1039
      canales y se puede cortar con "Cargar ya sin comprobar" (probado).

172. **Lista IPTV Nova TV (Syntorq) con token automático en el gestor**
    - Petición del usuario: verificar la lista M3U
      `https://syntorq.com/api/nova/channels.m3u` y añadirla al gestor IPTV.
    - Verificación del servicio: `channels.m3u` sin token responde 403
      `{"detail":"Acceso denegado"}`; `GET /api/nova/channels-token` exige
      `device_id` y devuelve `{token, expires_in: 7200}`; con
      `channels.m3u?token=<token>` responde 200 `audio/x-mpegurl` con **1.089
      entradas** (`#EXTINF`) que quedan en **1.039 canales únicos** tras
      deduplicar URLs repetidas.
    - `service/nova-token.js` (nuevo): reconoce la lista de `syntorq.com`,
      guarda un identificador de equipo estable en
      `<userData>/nova-device.json`, pide el token al endpoint
      `/api/nova/channels-token?device_id=...`, lo cachea hasta antes de
      caducar (2 h) y permite forzar su renovación.
    - `service/live-fallback.js`: `fetchTextUrl` pide la M3U con el token
      vigente y, si el servidor responde 401/403, invalida y reintenta una vez
      con un token nuevo. Así funcionan las fuentes propias (categorías de TV).
    - `service/index.js`: el handler `fetchM3u` (Addons M3U y comprobación de
      listas) aplica el mismo flujo de token y reintento.
    - Lista añadida al gestor como fuente propia **Nova TV**
      (`fb_custom_nova_tv_my14i47h`): `customSourcesAdd` la guarda en
      `custom-sources.json` (usuario y `service/catalog-backup`), aparece como
      **"★ Nova TV"** en Categorías de TV y en el selector del Gestor de canales
      IPTV.
    - Verificado en real (gestor IPTV): el selector muestra **★ Nova TV** y
      carga **1.039 canales** en 30 por página; primera página: America TV,
      Telefe, El Trece, Azteca 7, Univision, El Trece [Alt]…; página 2 empieza
      en Space [Alt]; búsqueda "telefe" devuelve 4 resultados. `fetchM3u`
      devuelve las 1.089 entradas.
    - Nota: los 5 canales de "Deportes" del inicio que apuntan al relay propio
      `/api/nova/sports/*.m3u8` responden 403 "Cliente no autorizado" incluso
      con token; el resto apunta a CDNs externos del listado.
    - Sin cambios de UI: no requiere cache-busters.

171. **Retirados StreamIMDB, Pelispedia y PelisGratisHD**
    - Petición del usuario: quitarlos y dejar sus catálogos cubiertos por
      lamovie.org y sololatino.
    - `service/cuevana-web.js`: se quitan los tres sitios y sus parsers.
    - `ui/js/desktop-controls.js`, CSS y `desktop-xtream.js`: se quitan sus
      etiquetas, filtros y la apertura embebida.
    - Verificado en real: la primera página ya no muestra títulos de esas
      fuentes; siguen MovieZone (30), SoloLatino (23-30) y el resto
      (Películas 219, Series 225, Anime 222).
    - Cache-busters: `desktop-controls.js?v=2.0.48`,
      `desktop-xtream.js?v=1.0.20` y `desktop-patches.css?v=2.0.90-gama`.

170. **Pelispedia integrado (catálogo + reproductor en la app)**
    - Continuación de la entrada 169 con https://pelispedia.mov/.
    - `service/cuevana-web.js`: sitio pelispedia.mov (películas, series y anime)
      con su parser de tarjetas y paginación `?page=`; el límite por sitio sube
      a 12 s y el del catálogo web a 15 s para no perder fuentes lentas.
    - `ui/js/desktop-xtream.js`: sus fichas se abren en la vista embebida.
    - `ui/js/desktop-controls.js` y CSS: etiqueta "Pelispedia" y filtro.
    - Verificado en real: 11 tarjetas de Pelispedia en la primera página y al
      pulsar una se abre su ficha dentro de la app.
    - Cache-busters: `desktop-controls.js?v=2.0.47`,
      `desktop-xtream.js?v=1.0.19` y `desktop-patches.css?v=2.0.89-gama`.

169. **PelisGratisHD integrado (catálogo + reproductor en la app)**
    - Petición del usuario: empezar por PelisGratisHD/TubePelis, Pelispedia,
      RepelisHD y RepelisPlus.
    - De los dominios indicados (.click, .zip, .cv) se eligió
      pelisgratishd.zip, el único con listados accesibles (.click bloquea
      /peliculas/ con Cloudflare).
    - `service/cuevana-web.js`: sitio pelisgratishd.zip (películas, series y
      anime) con su parser de tarjetas.
    - `ui/js/desktop-xtream.js`: sus fichas se abren en la vista embebida de la
      app (su reproductor es JS).
    - `ui/js/desktop-controls.js` y CSS: etiqueta "PelisGratisHD" y filtro.
    - Verificado en real: Películas 260 (11 de PelisGratisHD), Series 264 (12),
      Anime 304 (24), sin títulos de RetroCanal.
    - Pendiente: Pelispedia, RepelisHD y RepelisPlus necesitan URLs actuales
      (los dominios probados están caídos o bloqueados).
    - Cache-busters: `desktop-controls.js?v=2.0.46`,
      `desktop-xtream.js?v=1.0.18` y `desktop-patches.css?v=2.0.88-gama`.

168. **StreamIMDB integrado (catálogo + reproductor en la app)**
    - De la lista de fuentes del usuario se integró StreamIMDB
      (streamimdb.ru): catálogo de películas y series por scraping HTML y
      apertura de su reproductor dentro de la vista embebida de XuPer.
    - `service/cuevana-web.js`: sitio streamimdb.ru con su parser y paginación
      por `?page=`.
    - `ui/js/desktop-xtream.js`: las fichas de StreamIMDB se abren en la vista
      embebida (no en el navegador del sistema).
    - `ui/js/desktop-controls.js` y CSS: etiqueta "StreamIMDB".
    - Verificado en real: 35 títulos en la primera página y al pulsar una
      tarjeta se abre streamimdb.ru dentro de la app ("página cargada").
    - Resto de la lista: las APIs JSON probadas (superflixapi.lat) responden
      404 en sus rutas actuales; los extractores de hosts necesitan enlaces de
      ejemplo válidos; torrent/BitTorrent no se implementa por copyright.
    - Cache-busters: `desktop-controls.js?v=2.0.45`,
      `desktop-xtream.js?v=1.0.17` y `desktop-patches.css?v=2.0.87-gama`.

167. **La vista previa de TV en vivo se detiene al usar el Catálogo Completo**
    - Petición del usuario: que el reproductor de TV en vivo no se cruce con el
      del catálogo al ver películas o series.
    - `ui/js/desktop-controls.js`: al abrir el Catálogo Completo y al empezar a
      reproducir un título se pausa y se descarga la vista previa del inicio
      (`video.live-preview-video`), liberando conexión y motor.
    - Verificado en real: la vista previa pasaba de reproducir (readyState 4) a
      pausada y sin datos (readyState 0) al abrir el catálogo.
    - Cache-buster: `desktop-controls.js?v=2.0.44`.

166. **Catálogo Completo a 9 columnas**
    - Petición del usuario: pasar de 8 a 9 columnas.
    - `ui/css/desktop-patches.css`: rejilla a `repeat(9, minmax(0, 1fr))` y
      separación de 14 a 12 px.
    - Verificado en real: 9 columnas computadas y 212 tarjetas sin solapes.
    - Cache-buster: `desktop-patches.css?v=2.0.86-gama`.

165. **RetroCanal eliminado y revisión de lamovie, Cuevana y SoloLatino**
    - Petición del usuario: revisar lamovie/Cuevana/SoloLatino, reemplazar las
      películas de RetroCanal y eliminar ese catálogo.
    - `service/cuevana-web.js`: se quita RetroCanal (sitio y parser). Se añade
      un límite de 10 s por sitio para que uno lento no deje sin resultados al
      resto.
    - `ui/js/desktop-controls.js` y CSS: se quitan la etiqueta y el filtro
      RetroCanal.
    - Revisión de las tres fuentes en la primera página: MovieZone 30, Cuevana
      30 y SoloLatino 24-26 en cada pestaña; sin errores (Películas 212, Series
      221, Anime 248 en 1,5-2,1 s).
    - Verificado: 0 títulos de RetroCanal en el catálogo.
    - Cache-busters: `desktop-controls.js?v=2.0.43` y
      `desktop-patches.css?v=2.0.85-gama`.

164. **Fuentes identificadas y filtrables: RetroCanal y PelisPlus**
    - Petición del usuario: mostrar el catálogo de RetroCanal.
    - `service/cuevana-web.js`: cada sitio lleva su nombre de fuente (Cuevana,
      PelisPlus, RetroCanal) y se asigna a sus títulos.
    - `ui/js/desktop-controls.js`: etiquetas "RetroCanal" y "PelisPlus" y sus
      opciones en el filtro de fuentes del Catálogo Completo.
    - `ui/css/desktop-patches.css`: color de la etiqueta RetroCanal.
    - Verificado en real: en Anime, el filtro RetroCanal deja 36 de 283
      tarjetas, todas RetroCanal (El Barón Rojo, Super Agente Cobra, Lady
      Oscar…).
    - Cache-busters: `desktop-controls.js?v=2.0.42` y
      `desktop-patches.css?v=2.0.84-gama`.

163. **Catálogo ampliado con RetroCanal (Filmin descartado)**
    - Petición del usuario: ampliar con filmin.es/catalogo/tema/accion-80 y
      retrocanal.net.
    - `service/cuevana-web.js`: se añade retrocanal.net (películas, series y
      anime) con su propio parser; los enlaces absolutos se respetan.
    - Filmin no se añade: sigue respondiendo 403 "Acceso bloqueado" desde Node
      y es un servicio de suscripción con DRM.
    - Verificado en real: Películas 73, Series 78 y Anime 102 títulos por
      página; búsqueda "dune" con 37 resultados en 5,8 s.

162. **Catálogo ampliado con pelisplusapp.com**
    - Petición del usuario: ampliar con pelisplusapp.com, hbomax.com y
      thearchive.tv.
    - `service/cuevana-web.js`: se añade pelisplusapp.com (listados de
      películas, series y animación) con su propio parser; la búsqueda solo se
      hace en los sitios que la soportan para no bloquear la respuesta.
    - hbomax.com y thearchive.tv no se añaden: son servicios de suscripción con
      DRM (thearchive usa Recurly y reCAPTCHA), sin reproducción posible; solo
      cabría un enlace externo.
    - Verificado en real: Películas 37, Series 42 y Anime 66 títulos por página
      (antes 24/24/43), y búsqueda "dune" con 37 resultados en 5,8 s.

161. **Rescate automático por otra fuente si un título no carga**
    - Reporte del usuario: "Matrix resurrecciones no carga".
    - Comprobado: la fuente de MovieZone para ese título está muerta (el proxy
      no resuelve el host: ENOTFOUND → 502), aunque el mismo título existe en
      PelisPlusHD.
    - `ui/js/desktop-controls.js`: al fallar los 3 intentos del reproductor en
      una película, se busca el mismo título (sin el año) en el catálogo y se
      prueba otra fuente no externa con el título normalizado, como máximo dos
      rescates encadenados. El estado informa de cada paso.
    - Verificado en real: Matrix resurrecciones pasó de la fuente caída de
      MovieZone a PelisPlusHD y abrió su reproductor embebido.
    - Cache-buster: `desktop-controls.js?v=2.0.41`.

160. **Módulo de metadatos de IMDb (sin clave)**
    - Petición del usuario: obtener información del catálogo desde IMDb.
    - `service/imdb.js` (nuevo): busca en el endpoint público de sugerencias
      de IMDb y devuelve id IMDb, título, año, tipo, póster, reparto y ranking;
      con año prefiere el resultado más cercano y respeta el orden de IMDb.
      Caché de 7 días en `<userData>/imdb-cache.json`.
    - `service/index.js`: operación `imdbApi` (search, enrich).
    - Verificado en real: "matrix"+1999 → The Matrix (1999) tt0133093;
      "breaking bad" → Breaking Bad (2008) tt0903747; "avengers doomsday"+2026
      → Avengers: Doomsday (2026) tt21357150.
    - Nota: IMDb solo aporta metadatos, no reproducción; los títulos en español
      pueden no coincidir (IMDb indexa el título original).

159. **Cuevana: dominio cuevana.gs (cuevanav.link) con respaldo**
    - Continuación de las entradas 157-158.
    - Comprobado: cuevanav.link es solo una portada que enlaza a cuevana.gs, y
      cuevana.gs sí expone la API del tema (`/wp-api/v1/listing/movies`).
    - `service/cuevana.js`: el dominio principal pasa a cuevana.gs (pósters y
      API), con cuevanas3.pro como respaldo automático si falla; las cabeceras
      Origin/Referer se ajustan al host consultado.
    - Verificado en real: 30 títulos Cuevana en Películas y resolución de
      `cv_movies_79450` a HLS por el proxy (2,7 s).
    - Pendiente: reproducción interna en cuevanafone.lat/cuevana3x.art (su
      reproductor ofusca los enlaces) y filmin.es/cinecalidad.my.

158. **Scraping de Cuevana ampliado a cuevana3x.art**
    - Continuación de la entrada 157.
    - `service/cuevana-web.js`: se combinan ahora cuevanafone.lat y
      cuevana3x.art (/nuevas-peliculas, /ultimas-series-h4n1, /anime-movies),
      deduplicando por título; se decodifican entidades HTML con nombre
      (&uacute;, &ntilde;…) además de las numéricas.
    - Verificado en real: Películas 22, Series 23 y Anime 43 títulos por página
      (El viaje de Chihiro, Your name, Eşref Tek…); búsqueda "dune" con 37.
    - Pendiente: cuevanav.link (SPA Next.js) y la reproducción interna en estos
      dominios (su reproductor ofusca los enlaces).

157. **Scraping dedicado de Cuevana y catálogo ampliado**
    - Petición del usuario: aplicar scraping dedicado a los dominios de Cuevana.
    - `service/cuevana-web.js` (nuevo): scraping de cuevanafone.lat (sin API
      pública): secciones paginadas de películas (/nuevas/), series
      (/ultimas-series/) y anime (/peliculas-anime/), búsqueda por `?s=`, y
      tarjetas (título, póster, año) con caché de 10 minutos.
    - `service/index.js`: el Catálogo Completo suma los títulos de Cuevana web
      en Películas, Series y Anime, sin duplicar títulos ya presentes.
    - `ui/js/desktop-controls.js`: etiqueta "Cuevana" para esos títulos.
    - Las fichas abren en el navegador: el reproductor del sitio ofusca los
      enlaces de vídeo (`data-url="#"` rellenados por JS).
    - Verificado en real: 24 títulos por pestaña (Vengadores: Doomsday, Dune:
      Parte tres, El viaje de Chihiro…), búsqueda "dune" con 39 resultados, y
      cada tarjeta abre su ficha (https://cuevanafone.lat/pelicula/...).
    - Cache-buster: `desktop-controls.js?v=2.0.40`.

156. **Catálogo de Nova eliminado**
    - Petición del usuario: quitar de Nova las películas, series y anime que se
      habían agregado al catálogo.
    - `service/index.js`: se quitan la integración de Nova, sus colecciones, la
      resolución `nv_*` y la operación `novaApi`.
    - `service/nova.js`: eliminado.
    - `ui/js/desktop-controls.js` y CSS: se quitan la etiqueta Nova y el
      selector de colecciones.
    - `ui/js/desktop-xtream.js`: se quita la apertura de novahd.cc en la vista
      embebida (la vista embebida y sus mejoras generales se mantienen).
    - Cache-busters: `desktop-controls.js?v=2.0.39`,
      `desktop-patches.css?v=2.0.83-gama` y `desktop-xtream.js?v=1.0.16`.

155. **Nova: el aviso "Video unavailable" y apertura dentro de la app**
    - Reporte del usuario: el catálogo de Nova carga pero la pantalla solo
      muestra "Video unavailable here. Watch it free at novahd.cc".
    - Comprobado extrayendo un fotograma del segmento HLS: Nova sirve ese
      vídeo-aviso con el mismo segmento repetido cuando se reproduce fuera de
      su reproductor (protección anti-embed). No se elude.
    - `service/nova.js`: cada título lleva `externalUrl` a novahd.cc y
      `bestSource` detecta el aviso (segmentos idénticos) y rechaza la fuente
      con un mensaje claro en vez de reproducir el cartel.
    - `main.js`: la vista embebida usa un User-Agent de Chrome (Cloudflare
      rechazaba el de Electron) y espera la carga para informar del error.
    - `ui/js/desktop-xtream.js`: las tarjetas de Nova abren novahd.cc en la
      vista embebida; si falla, se abre en el navegador del sistema.
    - Verificado en real: `resolve nv_movie_90118` responde "Nova solo
      reproduce dentro de su reproductor (novahd.cc)"; novahd.cc carga en la
      vista embebida ("página cargada").
    - Cache-buster: `desktop-xtream.js?v=1.0.15`.

154. **Nova: revisión de los títulos agregados y aclaración de series**
    - Revisión pedida por el usuario: "A Little Bit Zombie" reproduce en el
      reproductor y un episodio de "Game of Thrones" (T1E1) también; 5 de 5
      películas de la primera página de Nova resuelven.
    - Al resolver directamente el id de una serie (`nv_show_*`) se caía en el
      portal Magis ("portal100008 programa no existe"). Ahora responde un error
      claro indicando que se abra su ficha para elegir episodio.
    - `service/index.js`.

153. **Catálogo Completo a 8 columnas**
    - Petición del usuario: pasar de 6 a 8 columnas.
    - `ui/css/desktop-patches.css`: rejilla a `repeat(8, minmax(0, 1fr))`,
      separación de 20 a 14 px y títulos de tarjeta a 13 px con menos relleno.
    - Verificado en real: 8 columnas computadas, tarjetas de ~186 px y 205
      tarjetas visibles sin solapes.
    - Cache-buster: `desktop-patches.css?v=2.0.82-gama`.

152. **Colecciones curadas de Nova en el Catálogo Completo**
    - Petición del usuario: mejorar el catálogo con Nova: anime, joyas ocultas,
      basadas en hechos reales, ciencia ficción, documentales y clásicos.
    - `service/nova.js`: nueva `collection(key, page)` que consulta páginas de
      películas y series de Nova y filtra/ordena en local (su API no combina
      esos filtros): anime (animación japonesa), joyas ocultas (nota ≥ 7, 100-
      1.500 votos y popularidad baja), hechos reales (Historia/Documental o
      palabras clave), ciencia ficción, documentales y clásicos (≤ 1985).
    - `service/index.js`: `/catalogPage` acepta `collection` y devuelve esa
      colección (cacheada como el resto); `novaApi` expone `collections` y
      `collection`.
    - `ui/js/desktop-controls.js`: selector "Colecciones Nova" en la cabecera
      del Catálogo Completo, con contador propio.
    - Verificado en real: Clásicos muestra 11 tarjetas Nova (El Padrino, 12
      hombres sin piedad…), Anime 17, Ciencia ficción 45, Documentales 3,
      Hechos reales 6 y Joyas ocultas 14; al quitar la colección vuelven las
      206 tarjetas normales.
    - Nota: en las pestañas normales se mantiene la prioridad de lamovie/MovieZone
      sobre Nova (los duplicados de Nova no se añaden).
    - Cache-buster: `desktop-controls.js?v=2.0.38`.

151. **Reproducción de Nova estabilizada**
    - Reporte del usuario: "matrix no se ve"; 403 intermitentes del CDN de Nova.
    - Causa principal: el proxy trataba el manifiesto HLS de Nova (URL sin
      `.m3u8`) como un TS continuo y generaba un manifiesto virtual vacío. Ahora
      se inspeccionan los primeros bytes y, si es `#EXTM3U`, se sirve como HLS
      real.
    - `service/proxy.js`: además, reintento único con conexión nueva ante 403
      del upstream y agentes HTTP por nombre de host (evita reutilizar una
      conexión TLS con otro SNI, causa típica de 403 intermitentes).
    - `service/nova.js`: `bestSource` valida el manifiesto de cada fuente y elige
      la primera con contenido real; acepta llamarse sin opciones.
    - `service/index.js`: usa `bestSource` y la búsqueda del catálogo también
      consulta Nova.
    - Verificado en real: "The Matrix" en el catálogo → reproduce en el
      reproductor (readyState 4, 1,5 s a los 3,5 s, sin errores de hls.js).

150. **Catálogo de NovaHD (novahd.cc) integrado**
    - Petición del usuario: ampliar el catálogo según novahd.cc.
    - Se analizó Nova: web SPA (novahd.cc), CDN de embeds (cloudorchestranova.com)
      y APK (NOVAtvapp/nova-app). Su API pública `/api/` entrega catálogo TMDB,
      fichas, temporadas/episodios y fuentes HLS.
    - `service/nova.js` (nuevo): películas, series, búsqueda, ficha con episodios
      y resolución de fuentes (`type=movie|show`, con temporada/episodio), con
      caché de 10 min.
    - `service/index.js`: operación `novaApi`; el Catálogo Completo suma Nova en
      Películas y Series (sin duplicar títulos), las fichas de serie cargan sus
      episodios y `nv_movie_*`/`nv_ep_*` se reproducen por el proxy.
    - `ui/js/desktop-controls.js` y CSS: etiqueta de fuente "Nova".
    - Verificado en real: 30 películas y 30 series por página (207/210 tarjetas
      con Nova), ficha de "Game of Thrones" con 10 episodios de la T1, y el
      manifiesto HLS de "The Matrix" y de un episodio servidos por el proxy
      (segmentos descargados 200).
    - Pendiente: reproducción estable en el reproductor de la interfaz con las
      fuentes de Nova (403 intermitentes de su CDN).
    - Cache-busters: `desktop-controls.js?v=2.0.37` y
      `desktop-patches.css?v=2.0.81-gama`.

149. **Integraciones de Nova: TMDB y OpenSubtitles preparadas para clave**
    - Análisis previo en `NOVA-ANALISIS.md`: de las funciones pedidas, XuPer ya
      tenía servidores VOD/sitios, Pluto TV y cambio automático de servidor;
      faltaban TMDB, OpenSubtitles, deportes y torrent.
    - `service/tmdb.js` (nuevo): metadatos por título/año (póster, sinopsis,
      géneros, reparto, duración, id IMDb) con caché de 24 h. Clave en
      `<userData>/tmdb-key.txt` (v3 o token v4) o `TMDB_API_KEY`.
    - `service/opensubtitles.js` (nuevo): búsqueda por título/temporada/
      episodio/idioma y descarga de subtítulos convertidos a WebVTT. Clave en
      `<userData>/opensubtitles-key.txt` y usuario/contraseña en
      `opensubtitles-user.txt`.
    - `service/index.js`: operaciones `tmdbApi` (status/search/details/enrich) y
      `subtitleApi` (status/search/download).
    - Verificado: sin clave ambas responden con el aviso y la ruta del archivo;
      con claves de prueba, TMDB devuelve 401 controlado y OpenSubtitles
      responde a nivel de API (conectividad y formato correctos). Falta probar
      con claves reales.
    - Deportes (Sofascore da 403) y torrent (descartado por copyright) quedan
      pendientes en `NOVA-ANALISIS.md`.

148. **Directo: si el modo completo no abre, pasa solo al modo directo**
    - Reporte del usuario: TV en vivo en pantalla completa no cargaba.
    - Comprobado: el modo directo (P1/HLS) sí reproduce, también en pantalla
      completa (AMC HD y ECDF verificados con captura). El fallo venía del modo
      completo (relay FFmpeg), que recibía 403 del proveedor y quedaba en un
      bucle de reintentos que reiniciaba su contador en cada recarga.
    - `ui/js/desktop-media.js`: el contador de reintentos del modo completo
      ahora persiste entre recargas internas (máximo 2); si aun así no abre, se
      reintenta una única vez en modo directo HLS, conservando la URL original.
      Un canal nuevo reinicia el intento; el cambio de motor no, para no entrar
      en bucle.
    - Descartado un ajuste `-http_multiple 0` en el relay: no mejoró el 403.
    - Verificado en real: AMC HD con P2 seleccionado pasó a HLS a los ~10 s y
      reprodujo (readyState 4, 15,5 s). P1 sigue reproduciendo directo.
    - Cache-buster: `desktop-media.js?v=2.0.25`.

147. **El gestor IPTV sigue la lista abierta en el panel de Xtream**
    - Reporte del usuario: en "Gestionar canales IPTV" solo aparecía la lista
      por defecto, aunque cargara otras listas en el panel derecho.
    - Causa: cuando el panel abierto es el de Xtream no hay píldora de
      categoría del panel de TV que seguir; el gestor se quedaba en "Todos".
    - `ui/js/desktop-iptv-manager.js`: al abrirse, si el panel de Xtream está
      abierto con una cuenta, selecciona esa cuenta en el gestor. Además, si la
      lista pedida no está en las categorías, se conserva como opción propia en
      vez de volver a la primera.
    - Verificado en real: con "Queen Pro · 57673" abierta en Xtream, el gestor
      abre en esa cuenta y carga 12.844 canales; con "Latinoamérica (Español)"
      en el panel de TV sigue abriendo fb_iptv_latam.
    - Cache-buster: `desktop-iptv-manager.js?v=1.0.4`.

146. **Gestor IPTV: también las cuentas Xtream del catálogo**
    - Reporte del usuario: al seleccionar una fuente como "Código · hope81.top ·
      Db82h4" y cargarla en el panel derecho, no aparecía en el gestor.
    - Causa: el gestor solo listaba columnas de `/liveChannels`; las cuentas
      Xtream se guardan en `xuper_m3u_addons` (localStorage) y se sirven por
      `xtreamApi`.
    - `ui/js/desktop-iptv-manager.js`: el selector incluye las cuentas Xtream
      (solo lectura de esa lista) y, al elegirlas, pide sus canales pasando la
      cuenta al servicio.
    - `service/index.js`: `iptvChannels` acepta la cuenta Xtream y devuelve sus
      canales vía `xtream.getLive`.
    - `service/xtream.js`: aplica las ediciones, ocultos y eliminados del gestor
      a la lista de canales en vivo.
    - `service/iptv-manager.js`: la identidad de un canal Xtream incluye el
      servidor (los ids se repiten entre cuentas).
    - Verificado en real: la cuenta "Código · hope81.top · Db82h4" carga 1.927
      canales en el gestor; ocultar uno lo quita de la lista, aparece en la
      papelera y restaurarlo lo devuelve.

145. **Gestor IPTV: la lista propia se cortaba a 100 canales**
    - Reporte del usuario: el gestor no mostraba los canales de la lista IPTV
      cargada.
    - Causa: `liveFallback.getChannels` limita cada página a 100 canales y el
      gestor pedía la lista completa en una sola página de 100.000.
    - `service/index.js`: la operación `iptvChannels` recorre las páginas de la
      fuente (100 por página, hasta 60) y devuelve la lista completa.
    - Verificado en real con una lista M3U de 774 canales: el gestor pasó de
      mostrar 100 a 774 (total y fuente), y la fuente de prueba se eliminó
      después.

144. **Cerrar la ventana principal ya cierra la app (proceso fantasma)**
    - Reporte del usuario: la app "desaparecía" y al volver a abrirla no se veía
      nada; el proceso seguía en segundo plano.
    - Causa: las ventanas auxiliares ocultas del servicio (sincronización de
      SoloLatino) impedían que "window-all-closed" se disparara. Al cerrar la
      ventana principal el proceso seguía vivo sin interfaz y retenía el bloqueo
      de instancia única, así que relanzar no mostraba nada.
    - `main.js`: al cerrarse la ventana principal se llama a `app.quit()`.
      Además, si llega una segunda instancia sin ventana, se recrea.
    - Verificado en real: con la app abierta se envió WM_CLOSE a la ventana y
      todos los procesos terminaron en menos de 6 s (antes quedaban vivos). Al
      relanzar, la ventana aparece normalmente.

143. **Gestor IPTV sobre la lista cargada en el panel de canales**
    - Petición del usuario: al cargar una lista del catálogo IPTV y mostrarla
      en el panel derecho, el gestor debe trabajar sobre esa misma lista.
    - `ui/js/desktop-iptv-manager.js`: nuevo selector de lista en la cabecera,
      relleno con `liveCategories` (portal y fuentes M3U propias). Al abrirse
      toma la categoría seleccionada en el panel de canales leyendo `_cat.id`
      de la píldora (con respaldo por índice y nombre), y todas las acciones del
      gestor (buscar, editar, ocultar, eliminar, restaurar) se aplican a esa
      lista. Al cerrar, intenta recargar el panel de canales.
    - `ui/css/desktop-patches.css`: estilo del selector.
    - Verificado en real: con "Latinoamérica (Español)" seleccionada en TV, el
      gestor abre en fb_iptv_latam con sus 100 canales (3ABN Latino, 4Dmas
      Noticias...), en vez de la lista del portal.
    - Cache-busters: `desktop-iptv-manager.js?v=1.0.3` y
      `desktop-patches.css?v=2.0.80-gama`.

142. **Acceso visible al gestor de canales IPTV**
    - Reporte del usuario: el gestor no se visualizaba.
    - El módulo ya cargaba, pero el único acceso estaba dentro de Ajustes →
      Agregar API / M3U. Se añade un botón flotante "Gestionar canales IPTV"
      en la pantalla de inicio (encima del de Catálogo Completo) que abre el
      gestor directamente.
    - `ui/css/desktop-patches.css`: estilo propio del botón flotante (azul).
    - Verificado en la app real: el botón aparece en Inicio y abre el gestor
      con las 1.036 entradas; también sigue disponible en Ajustes.
    - Cache-busters: `desktop-iptv-manager.js?v=1.0.1` y
      `desktop-patches.css?v=2.0.79-gama`.

141. **Gestor de canales IPTV: editar, curar, eliminar y restaurar**
    - Petición del usuario: catálogo IPTV más estructurado y con diseño
      profesional, pudiendo editar, curar y eliminar canales.
    - `service/iptv-manager.js` (nuevo): guarda los cambios en
      `<userData>/iptv-overrides.json` (edición de nombre, categoría, logo y
      URL; ocultos y eliminados con instantánea para restaurar). Nunca modifica
      la lista original ni el catálogo del portal; se aplica al servir canales.
    - `service/index.js`: operaciones `iptvChannels` (lista paginada con
      búsqueda y filtros Todos/Editados/Ocultos), `iptvUpdateChannel`,
      `iptvHideChannel`, `iptvDeleteChannel` e `iptvRestoreChannel`;
      `/liveChannels` aplica las ediciones y excluye ocultos/eliminados.
    - `ui/js/desktop-iptv-manager.js` (nuevo): panel con tabla de canales,
      buscador, pestañas, paginación, diálogo de edición y confirmación de
      eliminar; botón "Gestionar canales IPTV" en Ajustes → Agregar API / M3U.
    - `ui/css/desktop-patches.css`: estilos del gestor.
    - Verificado en real: 1.036 canales listados; editar el primero cambia su
      nombre y muestra EDITADO; ocultarlo lo quita de la lista y aparece en
      "Ocultos y eliminados" con Restaurar; restaurarlo lo devuelve. El archivo
      de overrides queda vacío tras las pruebas.
    - Cache-busters: `desktop-iptv-manager.js?v=1.0.0` y
      `desktop-patches.css?v=2.0.78-gama`.

140. **Catálogo con caché por página y suite de humo (Fases 6-7)**
    - `service/index.js`: `/catalogPage` guarda cada respuesta 15 s (máx. 20
      páginas). La primera carga sigue igual (0,7-1,9 s según fuentes), pero
      repetir pestaña o reabrir el catálogo pasa de 650-790 ms a 3-5 ms.
    - `tools/smoke.js` (nuevo): 14 pruebas contra la app abierta: ping, token
      de seguridad (403 sin token), estadísticas, manifiesto, géneros, las 5
      pestañas del catálogo, canales en vivo, TioAnime, JKAnime y actualizador.
    - `PLAN-MEJORAS.md`: estado de las fases 6-7.
    - Verificado: `node tools/smoke.js` → 14/14 correctas; medición repetida del
      catálogo: 1.927 ms → 5 ms (Películas), 1.172 ms → 3 ms (Anime), 1.323 ms →
      4 ms (Novelas).
    - Nota: el objetivo de <400 ms se cumple al repetir (3-5 ms); la primera
      carga depende de las fuentes externas.

139. **Catálogo Completo: filtro por fuente, contador compacto y esqueleto (Fase 5)**
    - `ui/js/desktop-controls.js`: nuevo selector "Todas las fuentes" que filtra
      las tarjetas ya cargadas por MovieZone, Pluto, Cuevana, SoloLatino,
      PelisPlusHD, Animax, TioAnime o JKAnime; la cabecera muestra el total y el
      número de fuentes (el desglose queda en el tooltip) y el pie indica
      "Página X de Y · Fuente: N" al filtrar. Se añade data-src a cada tarjeta.
    - Portadas con aparición suave: esqueleto animado mientras cargan y fundido
      al terminar.
    - `ui/css/desktop-patches.css`: esqueleto (shimmer), foco visible para
      teclado y título/contador sin salto de línea.
    - `ui/js/app.js`: textos de PC en Ajustes: "HLS.js + FFmpeg" en lugar de
      "Demuxer nativo webOS", "Tu perfil en este equipo", "controles y
      dispositivos" (sin ONN TV) y "Ajuste de imagen en pantallas recortadas".
    - `PLAN-MEJORAS.md`: Fase 5 marcada.
    - Verificado en real: en Anime, el filtro JKAnime deja 30 de 180 tarjetas
      (todas JKAnime, pie "Página 1 de 55 · JKAnime: 30"); en Películas el
      filtro JKAnime deja 0 y al quitarlo vuelven 174; el título ya no se parte
      en dos líneas.
    - Cache-busters: `desktop-controls.js?v=2.0.36`,
      `desktop-patches.css?v=2.0.77-gama` y `app.js?v=3.1.191-gama`.

138. **Actualizador, lanzador raíz y comprobador del proyecto (Fases 3-4)**
    - `service/index.js`: en PC `checkUpdate` ya no consulta GitHub ni nombra el
      repositorio ajeno; responde que se actualiza por Releases del proyecto.
      `applyUpdate` en PC rechaza la instalación OTA de webOS con un mensaje claro.
    - `service/updater.js`: la URL del manifiesto apunta ahora a
      `gamardoj-wq/XuperTV-Gama-Edition`.
    - `INICIAR XUPERTV 3.1.96.bat` (raíz): redirige a `v2.0.0\INICIAR...` en lugar
      de abrir la copia antigua de `data\`, que se conserva como respaldo.
    - `README.md` y `LEEME.txt`: actualizados a v2.0.0 y al lanzador correcto.
    - `preload.js`: la versión expuesta pasa a 3.1.97 (antes 3.1.96).
    - `tools/check.js` (nuevo): comprueba sintaxis de los 65 JS, textos corruptos
      (U+FFFD/mojibake), referencias locales de HTML/CSS y que el lanzador apunte
      a v2.0.0. Resultado actual: OK.
    - `PLAN-MEJORAS.md`: estado de avance de las fases.

137. **Token local para la API y vista embebida IPC (Fase 3 del plan)**
    - `main.js`: genera un token por instalación en `<userData>/api-token`, lo
      pasa al servicio (`XUPER_API_TOKEN`) y al renderer (canal
      `xuper:api:token`); implementa `xuper:embed:open/bounds/close` con
      `WebContentsView` (antes preload los exponía sin controlador).
    - `preload.js`: expone `localApiToken`.
    - `service/index.js`: la API HTTP exige `X-Xuper-Token` salvo `/ping` y las
      listas `/m3u/`; se cierra el acceso desde `Origin: null` (iframe sandbox
      de cualquier web).
    - `ui/js/desktop-local-auth.js` (nuevo): parchea fetch y XHR para añadir el
      token a las peticiones a 127.0.0.1:8915.
    - Verificado en real: sin token `/catalogApi` devuelve 403 (también con
      `Origin: null`), con token 200; `/ping` sigue abierto; en la app el
      catálogo carga 174 tarjetas y XHR/fetch funcionan con el parche. La vista
      embebida abre, cambia de límites y cierra ({ok:true}), y su página carga.
    - Cache-buster: `desktop-local-auth.js?v=1.0.0`.

136. **Arranque recuperable y VOD con reintento escalonado (Fases 1-2 del plan)**
    - El renderer se había cerrado 11 veces según el registro, sin recuperación.
    - `main.js`: si el renderer cae, se recarga la ventana una vez; si vuelve a
      caer, se deja un marcador y se reinicia con la GPU desactivada durante
      6 h (el marcador se borra tras 1 minuto estable). Se registra el motivo y
      el código de salida.
    - `main.js`: el registro ahora lleva fecha y hora ISO en cada línea.
    - `main.js`: el perfil de vídeo por defecto pasa de "nvidia" a "auto"
      (detección conservadora) en vez de asumir una GPU concreta.
    - `ui/js/desktop-controls.js`: al abrir un título, si el reproductor
      elegido no arranca en 12 s o da error, se reintenta en 3 pasos: elegido →
      modo directo (P1) → reproductor completo con 30 s (P2). Mensajes de
      estado visibles y sin reintentos duplicados.
    - Verificado en real: al matar el renderer, la ventana se recargó sola en
      1 s; un título que en P2 tardaba 19 s pasó a P1 a los 14 s y reprodujo a
      los 19 s; AMC HD y A&E HD siguen reproduciendo en vivo.
    - Cache-buster: `desktop-controls.js?v=2.0.35`.

135. **Textos del reproductor en vivo reparados (mojibake)**
    - Reporte del usuario: en el reproductor de TV en vivo muchas palabras
      salían mal escritas, "como jeroglíficos".
    - Causa: `ui/index.html` tenía cadenas doblemente codificadas (UTF-8 leído
      como Windows-1252 varias veces). Ejemplos: «Formato: Pantalla completa»,
      «Buscar dispositivos», «Cerrar», «PC EDITION · V2.0», «Búsqueda popular»,
      «detrás del gato», «3840×2160», «SECCIÓN».
    - Se decodificaron las rachas afectadas hasta su texto correcto (58
      cambios), sin tocar la estructura ni el JavaScript del reproductor.
    - `service/anime-sources.js`: reparados 6 caracteres U+FFFD en comentarios y
      mensajes («Último episodio», «película», «vídeo», «válida»).
    - Se normalizaron a LF los archivos que el checkout de git había dejado en
      CRLF (index.html, desktop-controls.js, desktop-patches.css, vix-meta.js,
      index.js), sin BOM.
    - Verificado en la app real: la barra del reproductor en vivo muestra
      «← Salir», «⚙ Opciones», «▣ Formato: Normal», «▣ Transmitir»,
      «⛶ Pantalla completa», «↻ Buscar dispositivos», «×», sin textos
      sospechosos; A&E HD reproduce (readyState 4, 7,4 s a los 12 s).

134. **Catálogo de ViX retirado**
    - Petición del usuario: quitar el catálogo de ViX.
    - Se revirtieron los cambios de la entrada 133: `vixMeta.getCatalog`, la
      operación `vixCatalog`, la suma de ViX en el Catálogo Completo, la
      pestaña Podcasts, la etiqueta ViX y sus estilos.
    - `service/vix-meta.js` vuelve a limitarse a metadatos de la portada y de
      On Demand (`getMeta`) para enriquecer fichas, como antes.
    - Cache-busters de vuelta a `desktop-controls.js?v=2.0.33` y
      `desktop-patches.css?v=2.0.74-gama`.
    - Se borró la caché `<userData>/vix-catalog.json`.

133. **Catálogo de ViX por secciones (películas, series, novelas, micro-dramas, podcasts)**
    - Petición del usuario: obtener el catálogo de vix.com/es-es en esas cinco
      secciones.
    - `service/vix-meta.js`: nuevas `SECTIONS` y `getCatalog`; lee cada sección
      pública de ViX (`__NEXT_DATA__`), marca cada título con su sección y tipo
      (película/serie), deduplica por id de ViX, cachea en
      `<userData>/vix-catalog.json` durante 24 h y usa póster cuadrado/hero
      cuando falta el vertical. `getMeta` sigue igual para enriquecer fichas.
    - `service/index.js`: nueva operación `vixCatalog` (con `force`); el
      Catálogo Completo suma ViX en Películas, Series, Novelas y Podcasts
      (micro-dramas dentro de Novelas) solo en la primera página, con límite de
      12 s y sin duplicar títulos ya presentes; se calienta 8 s tras el arranque.
    - `ui/js/desktop-controls.js`: nueva pestaña **Podcasts** en el Catálogo
      Completo, etiqueta de fuente **ViX** y contador de ViX.
    - `ui/css/desktop-patches.css`: color de la etiqueta ViX.
    - Verificado en real: `/vixCatalog` devuelve 258 títulos únicos
      (54 películas, 52 series, 52 novelas, 40 micro-dramas, 60 podcasts);
      Películas suma 54 tarjetas ViX, Series 52, Novelas 91 y Podcasts 60
      (más 30 de MovieZone). Al pulsar una tarjeta ViX se abre
      `https://vix.com/es-es/search?q=<título>` en el navegador integrado (la
      reproducción de ViX sigue siendo suya, con cuenta y DRM).
    - Cache-busters: `desktop-controls.js?v=2.0.34` y
      `desktop-patches.css?v=2.0.75-gama`.

132. **Catálogo completo con la fuente en cada portada y anime de TioAnime/JKAnime**
    - Petición del usuario: identificar en cada portada de qué catálogo viene
      (Cuevana, SoloLatino, PelisPlusHD, Animax) e incluir el catálogo anime de
      jkanime.net y tioanime.com, con reproducción.
    - `ui/js/desktop-controls.js`: la etiqueta de fuente de cada tarjeta cubre
      ahora todos los orígenes (MovieZone, Pluto, Cuevana, SoloLatino,
      PelisPlusHD, Animax, TioAnime y JKAnime) y el contador de la cabecera
      suma los títulos de TioAnime y JKAnime.
    - `ui/css/desktop-patches.css`: colores propios para las etiquetas nuevas.
    - `service/anime-sources.js`: nuevas `jkCatalog` (directorio JSON de
      JKAnime y búsqueda), `jkEpisodes` (episodios por el enlace del último
      capítulo) y `jkResolve` (extrae el m3u8/mp4 del reproductor jkplayer).
      TioAnime acepta búsqueda (`?q=`) y sus ítems se marcan como serie.
    - `service/index.js`: `/catalogPage` de anime suma TioAnime y JKAnime (con
      límite de 12 s por fuente), `/catalogEpisodes` devuelve sus episodios y
      `/resolve` reproduce `au_tio_ep_*`/`au_jk_ep_*` a través del proxy.
    - Verificado en real: Catálogo Completo → Anime muestra 181 portadas
      etiquetadas (MovieZone 30, Cuevana 30, SoloLatino 23, Animax 24,
      JKAnime 30, TioAnime 20, PelisPlusHD 24); la ficha de JKAnime abre sus
      episodios y el E1 reproduce HLS por el proxy (t 1,76 s a los 4 s); la de
      TioAnime muestra sus 8 episodios y el E8 reproduce el MP4 (t 2,13 s a
      los 6 s). Búsqueda "naruto": 12 resultados de TioAnime y 23 de JKAnime.
    - Cache-busters: `desktop-controls.js?v=2.0.33` y
      `desktop-patches.css?v=2.0.74-gama`.

131. **Directo 24/7 y salida MPEG-TS alineados con Hydra TV**
    - Análisis de Hydra TV 4.34.4 (APK en WSA) y de su port webOS: reproductor
      ijkplayer de baja latencia (búfer 2-4 s, `reconnect=1`, 20 s de timeout),
      resolución `startPlayLive` → `getSlbInfo` con lista de CDN y respaldo,
      cabeceras Content-Auth/Content-License, heartbeat de sesión y proxy que
      renumera segmentos y recorta los canales 24/7 al borde en vivo.
    - `service/proxy.js`: `rewriteHlsManifest` reescrito. Antes recortaba el
      final (dejaba los segmentos más viejos) y solo en el primer manifiesto;
      además solo se activaba si el nombre del stream contenía 24/7, que el
      portal nunca devuelve (da el código del canal), así que estaba muerto y
      habría roto el 24/7 si llegaba a activarse. Ahora:
      - detecta manifiestos maestros y VOD (`EXT-X-ENDLIST`) y no los toca;
      - en 24/7 quita 1-3 segmentos viejos según `TARGETDURATION` (mínimo 3),
        ajusta MEDIA-SEQUENCE/DISCONTINUITY-SEQUENCE, conserva KEY/MAP y añade
        `#EXT-X-START:TIME-OFFSET=-15`;
      - renumera después del recorte, para que la secuencia presentada avance
        siempre de forma monotónica entre refrescos.
    - `service/index.js`: el 24/7 se detecta también por el nombre del catálogo.
    - `service/live-ts.js`: salida `-mpegts_flags +resend_headers` y
      `-max_muxing_queue_size 1024`, como el relay FFmpeg.
    - Verificado en real: manifiesto 24/7 con 4 segmentos, `EXT-X-START` y
      secuencia 290354 → 290356 → 290357 → 290358 (un 409 recuperado solo por
      el refresco de token); AMC HD intacto (6 segmentos, sin START, +1 por
      refresco); Reproductor 1: 24/7 Futurama 40 s sin saltos ni seeks
      (latencia ~18 s), AMC HD y A&E HD 20 s limpios; Reproductor 2: Futurama
      30 s, AMC HD 30 s y La Granja VIP 1 HD 25 s estables.

130. **Directo estable en todos los canales: reintentos CDN, vigilancia de congelamiento y renovación de sesión**
    - Reporte del usuario: A&E HD también se congela; se generalizó la corrección a todo el directo.
    - Causa 1: el CDN del proveedor devuelve 502/503/504/429 transitorios en segmentos concretos y el proxy cacheaba esas respuestas de error (`max-age=120`), de modo que Chromium seguía pidiendo el segmento fallido.
    - Causa 2: si el portal renueva sesión o el proveedor invalida la sesión de reproducción, el token del directo quedaba respondiendo 409/403/401 de forma permanente; el reproductor reutilizaba el mismo token y no abría el canal.
    - `service/proxy.js`: `forward` reintenta hasta 4 veces con conexión nueva (`_freshConn`, `resolvedIp: ""`) ante 502/503/504/429; las respuestas no-2xx se envían con `Cache-Control: no-store, no-cache, must-revalidate`. Nuevo `setTokenRefresh`: ante 409/403/401 de un token de directo, re-resuelve el canal con `resolveLive(force)`, actualiza URL/cabeceras/IP en el token y reintenta una vez; peticiones concurrentes comparten un único refresco y se limita a uno cada 8 s. El handler `/hls/` pasa `tokenObj` para que los segmentos también puedan refrescar.
    - `service/index.js`: al crear el token en `resolveLive` registra el refresco mediante `magis.resolveLive(..., force)` + `dnsx.resolve`.
    - `ui/js/desktop-media.js`: watchdog de directo cada 1 s (`clearMediaWatchdog`/`startLiveWatchdog`): si `currentTime` no avanza en 4,5 s o no se decodifican fotogramas en 6,5 s, salta al siguiente rango bufferizado, luego a `hls.liveSyncPosition`/`startLoad`/`recoverMediaError` y tras 3 recuperaciones recarga la fuente (máximo 4 recargas). Se limpia al parar/cambiar de canal y se activa en HLS, mpegts y vídeo nativo, salvo la vista previa.
    - Verificado en real: Reproductor 1 A&E HD 90 s y 45 s continuos sin 503 visibles ni saltos; ECDF 30 s y 20 s con pausas breves recuperadas solas; Reproductor 2 A&E HD 30 s y 20 s estable tras descartar un token viejo que respondía 409; AMC HD 25 s y La Granja VIP 1 HD 20 s con un solo FFmpeg al cambiar de canal. Prueba aislada del refresco: dos peticiones concurrentes que reciben 409 comparten un solo refresco y ambas terminan en 200; si el refresco falla se devuelve 502.
    - Cache-buster: `desktop-media.js?v=2.0.24`.

129. **Corregido el congelamiento del directo: secuencia HLS normalizada**
    - Reporte: los canales en vivo se congelaban ("Cargando vídeo…") al cabo de
      unos segundos, sobre todo en el Reproductor 1 (HLS).
    - Causa: el manifiesto del proveedor cambia `#EXT-X-MEDIA-SEQUENCE` de forma
      errática entre peticiones y entre nodos (p. ej. 22864 → 22858 → 22866)
      aunque los segmentos sí avanzan y solo difunde ~6 (30 s). hls.js usa esa
      secuencia para situar el borde en vivo y los huecos: al oscilar salta fuera
      del búfer y el vídeo se queda parado.
    - `service/proxy.js`: nuevo `normalizeHlsMediaSequence`; renumera cada
      segmento una sola vez por token y manifiesto (identificado por `rd` o URL)
      con una secuencia monotónica +1, podando el estado a 80 segmentos.
    - `ui/js/desktop-media.js`: latencia de arranque a `liveSyncDurationCount: 3`
      (15 s), `liveMaxLatencyDurationCount: 8` y umbral de salto de hueco en
      `bufferStalledError` de 4 s a 10 s.
    - Verificado en real: AMC HD en Reproductor 1 fluye 50 s sin huecos ni
      saltos; La Granja VIP 1 HD 25 s estable; Reproductor 2 (FFmpeg) AMC HD 40 s
      y zapping rápido A3S → ECDF → A&E HD → AMC BO HD → AMC HD → A&E HD estable
      con un solo ffmpeg.
    - Cache-buster: `desktop-media.js?v=2.0.23`.

128. **Revertida la sintonización del directo que causó congelamientos**
    - Reporte del usuario: los canales en vivo se congelan desde hoy; ayer funcionaban bien.
    - Sospechosa: la entrada 112 (ajustes de latencia/búfer en HLS y mpegts en vivo, y
      `-rw_timeout 15 s` en `/liveTs`, que puede cortar fuentes lentas).
    - `ui/js/desktop-media.js`: HLS vuelve a `liveSyncDurationCount` 4,
      `liveMaxLatencyDurationCount` 12, búfer 60/120, `backBufferLength` 30 y
      `capLevelToPlayerSize` false; mpegts vuelve a `liveBufferLatencyChasing` false
      (12 s / 3 s) y sin limpieza automática de búfer.
    - `service/live-ts.js`: se quita `-rw_timeout` y se mantiene
      `-reconnect_on_network_error`. Se conservan los reintentos de la entrada 125.
    - Cache-buster: `desktop-media.js?v=2.0.22`.

127. **Animax en Vivo eliminado por completo**
    - Petición del usuario: quitar el botón Animax y su lista de canales en vivo para
      evitar más problemas, sin dejar rastro.
    - Se eliminó `ui/js/desktop-animax-live.js` y su `<script>` de `index.html`; se
      quitaron todos los estilos Animax en vivo de `desktop-patches.css` (botón 3D,
      panel lateral, filas, ocultación en pantalla completa y vídeo propio): 0
      referencias restantes.
    - La app ya no crea ni muestra ningún canal en vivo de Animax; no quedan elementos en
      el DOM ni estado guardado de esa función.
    - Se mantiene el catálogo de Animax (animes y doramas) en el catálogo completo, que es
      una función distinta; si también se quiere fuera, se elimina aparte.
    - Cache-buster: `desktop-patches.css?v=2.0.72-gama`. Copia del Escritorio sincronizada.

126. **Animax en Vivo movido al menú lateral con lista a la derecha**
    - Petición del usuario: quitar el botón del menú superior y ponerlo en el menú lateral
      izquierdo con el mismo diseño 3D; al pulsarlo, lista de canales en el menú lateral
      derecho y reproductor en el centro (hasta pantalla completa), como los demás canales
      en vivo.
    - `ui/js/desktop-animax-live.js` reescrito: pestaña ANIMAX en `#home-tabs` (gradiente
      rosa→violeta con relieve), panel derecho propio con los 7 canales, reproducción en
      el reproductor y reconexión: si falla, pide un token nuevo a `/api/animax-tv/now` y
      reintenta hasta 2 veces (más servidores alternativos).
    - CSS nuevo en `desktop-patches.css` (`.xp-animax-tab`, `.xp-animax-side`,
      `.xp-animax-row`). Cache-busters: `desktop-animax-live.js?v=2.0.4`,
      `desktop-patches.css?v=2.0.69-gama`.
    - Revisión de canales en vivo: AMC BO HD se probó 4 min; sufre micro-cortes de ~10 s
      (búfer pegado al punto de reproducción) que se recuperan solos; es inestabilidad de
      la fuente M3U (respuestas 4xx del proveedor), no un fallo del reproductor.
    - Verificado en la app real: pestaña en el menú lateral con 3D, panel con los 7
      canales, reproducción del primero y cambio de canal (Animax Clásico) sin errores;
      cerrar vuelve al inicio.

125. **Revisión: arranque y congelamiento del directo**
    - Consulta del usuario: «tarda en iniciar y sus canales en vivo se quedan congelados
      como que no cargaran».
    - Medido: `/ping` 200 a los 583 ms, ventana con título a ~1 s y UI con pósters a
      ~0,5 s tras recarga: el arranque del proceso es rápido; la espera percibida viene de
      la carga del portal y de la lista en vivo.
    - Reproducido: tras recargar con Reproductor 2, el vídeo quedaba con error 4 «Empty
      src attribute», motor destruido y readyState 0 indefinidamente.
    - Causa: `/liveTs` puede fallar al arrancar (FFmpeg aún sin datos, 502) y no había
      reintento cuando el fallo llegaba como evento `error` del vídeo.
    - `ui/js/desktop-media.js`: reintento automático (hasta 2 veces, cada 2,5 s) al fallar
      `/liveTs` con código 3 o 4. Cache-buster `desktop-media.js?v=2.0.21`.
    - Verificado: con el fix, el canal abre en P2 (`readyState` 4 a los 3 s); 5 canales
      seguidos abren en 2-16 s y P1 (HLS) reproduce.

124. **Botón 3D «Animax en Vivo» en el menú superior con sus canales en vivo**
    - Petición del usuario: botón en el menú superior para los canales en vivo de
      Animax (en vivo/latino, clásico, MAX, movie, dorama, SUB, K-pop and J-Pop) desde
      `animaxlatino.ai.studio`, con relieve 3D alusivo a Animax.
    - Fuente real: `/api/tv-channels` (7 canales Animax con logo) y
      `/api/animax-tv/now?channel=…` (programa actual + stream por `/api/hls-proxy`,
      que admite CORS `*`).
    - `service/animax.js`: `tvChannels()` y `tvNow()` con sonda del tipo de stream
      (HLS/MP4); ops `animaxTvChannels`/`animaxTvNow` en `catalogApi`.
    - `ui/js/desktop-animax-live.js`: botón 3D en `#home-notify`, ventana con los 7
      canales y reproducción en el reproductor; estilos en `desktop-patches.css`
      (gradiente rosa→violeta con relieve y especificidad alta).
    - Cache-busters: `desktop-patches.css?v=2.0.68-gama`,
      `desktop-animax-live.js?v=2.0.2`.
    - Verificado en la app real: botón con estilo 3D, ventana con los 7 canales y
      reproducción de Animax Latino (1920×1080, readyState 4).

123. **Doramas de Animax en la sección Novelas**
    - Petición del usuario: «extraer de este enlace catalogo de doramas y ubicarlos en el
      catalogos de novelas» (`https://animaxlatino.ai.studio/`).
    - El sitio expone `/api/doramas` (mismos filtros q/genero/anio/page/limit) con 474
      doramas, lista de géneros y años.
    - `service/animax.js`: nueva `doramas()`; `nav()` combina géneros y años de anime y
      doramas (48 géneros, 71 años).
    - `service/index.js`: `catalogPage` mezcla los doramas en la sección Novelas
      (`animaxCount`); las fichas `ad_` llevan etiqueta «Animax» y abren su enlace externo
      (serieskao.top).
    - Verificado en la app real: Novelas → 24 fichas de Animax (total 111); filtro Romance
      → 24; fichas `ad_` con URL externa.

122. **Animax Latinoamérica como fuente ANIME**
    - Origen: enlace `animaxlatam.github.io/ANIMAXTV` → APK de 16,4 MB (plantilla
      WebView con Capacitor/webtoapk) → `assets/config.json` cifrado (ENCF +
      AES-256-CBC, clave e IV extraídos de `AppConfig`) → sitio
      `https://animaxlatino.ai.studio`.
    - `service/animax.js`: API pública `/api/animes?q=&genero=&anio=&sort=&page=&limit=`
      con caché en memoria de 60 s; `nav()` devuelve sus géneros y años; `featured()` y
      `updates()` quedan disponibles. Los ítems enlazan a sitios externos
      (latanime.org, animeav1.com).
    - `service/index.js`: se mezcla en `catalogPage` para la sección Anime
      (`animaxCount`); nueva op `catalogNav` que une géneros y años de PelisPlusHD y
      Animax (40 géneros, 106 años).
    - `ui/js/desktop-controls.js`: etiqueta «Animax» (`is-ax`), contador y apertura de
      fichas externas con `__xuperOpenExternalItem`.
    - Cache-busters: `desktop-controls.js?v=2.0.32`, `desktop-patches.css?v=2.0.67-gama`.
    - Verificado en la app real: 24 fichas de Animax por página con su etiqueta, select
      con 40 géneros combinados, filtro Cyberpunk → 1 ficha, Shonen → 24, y clic en ficha
      externa capturando la URL de latanime.org.

121. **Filtros de género y año del catálogo (PelisPlusHD) a la vista**
    - Consulta del usuario: «los filtro por genero y año no estan funcionando».
    - Causa: el filtro sí llegaba al servicio y cambiaba las fichas de PelisPlusHD, pero
      estas se añadían al final de la cuadrícula (detrás de Pluto/Cuevana/MovieZone) y no se
      notaba; además cada consulta nueva podía esperar 20 s por SoloLatino antes de que se
      registrara el fallo de la anterior.
    - `service/index.js`: con género o año activo, las fichas de PelisPlusHD se muestran
      primero; el timeout de 20 s de SoloLatino marca el cortacircuitos (una sola espera por
      ventana de 5 min).
    - Verificado en la app real: género=acción → primera tarjeta `pp_`, contador 23;
      año=2024 → primera tarjeta `pp_`, contador 19, aplicado en ~9 s.

120. **Mejoras portadas de XuperTV-webOS-Desktop (lote rápido)**
    - Fuente: `Jeremy200045/XuperTV-webOS-Desktop` (v2.6.1). Se descargó la rama `main` y se
      comparó con esta instalación; se portaron solo piezas sueltas para no pisar las
      personalizaciones locales.
    - **Fix Play/Pausa**: `Fe.onpause` ya no reanuda el vídeo al pausar. Se añadió la bandera
      global `window.__xuperUserPaused` (la fija la barra VOD y la tecla espacio, y se limpia
      en `onplay`) que `app.js` consulta antes de reanudar. Antes, pausar desde la barra VOD
      se deshacía solo a los pocos ms.
    - **Fallback automático de portadas** (`ui/js/catalog-poster-fallback.js`): si una
      tarjeta no tiene imagen o su póster falla, busca una portada WebP ligera con caché
      persistente local, catálogo interno, Jikan, TVMaze e iTunes. Adaptado a esta app:
      detecta también tarjetas sin `src` ni `data-poster-src` y guarda la portada
      rescatada en `data-poster-src`.
    - **customApiFetch** (`service/index.js`): operación portada para que el fallback
      consulte APIs externas con caché de 10 min y redirecciones.
    - **Botón global «← Volver»** (`ui/js/desktop-touch-back.js`): visible en Detalle,
      Búsqueda, Ajustes y reproductor (abajo a la izquierda), con soporte táctil y arrastre
      horizontal de la barra de secciones. Recortado de la versión upstream (sin sus
      tarjetas de adulto/reproductor externo, que aquí no aplican).
    - Cache-busters: `app.js?v=3.1.189-gama`, `desktop-controls.js?v=2.0.31`,
      `desktop-patches.css?v=2.0.66-gama`, `catalog-poster-fallback.js?v=2.0.1`,
      `desktop-touch-back.js?v=2.0.1`.
    - Verificado en la app real: tras pausar con el botón de la barra VOD, el vídeo sigue en
      pausa 4,3 s después (antes se reanudaba); el botón Volver aparece en Ajustes y regresa
      al inicio; una tarjeta sin póster recibió una portada real del fallback.

119. **Catálogo de PelisPlusHD integrado (películas, series, doramas y anime)**
    - Petición del usuario: anexar el catálogo de `ww6.pelisplushd.to` / `pelisplushd.mx`
      (tiene cuenta), con todos sus géneros y por año, reemplazando duplicados de SoloLatino.
    - Nuevo `service/pelisplushd.js`: el sitio está detrás de Cloudflare (403 a clientes sin
      navegador), así que usa una ventana oculta de Chromium con partición persistente
      `persist:pelisplushd` y extrae el DOM ya renderizado. Listados en `/peliculas`,
      `/series`, `/animes` y `/generos/dorama`; filtros `/generos/<slug>`, `/year/<año>` y
      búsqueda `/search?s=`. Detalle con sinopsis, año, actores, director, póster,
      temporadas/episodios y servidores `li.playurl`.
    - `service/index.js`: se mezcla en `catalogPage` para las cuatro secciones (con
      `genre`/`year`), en `catalogEpisodes` (`pp_ep_…`) y en `resolve` (`pp_…` →
      `resolvePelisPlusStream`, devuelve el embed). Ops internas nuevas en `catalogApi`
      (`pelisplusNav/List/Detail/Episodes/Resolve`).
    - `ui/js/desktop-controls.js`: catálogo completo con selects de **Género** y **Año**
      (rellenados desde el sitio: 19 géneros y 106 años), etiqueta de fuente
      «PelisPlusHD», contador y reproducción por el reproductor embebido.
    - `service/sololatino.js`: hosts de embed añadidos (streamwish, vidara y variantes).
    - Dedupe: al entrar antes del filtro de SoloLatino, los títulos repetidos se quedan con
      la ficha de PelisPlusHD y se descartan los duplicados `sl_`.
    - Cache-busters: `desktop-controls.js?v=2.0.30`, `desktop-patches.css?v=2.0.65-gama`.
    - Verificado en la app real: catálogo con «24 de PelisPlusHD» por página y 782 páginas
      de películas, selects con 19 géneros y 106 años, temporadas y episodios de una serie,
      y reproducción embebida abierta desde película y desde episodio.

118. **Catálogo completo: Cuevana incluido y SoloLatino sin bloquear el catálogo**
    - Consulta del usuario: en el catálogo completo también se muestran películas y series
      de Cuevana y SoloLatino.
    - Verificado en la app real: Cuevana aporta 30 títulos por página en Películas, Series y
      Anime (etiqueta «Cuevana» y contador en el diálogo). SoloLatino aporta 0 ahora mismo:
      `sololatino.net` responde 403/reto de Cloudflare y sus páginas agotan el tiempo
      (`sololatino-debug.log`), así que no puede listar fichas sin una sesión válida
      (login con Turnstile). Si el usuario quiere su catálogo, hacen falta credenciales.
    - `service/index.js`: cortacircuitos de 5 minutos tras un fallo de SoloLatino para que
      no añada hasta 20 s de espera a cada página del catálogo completo.
    - Verificado: llamadas a `/catalogPage` de ~20 s pasan a 0,18-1,7 s tras registrar el
      fallo.

117. **Caché persistente de versiones del portal (como HidraTV)**
    - Petición del usuario: analizar HidraTV (instalada en WSA) y replicar en XuPer TV
      su actualización diaria de catálogo, fluidez y carga rápida. Análisis completo en
      `ANALISIS-HIDRATV.md`.
    - Descubierto en el APK real de HidraTV (Xuper Hydra 4.34.4): el cliente envía la
      `version` de cada columna guardada en SharedPreferences y el portal responde
      `304` (sin cambios) reutilizando los datos locales; también usa caché de imágenes
      Glide de 100 MB, ijkplayer con decodificación por hardware y BD local DBFlow.
    - `service/magis.js`: caché persistente por raíz/página en
      `<userData>/portal-cache/*.json` con `{version, items, at}`; se envía la
      `version` al portal y al recibir `304` se sirven los ítems guardados. Si hay
      error de red y la caché tiene menos de 3 días, se usa igualmente.
    - Verificado en la app real: al reiniciar, las seis raíces (featured, movies, series,
      anime, kids, free) conservaron su caché sin reescribirse (respuesta 304 del portal)
      y la UI siguió mostrando el catálogo (220 pósters en inicio, 372 en Películas).

116. **+18 desbloqueable con PIN sin desactivar el control parental**
    - Petición del usuario: «el control parental esta activo pero no me permite activar el
      boton contenido +18».
    - `ui/js/app.js`: con el control parental activo, el interruptor +18 ya no se bloquea;
      pide la contraseña y, si es correcta, muestra el +18 manteniendo el control parental
      activo (se vuelve a bloquear al reiniciar). Las notas del panel explican el estado.
    - `xpAdultAllowed()` depende solo del desbloqueo (`adultEnabled`), no de que el control
      parental esté desactivado: la pestaña +18 vuelve a aparecer tras el PIN.
    - Un PIN incorrecto muestra error y no cambia nada; ocultar el +18 no pide contraseña.
    - Cache-buster: `js/app.js?v=3.1.188-gama`.
    - Verificado en la app real: con control parental activo, PIN 9999 → error; PIN 1234 →
      +18 visible y pestaña +18 seleccionable; tras reiniciar vuelve a quedar bloqueado.

115. **Control parental más fácil: teclado numérico y activación directa del +18**
    - Petición del usuario: «mejorar la opción de control parental activar y desactivar ya
      que se pone un poco complicado para activar el botón de contenido +18».
    - `ui/js/app.js` (panel Control parental):
      - Teclado numérico en pantalla (1-9, 0 y ⌫) clicable bajo las cajas del PIN; los
        dígitos funcionan con ratón o con teclado físico esté enfocado el teclado o las
        cajas.
      - Navegación con flechas completa: cajas → teclado → botones → interruptor +18 y
        vuelta.
      - Si no hay contraseña y se pulsa el interruptor +18, entra directo al flujo de
        creación y al confirmarla activa el +18 sin pedir el PIN otra vez.
      - Se corrigió el orden de comprobación del PIN pendiente para que no choque con la
        creación de la contraseña.
    - Estilos del teclado en `ui/css/settings-wallpaper.css` (`.pl-keypad`, `.pl-key`,
      `.pl-key-del`). Cache-busters: `css/settings-wallpaper.css?v=2.0.4`,
      `js/app.js?v=3.1.187-gama`.
    - Verificado en la app real: clic en el interruptor → crear 1234 → confirmar → +18
      activo y pestaña +18 visible; activar control parental → +18 bloqueado; desactivarlo
      → restaurado; navegación con flechas en todas las direcciones y clic real de ratón
      en las teclas del teclado.

114. **Bordes resaltados en los botones de Opciones**
    - Petición del usuario: «resaltar los bordes de los botones en opciones».
    - `ui/css/settings-wallpaper.css`: borde cian translúcido
      (`rgba(125,211,252,.42)`) en ítems del menú, botón Salir, botones de cuenta,
      pestañas de historial, tarjetas de GPU, botones de diagnóstico y actualizaciones,
      interruptores y addons. El ítem activo usa borde cian más marcado conservando la
      franja roja izquierda; el foco/ratón mantiene borde blanco.
    - Cache-buster: `css/settings-wallpaper.css?v=2.0.3`.
    - Verificado en la UI real: bordes cian en reposo, blanco al enfocar, franja roja del
      ítem seleccionado intacta y switch con borde de píldora.

113. **Fondo de la pantalla de Opciones (Ajustes)**
    - Se añadió `ui/css/settings-wallpaper.css` y `ui/images/settings-wallpaper.jpg`
      (imagen facilitada por el usuario, JPEG 1344×756).
    - `#screen-settings` muestra la imagen con un degradado oscuro suave; el menú lateral
      pasa a cristal oscuro (0.74/0.58), los paneles a `rgba(8,11,19,.66)` y
      `.settings-right` a transparente, para que el fondo se vea sin perder legibilidad.
    - Cache-buster: `css/settings-wallpaper.css?v=2.0.1`.
    - Verificado en la UI real: `#screen-settings` con
      `background-image: …settings-wallpaper.jpg`, imagen cargada (1344×756) y sin capas
      opacas grandes encima.

112. **Rendimiento y conexión del reproductor (directo y VOD)**
    - Petición del usuario: «mejorar el rendimiento y conexion del reproductor tanto en
      vivo como cuando reproduce el catalogo de peliculas».
    - VOD (películas/series):
      - `ui/js/desktop-media.js`: los MP4/M4V/WebM se intentan reproducir directo (sin
        FFmpeg) cuando el códec está en Auto; si el formato falla, no hay audio decodificado
        o no hay imagen, se pasa solo al relay automáticamente. Antes todo el VOD pasaba por
        el relay FFmpeg (recodificando vídeo a H.264) aunque el archivo fuera nativo.
      - La resolución del relay tiene ahora un límite de 15 s: si el servicio no responde,
        se reproduce directo en vez de esperar indefinidamente.
    - Directo (TV en vivo):
      - HLS.js: configuración separada para directo (`liveSyncDurationCount` 3,
        `liveMaxLatencyDurationCount` 8, `maxBufferLength` 30/60, `backBufferLength` 20,
        `maxLiveSyncPlaybackRate` 1.1) manteniendo la de VOD (60/120/30).
        `capLevelToPlayerSize` activo.
      - mpegts.js: limpieza automática del búfer ya reproducido (60 s atrás / 30 s mínimo)
        y persecución de latencia en directo (máx. 10 s, mantener 3,5 s).
      - `service/live-ts.js`: entrada con `-rw_timeout 15s` y
        `-reconnect_on_network_error 1`; salida con `-muxdelay 0 -muxpreload 0
        -flush_packets 1` para reducir el retardo del muxer.
    - Verificado en la app real:
      - MP4 H.264/AAC servido por LAN: reproduce directo (`.../good.mp4`, readyState 4,
        audio decodificado), sin relay.
      - MP4 con audio AC-3: cae automáticamente al relay (`8795/s/...mp4`) y reproduce con
        audio.
      - MKV: usa el relay como antes.
      - HLS en directo: configuración aplicada (3/8/30/60/20/1.1); HLS VOD conserva
        4/60/120/30.
      - mpegts en directo: persecución de latencia y limpieza de búfer activas; el canal
        sigue reproduciendo.
      - `/liveTs`: FFmpeg con las nuevas opciones de entrada/salida; el canal reproduce.
    - Cache-buster: `js/desktop-media.js?v=2.0.20`.

111. **Textos del reproductor corregidos (mojibake / «jeroglíficos»)**
    - Petición del usuario: «revisar los nombres o textos en el reproductor aparecen mal
      escritos y con jeroglíficos».
    - Causa: ediciones anteriores guardaron algunos textos con doble/triple codificación
      UTF-8→Windows-1252 (mojibake). Afectaba a 49 líneas de `ui/index.html` (textos del
      reproductor, menús, diálogos), comentarios de `ui/css/desktop-patches.css`, un nombre
      de director en `ui/data/portal.js` y «URL no válida» en `main.js`.
    - Corrección: decodificación iterativa cp1252→UTF-8 solo en los tramos no ASCII
      afectados de `ui/index.html` y `ui/data/portal.js`; en `desktop-patches.css` y
      `main.js` se restauraron los caracteres de reemplazo (U+FFFD) con el texto correcto.
      `portal.js`: «Shin'ichirÃ´»→«Shin'ichirô», «ÃƒÂ­»→«í», «ÃƒÂ¡»→«á».
    - Verificado en la UI real: «Reproductor y códec», «Códec de vídeo: Auto / H.264 /
      Original», «Audio y subtítulos», «Categorías de TV», «Pequeño», «0°», «− Alejar
      2 niveles», «↻ Buscar dispositivos», «Detener transmisión», «CAPÍTULOS»; 0 caracteres
      de reemplazo/mojibake en el texto visible (`body.innerText`).
    - Sin cambios funcionales; `node --check` OK en `main.js`, `portal.js`,
      `desktop-controls.js`, `service/index.js` y `service/live-ts.js`.

110. **Botón «Grabar» en vivo corregido (siempre abre opciones y graba en Reproductor 1 o 2)**
    - Petición del usuario: «el boton de grabar en vivo le doy click y no hace ni muestra nada ninguna opcion corregir».
    - Causa 1: `ui/js/desktop-controls.js` solo abría el diálogo `xp-rec-overlay` si
      `liveTsInfo()` devolvía una URL `/liveTs` válida (modo Reproductor 2). En Reproductor 1
      el clic escribía un aviso en `#player-status` (que se ve como spinner a pantalla
      completa) y no mostraba ninguna opción. Además `__xuperLiveTsUrl` podía quedar obsoleto
      tras cambiar de P2 a P1.
    - Causa 2: las grabaciones cortas (<10 s) dejaban un `.part` de 0 bytes porque el MP4
      fragmentado esperaba al siguiente keyframe (GOP por defecto de 10 s).
    - Fix frontend (`ui/js/desktop-controls.js`):
      - `liveTsInfo()` devuelve `null` si no está activo el Reproductor 2; nueva función
        `liveTranscoding()`.
      - El clic en `#dpb-live-rec` siempre abre el diálogo «Grabar canal» con resolución, FPS,
        duración, carpeta y botón Elegir…; si se está en Reproductor 1 muestra la nota «Al
        iniciar se activará automáticamente el Reproductor 2 (H.264) para poder grabar.».
      - Al pulsar «Iniciar grabación» desde P1: limpia la URL `liveTs` obsoleta, llama a
        `window.__xuperPlayer.set({player:2,codec:"auto"})`, espera hasta 20 s a que haya
        stream (`waitForRecordStream`, con reintento `__xuperRestartLive` a los 2,6 s) y
        arranca la grabación.
      - Botón en modo grabación `⏹ mm:ss`; `recBusy` evita dobles clics; avisos de
        guardado/error en `#xp-player-toast` (toast visible) y `syncRecStatus()` al abrir.
    - Fix backend: `service/live-ts.js` transcodifica en vivo con `-g 50` y graba
      reencodeando con `-g 25` y `-flush_packets 1`; `writeRecording()` solo acepta
      fragmentos del `activeToken`. `service/index.js`: `recordStatus` incluye también
      `error`.
    - Estilos: `ui/css/desktop-patches.css` (`.xp-rec-note`,
      `.xp-rec-actions button:disabled`). `ui/index.html`: cache-busters
      `js/desktop-controls.js?v=2.0.29` y `css/desktop-patches.css?v=2.0.64-gama`.
    - Verificado con ratón real y app en marcha:
      - P1 + clic en botón visible → diálogo visible (`z-index 9500`) con todas las opciones,
        nota visible y botón Elegir…; Cancelar lo cierra.
      - P1 + Iniciar → cambia solo a Reproductor 2 (`{player:2,codec:"auto"}`), el servicio
        pasa a `active:true` y el botón muestra `⏹ 0:07`; al detener, toast «Grabación
        guardada: …mp4»; archivo de 5.834.156 bytes, 18,81 s, H.264 720×406 + AAC,
        decodificación FFmpeg sin errores.
      - P2 directo + Iniciar → nota oculta; grabación de ~5 s → `.mp4` de 3.800.384 bytes,
        5,12 s, H.264 1280×720 + AAC, decodificación FFmpeg sin errores.
      - P2→P1: `__xuperLiveTsUrl` vacío, sin falso positivo; el diálogo abre con nota y
        Cancelar cierra.
    - `LEEME.txt`/`README.md` no mencionaban grabación; sin cambios. Copia del Escritorio
      sincronizada con los 5 archivos modificados.

109. **Catálogo TioAnime retirado de la app**
    - Petición del usuario: «quitar catálogo de TioAnime». En `ui/data/anime-sources.js`
      se eliminaron los 42 ítems `au_tio_*` (`director: "TioAnime"`, fila
      `Anime · TioAnime`); quedan los 24 ítems de DoramasYT (`Novelas · DoramasYT`).
      Se añadió además un filtro de seguridad que descarta cualquier ítem `au_tio_*` o
      con `TioAnime` en director/fila aunque se regenere el archivo.
    - `tools/import-anime-sources.js`: ya no importa TioAnime (solo DoramasYT), de modo
      que una nueva ejecución no vuelve a añadirlo.
    - `ui/index.html`: cache-buster `data/anime-sources.js?v=3.1.187`.
    - No se borró nada del panel/portal ni de las cuentas Xtream o listas M3U. El módulo
      backend `service/anime-sources.js` se mantiene intacto pero ya no alimenta el
      catálogo visible.
    - Verificado en la UI real: `XUPERTV_PORTAL.items` queda en 634 ítems (610 base +
      24 DoramasYT) con 0 ítems TioAnime/`au_tio_*`; búsqueda «tioanime» → «No hay
      resultados»; «edgerunners 2» solo muestra las temporadas base T1/T2; pestaña ANIME
      sin fila `Anime · TioAnime`; pestaña NOVELAS con fila `Novelas · DoramasYT` y la
      búsqueda «secretaria kim» encuentra el dorama. El resto del catálogo sigue operativo.
    - Copia del Escritorio sincronizada (`ui/data/anime-sources.js` e `ui/index.html`).

108. **Carpeta de instalación en el Escritorio para instalar en otra PC**
    - Se creó `C:\Users\javier\OneDrive\Desktop\XuPer TV Gama Edition 2.0 - Instalador`
      con copia limpia de `v2.0.0`: `data\` (802 archivos, ~504,7 MB, sin `debug.log`),
      `INICIAR XUPERTV 3.1.96.bat`, `LEEME.txt` y `README.md` actualizados.
    - Incluye programa, Electron/Chromium, FFmpeg estático y HLS.js/mpegts.js; no requiere
      Node.js, Chrome ni instalador. `LEEME.txt` documenta la instalación en otra PC, los
      requisitos (Windows 10/11 x64, DirectX 11/H.264, 4 GB RAM, 2 GB disco, 1280×720,
      10 Mbps HD, puertos 8915/8795 libres, VC++ 2015-2022 recomendado) y solución de problemas.
    - No se copió el perfil `%APPDATA%\Super TV` ni `data\debug.log`.
    - Verificado: al ejecutar el `.bat` desde la carpeta del Escritorio arranca con el título
      `XuPer Tv Gama Edition 2.0`, `/ping` responde 200 (versión 3.1.97, `ffmpegPath`
      apunta a la copia) y escucha en 127.0.0.1:8915/8795 con el puerto 9222 cerrado.

107. **Aviso para canales que solo emiten audio**
    - Motivo: 4 emisoras de Android Latinos (`ALERTA BOGOTA`, `LA FM RADIO`, `LA MEGA`,
      `RCN RADIO UNO`, audio mp2) abren y avanzan audio pero no tienen pista de vídeo; el
      reproductor se quedaba en «Conectando con el vídeo…» con `videoWidth=0`.
    - `ui/js/desktop-media.js`: `scheduleAudioOnlyNotice()` revisa a los 9 s si el vídeo
      está reproduciendo con `videoWidth=0`, bytes de audio decodificados >0 y 0 bytes de
      vídeo decodificados; entonces muestra «Este canal solo emite audio (sin vídeo).».
      El temporizador se cancela al cambiar de canal (`stop()`).
    - `ui/js/app.js`: `rs("")` no borra ese aviso mientras siga sonando un canal solo audio
      (antes `ontimeupdate` → `v()` y el intervalo de 2 s lo limpiaban cada ~250 ms).
    - Caché: `desktop-media.js?v=2.0.19`, `app.js?v=3.1.186-gama`.
    - Verificado en la UI real con `RCN RADIO UNO` (`a08z`): a los 10, 13 y 16 s el aviso
      permanece visible, `readyState=4`, `currentTime` avanza, `videoWidth=0`,
      `webkitAudioDecodedByteCount>0` y `webkitVideoDecodedByteCount=0`.

106. **Android Latinos TV: canales caídos ya no se listan y espejos lentos se conservan**
    - Motivo: al cargar `https://android-latinos.com/tv/tv2342.php` en el Catálogo IPTV,
      muchos canales se quedaban en «Cargando vídeo…» / error en ventana y pantalla completa.
    - Diagnóstico: la lista trae 761 entradas (124 canales HLS × 5 hosts
      `181.225.96.{98,99,100,101,102}:8000/play/<code>/index.m3u8` + 141 `FIBERLINK` en
      `181.225.190.242:8000/play/aXXX`). 17 FIBERLINK devuelven HTTP 200
      `application/octet-stream` con 0 bytes (ffmpeg: `Error number -138`); los 5 espejos
      de `TELEVID` (`a09l`) dan 404; `probeStream` daba por buena la URL solo con las
      cabeceras HTTP y los 17 canales muertos quedaban listados y colgaban el reproductor.
      Además `xpProbeUrl` (5 s) descartaba falsamente `Hogar TV` en el host `.102`
      (responde en ~150 ms).
    - `service/index.js` (`probeStream`): ahora espera el primer byte real del cuerpo antes
      de responder `ok:true` (con `Content-Length: 0` falla al instante; si no llegan datos,
      corta por tiempo y devuelve `ok:false, error:"tiempo agotado (sin datos)"`). Mantiene
      redirecciones y el contrato `{ok,status,finalUrl,contentType}`.
    - `ui/js/app.js` (`xpProbeUrl`): tiempo por URL 5000→8000 ms y watchdog 9000→12000 ms
      (la sonda completa sube de ~22 s a ~59 s con 12 en paralelo y barra de progreso).
    - `ui/index.html`: `app.js?v=3.1.185-gama` (luego 3.1.186-gama por la entrada 107).
    - Verificado en la UI real (Catálogo IPTV → Android Latinos): 761 comprobados →
      **739 canales cargados y 22 sin señal ocultados** (5 TELEVID 404 + 17 FIBERLINK sin
      bytes; 0 muertos en la lista; `Hogar TV` host `.102` conservado; 615 m3u8 + 124
      FIBERLINK). Toast: «Android Latinos TV: 739 canales · 22 sin señal ocultados en el menú
      de canales». Reproducción real en pantalla completa (`#screen-player.is-fullscreen`,
      motor `mpegts`): `FIBERLINK - 3ABN` (`a001`, 1280×720, `currentTime` 1,03→2,55 s),
      `Hogar TV` host `.102` (`a02o`, 1920×1080, 1,20→2,71 s) y `AE HD` host `.99`
      (1920×1080, `readyState=4`). No se borró nada de la lista/addon: el filtro es solo de
      salida al cargar. Las 4 emisoras solo audio se conservan y muestran el aviso de la
      entrada 107.

105. **Botón +18 en TV en vivo ligado al control parental de contenido +18**
    - Motivo: al activar el control parental de contenido +18 debía aparecer un botón +18
      debajo de TV en vivo con la lista de canales para adultos, y desaparecer al desactivarlo.
    - `ui/js/app.js`: envoltorios sobre `Zt`/`Qt` y sobre `_activate` que sincronizan el
      botón/pestaña `+18` (`xpSyncAdultTab`, `xpShowAdultList`), snapshot `xpAdultSnap`
      para recordar la categoría/filtro previo y filtro `xpIsAdultChannel`; si la categoría
      18+ del portal no está disponible se usa la categoría 18+ como respaldo. Con
      `xpAdultOnly` activo la lista y la búsqueda del reproductor muestran solo canales
      adultos; al desactivar el control parental se restaura la lista normal y se elimina el
      botón +18.
    - `ui/index.html` y `ui/css/desktop-patches.css`: estilos del botón/pestaña +18 y
      cache-busters (`app.js?v=3.1.184-gama`, `desktop-media.js?v=2.0.18`,
      `desktop-video-intercept.js?v=2.0.11`, `desktop-patches.css?v=2.0.63-gama`).
    - Verificado en la UI real: con contenido +18 activado aparece +18; al pulsarlo se abre la
      lista solo de canales adultos; navegación por teclado y ratón; con addons M3U cargados
      también filtra; al desactivar el control parental el botón +18 desaparece y vuelve la
      lista normal. Sin cambios en el catálogo/panel (solo filtrado de salida).

104. **Catálogo SoloLatino (películas, series, anime y doramas) y reproducción con servidor alterno**
    - Motivo: ampliar el catálogo de la app con el portal `https://sololatino.net/`
      sin duplicar títulos ya presentes en LaMovie, Cuevana o Pluto TV, y con
      soporte de reproducción dentro de la ficha de catálogo.
    - Fuente: nuevo módulo `service/sololatino.js`. La navegación se hace con una
      `BrowserWindow` oculta sobre la partición `persist:sololatino` (User-Agent
      Chrome/131, cola serializada de peticiones y `backgroundThrottling:false`).
      Se añadieron `browse`, `episodes` y `resolve` al servicio y las ramas `sl_`
      en `service/index.js` (`catalogPage`, `catalogEpisodes`, `resolve`).
    - Catálogo: SoloLatino aporta Películas (`sl_movie_`), Series (`sl_show_`),
      Anime (`sl_anime_`, publicado como serie con temporadas completas) y
      Doramas (`sl_novel_`, publicados en la pestaña **Novelas**). Kids no recibe
      ítems de SoloLatino. Cada ítem se marca con `.dcat-source.is-sl`.
    - Duplicados: índice persistente `%APPDATA%\Super TV\sololatino-dedupe.json`
      (TTL 24 h, ~16.856 claves de LaMovie+Cuevana+Pluto) más las claves de la
      misma respuesta. Solo se filtra la salida de `source:"sololatino"`; no se
      elimina nada del catálogo ni del panel. Si una página de browse venía con
      tarjetas pero 0 ítems válidos no se guarda en caché.
    - Paginación: corregida la condición de carrera de `catalogPage` en
      `service/index.js`; los callbacks síncronos de las ramas Pluto y Cuevana
      llamaban a `finish()` antes de que SoloLatino incrementara `pending`
      (`setImmediate(function(){finish()})` en ambas ramas).
    - Detalle: `catalogEpisodes` para `sl_` devuelve temporadas y episodios.
      En la UI se verificó el cambio de temporada y la vuelta desde el detalle
      (`#dcat-ep-back`, `#dcat-close`).
    - Reproducción: `/resolve` para `sl_` devuelve `{url, embedUrl, wrapperUrl,
      isEmbed:true, embedType:"iframe", server}`. La UI abre el overlay local
      `.dp-embed-overlay` con el wrapper
      `http://localhost:8915/sololatino/embed?url=...` (iframe). La resolución
      `sl_` queda fuera de `_httpResolveCache`. `preload.js` expone además
      `openEmbedView/setEmbedBounds/closeEmbedView` como vía alternativa inerte.
    - Sesión de embeds: `installEmbedSessionHooks()` y `syncEmbedCookies()`
      copian las cookies de `persist:sololatino` a `session.defaultSession`,
      fijan User-Agent Chrome/131, `Accept-Language` y `Referer:
      https://sololatino.net/` cuando falta, y retiran `Content-Security-Policy`,
      `Content-Security-Policy-Report-Only` y `X-Frame-Options` para los hosts de
      `EMBED_HOSTS`.
    - Auto-fallback de servidor: `pageResolvePlayer(skipToks)` acepta tokens a
      omitir y `probeEmbedUrl()` comprueba la salud del embed. Si el botón
      principal (`player.pelisserieshoy.com`) no responde sano, `resolve`
      reintenta con el siguiente servidor disponible (`Servidor 2` →
      `embed69.org`). La salud por host se cachea 5 minutos y el log registra
      `probe <host> -> ok|fail`.
    - Guard de popups/capas trampa: en los frames embebidos se sustituye
      `window.open` por un objeto inerte (`__xuperPopupGuard`) y, en hosts tipo
      Vidhide/morencius (`morencius.com`, `hanerix.com`,
      `allisonargueworker.com`), un `MutationObserver` más un intervalo de
      400 ms retiran capas transparentes a pantalla completa, iframes sandbox y
      diálogos publicitarios ajenos al reproductor (`__xuperTrapGuard`), de modo
      que el clic real llega al botón de JWPlayer.
    - Caché de UI: `ui/index.html` usa `desktop-controls.js?v=2.0.28` y
      `desktop-xtream.js?v=1.0.14`; estilos de overlay y etiqueta de fuente en
      `ui/css/desktop-patches.css`.
    - Verificado en la app real (CDP sobre la ventana normal): Películas p1
      432 páginas, 143 tarjetas y 25 de SoloLatino (contador 7.696); Series p1
      95 páginas (1.292 títulos, 25 SL); Anime p1 33 páginas (1.006 títulos,
      25 SL); Novelas p1 11 páginas (78 títulos, 27 SL); Kids p1 4 páginas
      (160 títulos, 0 SL). Detalle `sl_anime_ao-ashi` con T1 (24 eps) y T2
      (8 eps, T2·E1 «Línea de salida»); detalle `sl_novel_de-nueve-a-seis` con
      T1 (7 eps). Resolve de `sl_ep_ao-ashi_t2e1` y `sl_ep_de-nueve-a-seis_t1e1`
      devuelve `Servidor 2` con wrapper embed69.
    - Flujo completo comprobado con **Hershey**: clic en la tarjeta → overlay
      «Hershey · Servidor 2» (wrapper embed69 `/f/tt17055444`) → clic real en
      Play → tutorial → iframe `morencius.com/embed/...` → anuncios omitidos →
      clic real en el video → `jwState:"playing"`, `<video>` `readyState:4`,
      `currentTime` avanzando 0 → 7,41 s, duración 6474 s. Evidencia en
      `%TEMP%\opencode\evidence-hershey2.png`. Log de resolución:
      `probe player.pelisserieshoy.com -> fail` y `probe embed69.org -> ok`.
    - Limitaciones: `player.pelisserieshoy.com` sigue devolviendo 403 de
      Cloudflare (`error code: 1006`) desde este equipo, por lo que la vía
      operativa es el servidor alterno embed69. El inicio de sesión de SoloLatino
      (Turnstile) no se pudo completar porque el usuario no facilitó credenciales;
      se opera en modo público con sesión persistente. Stalker, cuentas Xtream y
      `xuper_m3u_addons` no se tocaron.
    - Archivos: `service/sololatino.js`, `service/index.js`,
      `ui/js/desktop-controls.js`, `ui/js/desktop-xtream.js`,
      `ui/css/desktop-patches.css`, `ui/index.html`, `preload.js`. Copias previas
      en `backups/`: `service-index.js.before-sololatino`,
      `desktop-controls.js.before-sololatino`,
      `desktop-xtream.js.before-sololatino`,
      `desktop-patches.css.before-sololatino`, `index.html.before-sololatino`
      (no existía copia previa de `preload.js`).

103. **TV en vivo: vista global de Favoritos (todos los canales con estrella, entre categorías y addons)**
    - Motivo: la estrella de favoritos de canales en vivo solo filtraba dentro de
      la categoría cargada (`J`). Al pulsar **Favoritos** en el menú superior solo
      se veían los favoritos de esa categoría; los de otras categorías o addons
      desaparecían.
    - Solución en `ui/js/app.js`:
      - La lista base de la categoría actual vive en `__xLiveBase`; la lista
        visible `J` puede ser la lista base o la lista global de favoritos.
        `window.__xuper.channels` y `X.channels` son ahora un getter de `J`.
      - Al marcar un canal como favorito se guarda un snapshot del canal en el
        perfil local (`xuper_local_profile_v1` → `liveFavoriteData`, clave de
        `se(canal)`, sin `liveAddressList` ni campos internos `$`). Se mantiene
        `liveFavorites` como hasta ahora.
      - `__xFavBuild()` reconstruye la lista de favoritos con todos los canales
        marcados: canales de la categoría actual, snapshots guardados y fuentes
        cacheadas (categorías con `.channels`, addons M3U, Pluto TV y Plex TV).
        Los favoritos antiguos sin snapshot se completan al cargar las categorías.
      - El botón **Favoritos** del menú superior, el botón rápido `.f-fav`, el
        botón `.pc-btn-fav` de la lista del reproductor y el botón de escritorio
        `#dpb-live-fav` activan/desactivan el filtro global mediante
        `__xSetFav()`. La estrella superior se enciende en dorado y el badge de la
        lista del reproductor muestra «Favoritos». Al desactivar se restaura la
        categoría base y el canal seleccionado anterior.
      - En modo Favoritos, quitar una estrella (en la lista o en el toolbar
        «Favorito» del reproductor) reconstruye la lista sin ese canal; si ya no
        quedan favoritos se muestra «Aún no tienes canales favoritos. Pulsa la
        estrella de un canal para agregarlo.». Al cambiar de categoría o pulsar
        «Todos» se sale automáticamente del filtro.
      - Se conserva el canal real en reproducción (`__xLiveNow`) al cambiar el
        filtro dentro del reproductor, para infobar, reintentos y
        `window.__xuperRestartLive`. `xpRememberTv`/`xpRestoreTv` guardan y
        restauran también el estado Favoritos al ir a Pluto/Plex TV y volver.
      - La sincronización visual (`Fa()` y apertura de la lista del reproductor)
        actualiza badge, botón `#dpb-live-fav` y estado activo.
    - Caché: `ui/index.html` pasa a `js/app.js?v=3.1.176-gama` y
      `css/live-favorite-width.css?v=2.0.1` (estilo dorado de la estrella
      superior activa). Copias previas en
      `backups/app.js.before-global-live-favorites`,
      `backups/index.html.before-global-live-favorites` y
      `backups/live-favorite-width.css.before-global-live-favorites`.
    - No se eliminó ni modificó ningún canal del catálogo, panel, Stalker,
      cuentas Xtream ni entradas de `xuper_m3u_addons`; el filtro es solo de
      presentación.
    - Verificado en la app real: con favoritos en AMC BO HD y NBA Eventos, el
      botón superior Favoritos muestra exactamente esos 2 canales (estrellas
      marcadas, botón dorado y `.f-fav` activo) y al pulsarlo de nuevo vuelve a
      «Todos» (1036 canales) conservando el canal seleccionado. Se marcó por UI
      ESPN de la categoría «Deportes en Vivo (TvPlus)» (`tvplus:espn`), apareció
      junto a los favoritos de la categoría del portal y se quitó desde el propio
      modo Favoritos. Reproducción desde Favoritos: NBA Eventos en vivo,
      `readyState` 4, 1280×720, infobar «NBA Eventos»; lista del reproductor con
      solo 2 favoritos, badge «Favoritos», `pc-btn-fav` y `#dpb-live-fav`
      activos; al alternar el filtro dentro del reproductor el vídeo siguió
      reproduciendo sin perder el canal. Persistencia comprobada tras recargar
      (`liveFavorites` + `liveFavoriteData` con AMC BO HD y NBA Eventos;
      Favoritos muestra ambos). Estado vacío comprobado en memoria sin tocar el
      perfil. Ida y vuelta a PLUTO TV con Favoritos activo restaura la lista y
      la selección.
    - Archivos: `ui/js/app.js`, `ui/index.html`, `ui/css/live-favorite-width.css`.

102. **Reproductor VOD: red de seguridad para cualquier fuente no portal**
    - Motivo: tras el arreglo de Chad Powers (entrada 101) se revisó si el mismo
      fallo podía repetirse en otra película o serie. El problema de fondo era que
      `ds()` en `ui/js/app.js` solo resolvía ítems `_portal` o con id `mz_`/`cv_`;
      cualquier ítem no portal sin `streamUrl` terminaba sin fuente (vídeo vacío).
    - Solución: además de la regla anterior, `ds()` ahora usa `streamUrl` si existe
      y, si el ítem no es externo y tiene `id`, lo resuelve igualmente por `cs()`
      (servicio `/resolve`). Así cualquier fuente futura o ítem sin `_portal` recibe
      reproducción o un error claro, nunca un reproductor vacío.
    - Caché actualizada a `js/app.js?v=3.1.174-gama`. Copia previa en
      `backups/app.js.before-ds-fallback`.
    - Verificado en la app: Chad Powers (serie LaMovie) reproduce 1440×720;
      película LaMovie «Yo soy Rocky (2026)» (`mz_movies_107043`) 1920×958; ítem
      Pluto sin `_portal` ni `streamUrl` («13 horas», `pluto_movie_...`) resuelto
      por la nueva red de seguridad y reproduce 1216×684; película del portal
      «Milagros inesperados» sigue reproduciendo 1280×715 por el relay 8795.
    - Archivos: `ui/js/app.js`, `ui/index.html`.

101. **Chad Powers (2025): reproducción corregida (no era el enlace ni el códec)**
    - Síntoma: al buscar «Chad Powers (2025)», abrir la ficha y pulsar Reproducir,
      el reproductor quedaba vacío (`video.error` código 4 «Empty src attribute») y
      no se hacía ninguna petición a `/resolve`.
    - Comprobación: el enlace y los códecs están correctos. LaMovie y Cuevana
      devolvieron los 12 episodios (T1 y T2) con respuesta 200 y HLS H.264/AAC
      (`avc1.64001f`/`avc1.640028`, `mp4a.40.2`; 1440×720/960×480 en T1 y
      1280×720/852×480 en T2). El portal (H.265) es otra ruta aparte y no era el
      título reportado.
    - Causa: los ítems de LaMovie (`mz_...`) y Cuevana (`cv_...`) abiertos desde la
      búsqueda/detalle llegan con `portal:false`; en `ds()` de `ui/js/app.js` caían
      en la rama de «portal con mediaInfo diferido» o en `a.streamUrl`, sin llamar
      al resolvedor `cs()`.
    - Solución en `ui/js/app.js`: en `ds()` se excluyen los ids `mz_`/`cv_` de la
      rama diferida (`!/^(?:mz_|cv_)/.test(a.id)`) y se resuelven directamente por
      `cs()` cuando el ítem o el episodio tienen id `mz_`/`cv_`. Caché actualizada
      a `js/app.js?v=3.1.173-gama` en `ui/index.html`.
    - Verificado en la app: búsqueda «Chad Powers» → ficha → Reproducir llama a
      `/resolve?contentId=mz_ep_39095&...&seriesContentId=mz_tvshows_39093` (200),
      `readyState` 4, 1440×720, HLS con 2 niveles, reproduciendo sin errores e
      infobar «Chad Powers (2025) - Chad Powers: Temporada 1 Episodio 1».
    - Regresión: película del portal «Milagros inesperados» (1280×715 por relay
      8795) y película Cuevana «November 1963 (2026)» (`cv_movies_77810`,
      1920×800) reproducen sin errores.
    - Archivos: `ui/js/app.js`, `ui/index.html`.

100. **Marco amarillo del vídeo en vivo eliminado**
    - Nuevo `ui/css/live-focus-hidden.css?v=1.0.0` (cargado en `index.html`
      después de `live-favorite-width.css`): desactiva el `::after` dorado
      (`#C9A867`) de `.live-focus.is-focused`/`:hover` y su halo, además de
      cualquier `outline`/`box-shadow` sobre `.live-focus`.
    - El foco lógico con mando se conserva intacto; solo desaparece el marco
      visible que se superponía a los botones del menú lateral izquierdo.
    - Verificado con el puntero real sobre el vídeo: `::after` pasa a
      `content: none`, `border: 0`, `box-shadow: none`; capturas antes/después
      sin marco.
    - Archivos: `ui/css/live-focus-hidden.css` (nuevo), `ui/index.html`.

99. **Botón para ocultar/mostrar el menú lateral izquierdo**
    - Nuevo `ui/js/desktop-sidebar-toggle.js?v=1.0.0`: botón en la esquina
      superior izquierda del inicio con icono ☰/▶ y etiqueta «Ocultar»/«Mostrar».
      Alterna la clase `sidebar-hidden` en `#screen-home` y guarda el estado en
      `localStorage.xuper_sidebar_hidden_v1`, de modo que sobrevive al reinicio
      y a los re-enfoques de `app.js`.
    - `ui/css/home-wallpaper.css?v=2.0.3` oculta `.home-tabs` y
      `.home-sidebar-bg` cuando el menú está oculto, y aprovecha el ancho:
      las páginas de catálogo pasan a `left:0` y `zoom:1`, el vídeo en vivo a
      `left:0`/`1472px` (incluido el `<video>`, `.live-frame` y `.live-info`),
      y la marca superior se acerca a la izquierda.
    - El botón conserva el foco con mando: al enfocarlo y pulsar Derecha pasa al
      primer botón de la barra superior; al pulsar Abajo entra al menú lateral
      si está visible o al contenido si está oculto.
    - Verificado con capturas reales: menú visible/oculto/restaurado, estado
      persistido tras recargar, lista de canales y catálogo completos sin el
      panel izquierdo, y navegación de foco correcta.
    - Archivos: `ui/js/desktop-sidebar-toggle.js` (nuevo),
      `ui/css/home-wallpaper.css`, `ui/index.html`.

98. **Nombre de la app: «XuPer Tv Gama Edition 2.0»**
    - A petición del usuario, se cambió el nombre visible de «Xuper TV Gama
      Edition» a **XuPer Tv Gama Edition 2.0** en toda la app.
    - Título de la ventana y cuadro de error (`main.js`), `<title>` y textos
      de bienvenida/retransmisión (`ui/index.html`), marca del menú principal,
      «Sobre nosotros», «Mi cuenta» e insignia (`ui/js/app.js`), comentarios de
      marca y mensajes de DLNA/ventana/catálogo.
    - Se mantuvo `productName: "Super TV"` en `package.json` para no cambiar la
      ruta `%APPDATA%\Super TV` ni perder ajustes, listas y cuentas. La versión
      interna sigue siendo `3.1.97` / PC `2.0.0`; el «2.0» del nombre es la
      denominación pedida por el usuario.
    - Caché actualizada: `app.js?v=3.1.172-gama`,
      `desktop-home-brand.js?v=1.0.4`, `desktop-controls.js?v=2.0.26`,
      `desktop-window.js?v=2.0.1`, `desktop-catalog-fix.js?v=1.0.2` y
      `home-wallpaper.css?v=2.0.1`.
    - Archivos: `main.js`, `ui/index.html`, `ui/js/app.js`, `desktop-dlna.js`,
      `ui/js/desktop-controls.js`, `ui/js/desktop-window.js`,
      `ui/js/desktop-catalog-fix.js`, `ui/js/desktop-home-brand.js`,
      `ui/css/desktop-patches.css`, `ui/css/home-wallpaper.css`.

97. **Nuevo fondo urbano y bordes resaltados en los menús del inicio**
    - Se sustituyó `ui/images/home-wallpaper.jpg` por la nueva imagen enviada
      (ciudad nocturna anime con luna y cristales, 1280×720).
    - Se actualizó `ui/css/home-wallpaper.css` a `?v=2.0.1` para resaltar los
      bordes: botones del menú superior y del menú lateral izquierdo pasan a
      borde cian `rgba(125,211,252,.62)` con brillo suave; al enfocarse usan
      borde blanco de 2 px de diseño y halo cian. La píldora del foco y los
      elementos seleccionados también llevan borde claro y resplandor.
    - Verificado con captura real y estilos calculados: el fondo muestra la
      ciudad; los botones normales tienen borde `rgba(125,211,252,.62)` y los
      seleccionados `rgba(186,230,253,.98)` de 2 px de diseño con halo.
    - Archivos: `ui/images/home-wallpaper.jpg`, `ui/css/home-wallpaper.css`,
      `ui/index.html`.

96. **Estrella de favorito separada del nombre en la lista lateral de canales**
    - Síntoma: con nombres largos, la estrella de favorito (botón absoluto a la
      derecha de cada `.live-row`) caía encima del texto del canal.
    - Causa: `.row-name` ocupaba todo el ancho de la fila y la estrella se
      superponía sin que el texto se recortara antes de ella.
    - Solución: nuevo `ui/css/live-favorite-width.css?v=2.0.0`, cargado tras
      `home-wallpaper.css`: la fila reserva 80 px de diseño a la derecha, el
      botón `.channel-star` pasa de 44×44 a 52×52 px y se coloca a 14 px del
      borde, con sombra al enfocarlo. El nombre sigue con `ellipsis` y termina
      antes del botón.
    - Verificado en la app: antes el nombre llegaba hasta el borde de la fila
      (`right 1629`) y la estrella empezaba en `1577`, solapándolo; después el
      nombre termina en `1562` y la estrella empieza en `1573`, con 11 px de
      separación. Captura real: títulos largos muestran «...» y la estrella
      completa y centrada en su botón. El clic de favorito sigue funcionando.
    - Archivos: `ui/css/live-favorite-width.css` (nuevo), `ui/index.html`.

95. **Fondo de pantalla en el menú principal con menús translúcidos**
    - Se copió la imagen enviada por el usuario a
      `ui/images/home-wallpaper.jpg` (1280×720) y se añadió
      `ui/css/home-wallpaper.css?v=2.0.0`, cargado después de `pc-layout.css`.
    - `ui/css/home-wallpaper.css?v=2.0.0` coloca la imagen como fondo de
      `#screen-home` con `cover`, un degradado oscuro ligero para contraste y
      hace transparentes: barra superior (`#home-notify .notify-item`), menú
      lateral izquierdo (`.home-sidebar-bg`, `.tab-item`, `.tab-pill`) y lista
      lateral derecha de canales (`.live-list`, `.live-row`). Se añadieron
      sombras de texto para mantener la legibilidad.
    - El fondo también se ve en las pestañas de catálogo (Películas, Series,
      etc.) porque `.home-page` dejó de pintar su color sólido. Las pantallas
      de detalle, búsqueda, ajustes y reproductor conservan su fondo original.
    - Verificado con capturas reales: antes el menú era sólido `#080c14`;
      después se ve la imagen detrás de los tres bloques con los botones
      translúcidos. Estilos calculados: fondo de inicio con
      `url(images/home-wallpaper.jpg)` y `cover`; botones superiores
      `rgba(6,11,23,.26)`; filas derechas `rgba(8,13,26,.30)`;
      `.home-page` transparente.
    - Archivos: `ui/images/home-wallpaper.jpg` (nuevo),
      `ui/css/home-wallpaper.css` (nuevo), `ui/index.html`.

94. **Seis cuentas Xtream cargadas desde la imagen del usuario**
    - Se añadieron las 6 credenciales enviadas en la imagen como cuentas
      `Código · …` en Addons M3U, sin quitar ni reindexar ninguna lista M3U ni
      cuenta Stalker: el total pasó de **65 listas / 21 Xtream** a
      **71 listas / 27 Xtream** (`localStorage.xuper_m3u_addons`).
    - Verificadas contra el servicio local (`xtreamApi` + `xtreamChannels`):
      **3 activas** — `line.tivi-ott.net` (5DPMT6, 22.089 canales, 311/145
      categorías de VOD/series, vigente hasta 2027-01-18), `31.43.191.125:8080`
      (6kdELGRxmbjf, 263 canales) y `hope81.top` (Db82h4, 1.927 canales,
      31/26 categorías). Las otras 3 responden error del proveedor:
      `23.153.217.158:8080` HTTP 404, `1tv41.icu:8080` `auth:0`/ECONNRESET y
      `cf.business-cloud-neo.com` HTTP 513. Se conservan en la lista aunque no
      entregan señal, por si el proveedor las reactiva.
    - En la interfaz: el catálogo IPTV muestra **71 listas instaladas** y el
      panel Xtream **27 cuentas**, incluidas las 6 nuevas. Al abrir la de
      `31.43.191.125` se cargaron sus canales y el primero reprodujo con HLS
      (`readyState` 4, 1920×1080, tiempo avanzando).
    - Archivo: solo datos de `xuper_m3u_addons` (sin cambios de código).

93. **«Milagros inesperados»: reproduce en PC (HEVC y puente de vídeo)**
    - La ficha del Portal reproduce la copia H.265/HEVC de 720p. En PC la app
      marcaba el equipo como compatible HEVC (`ul()`) y pedía al servicio
      `/resolve?...&hevc=true`; el relay copiaba HEVC dentro de MP4 y Chromium
      no podía decodificarlo (se quedaba en «Cargando vídeo…», `readyState` 0).
    - Se corrigió `ul()` en `ui/js/app.js` para que un equipo `Windows PC` no
      solicite HEVC: la petición sale con `hevc=false` y el relay entrega
      H.264/AAC (`1280x715`). Los modelos de TV webOS conservan su detección.
    - Segundo bloqueo encontrado: `desktop-video-intercept.js` guardaba como
      pendiente toda URL HTTP en modo VOD y `XuperDesktopMedia.load()` volvía a
      pasar por el puente; la rama final de MP4 nativo nunca escribía el `src`
      real del `<video>`. Ahora, dentro de `__xtInDesktopLoad`, el `src` se
      asigna de forma nativa y el puente no reintercepta la carga.
    - Verificado en la app real (Portal → buscar «Milagros inesperados» →
      Reproducir): petición `/resolve` con `hevc=false`, relay
      `/s/<id>.mp4` HTTP 200, `readyState` 4, `1280x715`, tiempo avanzando
      (1,73 s → 5,74 s → 29,81 s). Regresión: Cuevana (`cv_`) sigue
      reproduciendo por HLS.js (`readyState` 4, `1920x800`, tiempo avanzando).
    - Archivos: `ui/js/app.js`, `ui/js/desktop-video-intercept.js`,
      `ui/index.html` (`app.js?v=3.1.171-gama`,
      `desktop-video-intercept.js?v=2.0.10`).

92. **eFilm retirado del catálogo**
    - A petición del usuario: si las películas y series de eFilm no se pueden
      reproducir en el reproductor de la app, se quitan del catálogo.
    - Se eliminó `service/efilm.js`, su carga y mezcla en `catalogPage`
      (`service/index.js`), la etiqueta/contador «eFilm» y el desvío al
      navegador en `desktop-controls.js`, y su estilo en
      `desktop-patches.css`. El catálogo vuelve a mostrar solo Portal,
      LaMovie, Cuevana y Pluto.

91. **eFilm (efilm.online) como fuente del catálogo**
    - eFilm es una plataforma de biblioteca audiovisual hecha en Next.js,
      con API pública en `https://backend-prod.efilm.online/api/v1`
      (2.265 películas, 63 series, documentales y cortometrajes).
    - Nuevo `service/efilm.js` que lista películas y series desde la API y las
      integra en el catálogo con etiqueta **eFilm** (naranja) y su contador.
    - La reproducción no es pública: requiere sesión de socio y préstamo
      (la API responde 401 y `streaming` vacío sin iniciar sesión). Por eso al
      pulsar un título se abre su ficha oficial en el navegador
      (`/audiovisual-detail/...` o `/series-detail/...`), donde el usuario ya
      tiene su cuenta. La app no maneja ni almacena contraseñas de eFilm.
    - Verificado: 30 títulos de eFilm en Películas y 30 en Series, etiquetas
      visibles en el catálogo y fichas oficiales respondiendo 200.

90. **Botón «Regresar» en la ficha de detalle**
    - Se añadió a la fila de acciones de la ficha (Reproducir, Idioma,
      Favorito) un botón **Regresar** justo al lado de Favorito, con icono de
      flecha y la misma navegación por foco que los demás.
    - Usa la función nativa de retroceso de la app (`Rt()`), la misma que la
      tecla BACK/Escape.
    - Verificado en la pantalla de detalle: orden
      `[Reproducir, Idioma, Favorito, Regresar, Fluido]` y al activarlo vuelve
      a la pantalla anterior (`detail → home`).

89. **«Quizás te guste»: deslizamiento automático con el ratón**
    - Aclarado el comportamiento: el desplazamiento que se veía era el de la
      app al mover el foco con el teclado. Se añadió auto-scroll suave con el
      ratón también a las filas `.detail-grid` (2 px por fotograma, avanza y
      retrocede según la posición del puntero, con reenganche en los extremos).
    - Se mantiene el guardián de hover de la entrada 88: al pasar el ratón no
      se enfocan tarjetas ni se dispara la vista previa; solo se desliza.
    - Verificado con ratón real: fila de 1.760/2.600 px que pasa de
      `scrollLeft 0` a 276 en 1,5 s y a 640 en 3,5 s, mientras el foco sigue
      fijo en el botón de detalle.

88. **«Quizás te guste»: se detuvo el deslizamiento y la vista previa al pasar el ratón**
    - El deslizamiento de esa lista no lo causaba el auto-scroll del catálogo:
      la lista es `.detail-grid.scrollable`, no `.catalog-rail`. Al pasar el
      ratón la app enfocaba cada tarjeta, desplazaba la fila para mantener el
      foco y disparaba la vista previa.
    - `desktop-controls.js` añade un guardián de hover sobre cada
      `.detail-grid`: corta el evento `mouseover` en captura, así que la fila
      ya no se mueve ni se enfoca al pasar el puntero. El clic y la navegación
      por teclado siguen funcionando.
    - Verificado en la pantalla de detalle: guardián activo, 10 tarjetas,
      fila de 1.760/2.600 px y `scrollLeft` sigue en 0 tras hacer hover sobre
      la última tarjeta.
    - Demostración con ratón real (CDP `Input.dispatchMouseEvent`):
      - Con guardián: al pasar por una tarjeta el foco se queda donde estaba
        (pestaña/detalle), sin desplazar la fila.
      - Sin guardián: el foco salta a la tarjeta bajo el puntero.
      - Repuesto el guardián: el foco vuelve a quedarse quieto.
    - El aspecto visual de la pantalla no cambia; el cambio es de
      comportamiento (la fila ya no se desplaza ni dispara la vista previa al
      pasar el ratón).

87. **Auto-scroll limitado al inicio (definitivo tras el reporte de «Quizás te guste»)**
    - Se volvió a aplicar la restricción de la entrada 85 tras el reporte: en
      la ficha de detalle la lista «Quizás te guste» se deslizaba sola y las
      tarjetas pasaban bajo el puntero disparando la vista previa.
    - El deslizamiento automático queda solo dentro de `#screen-home`; en
      detalle no se enlaza ni se mueve.

86. **Revertido el cambio 85: el deslizamiento automático vuelve a todas las filas**
    - A petición del usuario se deshizo la restricción del auto-scroll al
      inicio: vuelve a aplicarse a cualquier fila horizontal del catálogo,
      incluida la ficha de detalle.
    - Se eliminó la comprobación `inHome` de `desktop-row-scroll.js`.

85. **El deslizamiento automático solo en las filas del inicio**
    - El auto-scroll de las filas se aplicaba a cualquier `.catalog-rail`,
      incluida la lista «Quizás te guste» de la ficha de películas/series.
    - Ahora solo se enlaza dentro de `#screen-home`; en las pantallas de
      detalle (y en las filas ocultas) no se activa ni se engancha al ratón.
    - Verificado: una fila del inicio queda enlazada y se desplaza; una fila
      de detalle no se enlaza y su `scrollLeft` no cambia al pasar el puntero.

84. **Opciones de grabación y selector real de relación de aspecto**
    - **Grabar** ahora abre un diálogo con: resolución máxima (Original,
      hasta 1080p/720p/480p/360p), FPS (Original, 60, 30, 25), carpeta de
      destino (con selector nativo de carpetas vía IPC), duración
      (hasta detener, 15/30/60/120 min) y formato fijo **MP4**.
    - El flujo de `/liveTs` se alimenta a un segundo FFmpeg que escribe MP4
      fragmentado (copia si no hay filtros; H.264/AAC si se elige resolución o
      FPS), sin abrir otra conexión al proveedor. Al detenerse o cumplirse la
      duración se finaliza el archivo y se renombra de `.part` a `.mp4`.
    - Verificado: grabación de prueba con 720p/30 FPS sobre una fuente de
      360p → MP4 válido H.264+AAC a 30 fps (no escala hacia arriba), parada
      manual correcta y archivo final de 7 MB.
    - **Formato de imagen:** el botón «▣ Formato» ahora despliega un menú con
      los cuatro modos (Pantalla completa, Normal, Estirar 16:9, 4:3) y aplica
      el elegido al reproductor (`__xuperSetAspect`, el mismo `Jo` de la app),
      marcando el activo. Verificado: elegir Normal dejó `screen=1` y
      `aspect-contain` en el vídeo.

83. **Auditoría por muestras de los catálogos y títulos reportados**
    - «La montaña entre nosotros» (portal) y «Voces inocentes» (portal y
      LaMovie) se localizaron y transmiten correctamente: 48–49 MB entregados
      en las pruebas, en modos Original y H.264.
    - Auditoría de 36 títulos al azar entre Portal, LaMovie, Cuevana y Pluto
      (películas, series, anime y kids): **35/36 funcionales**. El único fallo
      fue «Dragon Ball Super: Beerus (2026)»: el `/player` de LaMovie responde
      HTTP 400 sin ningún servidor de vídeo, es decir, el título está muerto en
      la propia fuente.
    - No hace falta descargar ningún códec: el FFmpeg incluido ya trae todos
      los decodificadores/codificadores y el relay convierte HEVC, MPEG-2, etc.
      a H.264/AAC cuando el equipo no puede decodificarlos (ver entrada 81).
    - Nota: auditar cientos de miles de entradas completas no es viable por
      tiempo y por los límites de los proveedores; la muestra y las pruebas
      dirigidas cubren los fallos sistemáticos.

82. **RunTime integrado en Pluto TV y sin botón propio**
    - Se eliminó la entrada **RUNTIME** del menú lateral (se revirtieron los
      parches de `app.js`: entrada Q, icono, ramas de activación/navegación y
      `xpOpenRuntime`).
    - El canal en vivo de RunTime se anexa ahora a la fuente **Pluto TV** en
      `plutoChannels`: Pluto entrega 463 canales y se añade «Runtime Acción»
      (grupo RunTime), 464 en total. Su reproducción sigue usando la rama
      `runtime:` de `resolveLive` (HLS, 1280×720).
    - Verificado: el menú lateral vuelve a tener 9 entradas sin RUNTIME y
      `/plutoChannels` devuelve 464 canales con Runtime Acción incluido.

81. **«Criminales organizados T1» y los 33 canales de RunTime**
    - **Criminales organizados T1** (portal, 8 episodios) sí resolvía, pero en
      modo «Original» el relay entregaba vídeo **HEVC** (`hvc1`), que este PC
      (GT 730) no puede decodificar: se quedaba cargando sin imagen.
    - Corrección en `resolveStream`: si la fuente es HEVC y la app no informa
      soporte HEVC, el relay recodifica a H.264 aunque el códec elegido sea
      Original. Verificado: la salida ahora es H.264 1280×720 + AAC y se
      reproduce.
    - **RunTime:** se investigaron a fondo los 33 canales lineales de su API
      (parámetros de configuración, objetos referenciados, EPG y playout). Los
      streams por canal exigen el `embeddedVideoPlayer` firmado por el sitio
      (firma generada en su servidor), que no se puede reproducir fuera de él.
      Solo el canal lineal oficial (Runtime Acción) expone playlist pública y
      ya se reproduce en la app a 1280×720.

80. **Botón RunTime en el menú lateral y ajuste del menú a cualquier pantalla**
    - Se añadió **RUNTIME** en el menú lateral, debajo de PLEX TV, con su
      propio icono. Al pulsarlo carga a la derecha el canal en vivo de
      RunTime y lo reproduce por el proxy local (HLS, 1280×720 verificado).
    - Nuevo `service/runtime.js`: consulta la API pública OTTera de
      runtime.tv, obtiene el canal lineal oficial y su playlist HLS.
      La plataforma expone 33 canales lineales, pero el stream de cada uno se
      pide con una firma que genera el reproductor del sitio; solo el canal
      lineal abierto (Runtime Acción) se puede reproducir fuera de él.
    - Se añadió `runtimeChannels` al servicio y la rama `runtime:` en
      `resolveLive`.
    - Menú lateral: se compactó el espaciado (margen de ítems 2 px) y se dejó
      `overflow-y:auto` con barra oculta como red de seguridad. Verificado: las
      10 entradas caben y la última (NOVELAS) termina en 887 px, dentro de los
      905 px visibles, sin cortarse en ninguna resolución.

79. **Desplazamiento automático a 2 px por fotograma**
    - Se ajustó de nuevo la velocidad del deslizamiento del catálogo a
      2 px/fotograma (~120 px/s).

78. **Desplazamiento automático del catálogo más lento**
    - La velocidad del deslizamiento al pasar el ratón se redujo a la mitad
      (de 6 a 3 px por fotograma, ~180 px/s).

77. **Sin botones: desplazamiento automático de las filas al pasar el ratón**
    - Se quitaron las flechas de las entradas 74–76.
    - Al pasar el ratón por una fila horizontal del catálogo, ésta se desliza
      sola: por defecto avanza (el contenido se mueve hacia la izquierda y
      continúa por el otro extremo al llegar al final). Si el puntero está en
      el cuarto izquierdo de la fila, retrocede. Al salir el ratón se detiene.
    - Solo ratón: no modifica el foco ni la navegación por teclado/control.
    - Verificado: 0 botones en el DOM, avance de 0 a 530 px en 1 s, retroceso
      con reenganche al llegar a 0 y parada al retirar el puntero.

76. **Flechas del catálogo: un solo par contextual, fijo y fuera de las carátulas**
    - Rediseño tras la entrada 75: en vez de un par por fila, hay **un único
      par contextual** que aparece solo en la fila activa (la que tiene el
      foco de la app o el ratón encima) y desaparece del resto.
    - Se coloca justo fuera de los extremos de la fila (no sobre las
      carátulas), con tamaño fijo de 36 px, sin `scale` ni animaciones de
      posición. Las coordenadas se corrigen por el escalado de la interfaz
      (`getBoundingClientRect` dividido por la escala real).
    - Si la fila no desborda o no está en pantalla, no se muestran. El botón
      izquierdo solo aparece tras desplazarse y el derecho desaparece al
      llegar al final.
    - Verificado: fila en 391–1637 px, flecha derecha en 1637–1668 (fuera),
      solo 1 botón visible al inicio, el clic desplaza 1.059 px y la posición
      permanece estable sin interacción.

75. **Flechas del catálogo rediseñadas: capa propia, sin saltos y solo en filas visibles**
    - Corrección de la entrada 74: como todas las filas comparten el mismo
      contenedor, los pares de botones se pisaban entre sí y quedaban apilados
      sobre las carátulas.
    - Ahora se dibujan en una capa independiente (`rail-scroll-overlay`) sobre
      la pantalla de inicio, un par por fila:
      - Solo se muestran si la fila está visible en el viewport y desborda.
      - Se ocultan en los extremos (izquierda al inicio, derecha al final).
      - Sin transformaciones ni `scale`; la posición solo se recalcula al
        hacer scroll, redimensionar o cambiar el DOM, y solo si cambió.
      - Aparecen al pasar el ratón por su fila y no son enfocables (no alteran
        el foco de la app).
    - Verificado: el botón derecho está realmente bajo el puntero
      (`elementFromPoint` devuelve el botón), desplaza la fila 1.059 px, el
      izquierdo aparece después y vuelve a 0, y la posición permanece estable
      sin interacción.

74. **Botones de desplazamiento izquierda/derecha en las filas del catálogo**
    - Nuevo `desktop-row-scroll.js`: añade un par de flechas circulares a
      cada fila horizontal (`.catalog-rail`) del inicio, en todas las
      secciones: destacados, películas, series, kids, anime y novelas.
    - Cada fila tiene su propio par de botones (no se comparten entre filas),
      se ocultan en los extremos (izquierda al inicio, derecha al final) y solo
      aparecen si la fila realmente desborda. No son enfocables: no interfieren
      con el motor de foco de la app.
    - Se recolocan al redimensionar y al cambiar el contenido, con un re-escaneo
      periódico para las filas que se crean al cambiar de sección.
    - Verificado: en Novelas hay 79 filas con 158 botones; pulsar la flecha
      derecha desplaza la fila 1.059 px y la izquierda la devuelve a 0, con las
      visibilidades correctas.

73. **«La hija del Mariachi» fuera del historial y catálogo Cuevana visible/verificado**
    - El título seguía apareciendo porque estaba en el **historial de
      reproducción** guardado en `xuper_local_profile_v1`, no en el catálogo
      (que ya lo filtraba).
    - Nuevo `desktop-content-filter.js` (se ejecuta antes de `app.js`): depura
      del historial los títulos excluidos y vuelve a hacerlo al recuperar el
      foco o visibilidad. Verificado: el perfil ya no contiene «Mariachi».
    - Catálogo Cuevana: en **Catálogo Completo** las tarjetas muestran ahora una
      etiqueta de fuente («Cuevana» cian, «Pluto» rosa) y el contador indica
      cuántos títulos aporta cada una. En la pestaña Películas: 118 tarjetas,
      30 de Cuevana, 58 de Pluto.
    - Verificado en la interfaz: al pulsar una película de Cuevana
      (`cv_movies_77374`) reproduce correctamente (HLS, 4 niveles, 1920×…,
      sin errores) y no aparece «La hija del Mariachi» en el catálogo.

72. **Cuevana 3 como segunda fuente del catálogo (películas, series y anime)**
    - `cuevanas3.pro` usa el mismo tipo de tema WordPress/React que LaMovie:
      API en `/wp-api/v1` (listados, ficha, episodios, búsqueda y `/player`).
      Su `/player` devuelve un `player.php` que envuelve el embed real
      (vimeos.net, videoapp.zip, voe…) en un iframe.
    - Nuevo `service/cuevana.js` con `browse`, `episodes` y `resolve`.
    - Se extrajo el resolvedor de embeds de `moviezone.js` a
      `resolveEmbedUrl()` (exportado) para reutilizarlo con Cuevana sin
      duplicar el manejo de vimeos/videoapp/voe. Verificado que LaMovie sigue
      resolviendo igual.
    - Integración: `catalogPage` mezcla Cuevana en Películas, Series y Anime;
      `catalogEpisodes` responde las series `cv_` y `resolve` entrega el HLS de
      Cuevana a través del proxy local. La lista de exclusión también se aplica.
    - Verificado: 30 títulos de Cuevana por pestaña, 27 episodios de una serie
      y una película resuelta con manifiesto maestro e hijo HLS 200.
    - La cuenta de Cuevana no hace falta para el catálogo público; solo para
      funciones privadas del sitio.

71. **Catálogo de películas de LaMovie: actualización forzada**
    - `https://lamovie.org/peliculas` usa la misma API pública que consume la
      app. Totales actuales de LaMovie: **7.618 películas**, 1.197 series,
      987 animes y 52 novelas.
    - `moviezone.js` ahora expone `clearCache()` y el botón
      «Actualizar catálogo» (método `refreshCatalog`) también limpia la caché
      de LaMovie, además de refrescar el portal y los canales en vivo.
    - Verificado tras forzarlo: el catálogo de películas devuelve
      **7.676 títulos** (7.618 de LaMovie + 58 de Pluto) y la primera página
      incluye el estreno más reciente de LaMovie («El único y gran Iván»).

70. **Novelas de LaMovie: se cargan todas (52) en una sola página**
    - La página `https://lamovie.org/novelas/` se renderiza con JavaScript,
      pero su origen es la misma API pública que ya usa la app
      (`/listing/movies?postType=novels`): 52 novelas en total.
    - La API limita `postsPerPage` a 30, así que la pestaña Novelas solo
      mostraba la primera mitad hasta paginar.
    - `moviezone.js` ahora pide todas las páginas de novelas (máximo 6) y las
      entrega juntas en una única página del catálogo.
    - Verificado: la app muestra las 51 novelas restantes (52 menos «La hija
      del Mariachi», excluida en la entrada 69).

69. **LaMovie como fuente del catálogo y exclusión de «La hija del Mariachi»**
    - Se verificó `lamovie.org`: WordPress con API pública
      (`/wp-api/v1`): 7.618 películas, 1.197 series, 987 animes y 52 novelas,
      con endpoints de listado, ficha, episodios, búsqueda y reproducción.
    - Nuestra app **ya la usa**: `service/moviezone.js` tiene
      `BASE_API = https://lamovie.org/wp-api/v1`, y el catálogo de la interfaz
      se carga en vivo desde ahí (no hizo falta integrar nada nuevo ni usar la
      cuenta del usuario).
    - Se añadió `service/content-blocklist.js` para excluir títulos del
      catálogo. Por defecto oculta todas las variantes de
      **«La hija del Mariachi»**; se pueden añadir más patrones en
      `%APPDATA%\Super TV\content-blocklist.json`.
    - El filtro se aplica a las respuestas del portal (`home`, `search`), al
      catálogo de LaMovie (`catalogPage`) y a la lectura/búsqueda del catálogo
      canónico.
    - Verificado: la búsqueda del portal pasó de 2 coincidencias a 0, la
      pestaña Novelas ya no muestra `mz_novels_87150` y el resto del catálogo
      sigue intacto.

68. **«La hija del Mariachi» no cargaba: margen de arranque del relay ampliado**
    - La serie existe en tres fuentes: dos del portal
      (`939ED04B…` con 100 episodios y `40DD8C22…` con 149) y una de
      MovieZone en Novelas (`mz_novels_87150`, 100 episodios). Las del portal
      reproducían bien; la de MovieZone fallaba con 502.
    - Causa: su fuente Vimeo (`s12.vimeos.net`) tarda ~5 s en entregar el
      primer byte de cada segmento. El relay cortaba el arranque a los 25 s y
      descartaba la sesión aunque los segmentos se estaban descargando.
    - Se amplió el presupuesto de arranque del relay a 75 s (45 s para los dos
      primeros planes), sin afectar a la TV en vivo, que usa `/liveTs` y no el
      relay.
    - Verificado: el episodio de MovieZone ahora transmite (primer byte a los
      31,5 s y 41,9 MB entregados). La espera depende de la velocidad del
      proveedor de esa fuente.

67. **Actualización completa de canales en vivo (1.036 canales)**
    - El botón «Actualizar catálogo» (y el refresco diario) ahora también
      reconstruye la lista de canales en vivo, no solo las portadas de
      películas/series.
    - `liveChannels` acepta `force` para saltarse la caché de 6 h.
    - La reconstrucción pide páginas de 40 canales hasta que una llega vacía,
      deduplicando por canal, y guarda la lista final una sola vez en
      `live-cache-<columna>.json` (antes podía quedar solo la última página).
    - Diagnóstico expuesto en `catalogWarmStatus`.
    - Verificado: 27 páginas, 1.036 canales únicos (los mismos que tenía la
      app), sin errores, y el archivo de caché queda con los 1.036.

66. **Inspección de HidraTV en el disco virtual de Android y botón de actualización**
    - Con el modo desarrollador de WSA ya activo se conectó por ADB
      (`127.0.0.1:58526`, Android 13) y se identificó HidraTV como
      **Xuper Hydra 4.34.4** (`com.xuper.netxxus`, versionCode 43404,
      targetSdk 33).
    - El APK (36 MB) es una app **nativa** Java/Kotlin (no WebView), con
      ijkplayer para vídeo, las librerías Ranger/TNet para la red del portal y
      DBFlow para la base de datos local.
    - Del APK se extrajeron las rutas reales del portal
      (`{agreement}://{ip}/api/portalCore/...`): `getHome`,
      `v3/getColumnContents`, `v3/getProgram`, `v4/getItemData`,
      `v2/getFree`, `v6/getLiveData`, `v10/startPlayVOD`,
      `v4/startPlayLive`, `v15/getSlbInfo`, `v8/login`/`v8/active`,
      `config/get`, etc. También hay tablas locales con
      `last_update_timestamp` y `update_time`.
    - Conclusión: HidraTV no trae un catálogo diario empaquetado; al arrancar
      consulta el portal Magis (mismas raíces que nuestra app) y guarda la
      respuesta en su base local. La actualización es del servidor, no del APK.
      No se pudo leer su directorio privado `/data/user/0/...` porque WSA no
      permite root/`run-as` en esta build.
    - Nuestra app ya usa ese mismo portal y el mismo pool de semillas (ver
      entrada 65). Se añadió además el botón **«Actualizar catálogo»** en
      Mi cuenta, que llama al método `refreshCatalog` del servicio para
      refrescar al instante destacados, películas, series, anime y kids.

65. **Catálogo diario: revisión de HidraTV y refresco automático en XuperTV**
    - HidraTV en este PC es **Xuper Hydra 4.34.4** (`com.xuper.netxxus`),
      una app Android dentro del Subsistema de Android de Windows.
    - Su catálogo no viene de un archivo local: la app usa el portal Magis
      (`masnew`) con las raíces `featured`, `movies`, `series`, `anime`,
      `kids` y `free`. Las sesiones se mantienen con el **pool de semillas**
      publicado en la rama `seeds` de
      `cristianco7/XUPER-HYDRA-PORT-WEBOS`; un workflow de GitHub las acuña
      cada hora desde el portal y la app las descarga y renueva sola.
    - Nuestra app ya usa exactamente ese mismo `SEED_URL` en
      `service/magis.js` (pool actual sano: 121/200, sesión lista, 0 muertas)
      y las mismas raíces. Verificado ahora: destacados 90, películas 270,
      series 306, anime 103, kids 106 y gratis 30.
    - Se añadió un refresco diario en el servicio: calienta las cinco raíces
      30 s después de arrancar y cada 24 h, para que el catálogo esté fresco
      aunque la app quede abierta varios días. También se añadió el método
      `refreshCatalog` para forzarlo desde la interfaz o la API local.
    - Verificado: tras `refreshCatalog`, la raíz de películas se sirve de la
      caché recién actualizada (`cached: true`, 270 ítems).

64. **Catálogo Pluto: acceso reforzado para que no se quede cargando**
    - Reporte: al pulsar una película, novela o serie de Pluto TV se quedaba
      en «Cargando…» sin abrir nunca.
    - No se pudo reproducir en las pruebas: en la interfaz abrieron
      correctamente una película (Daredevil), una serie (Alarm for Cobra, 14
      episodios) y una novela (Juana La Virgen, 50 episodios), todas con HLS
      y reproducción real.
    - Causas probables cubiertas:
      - Token del proxy caducado: HLS.js reintentaba el manifiesto durante
        minutos. Ahora un error HTTP del manifiesto (403/404/410) falla de
        inmediato con el código y mensaje visibles.
      - Resolución almacenada en caché obsoleta: el reintento usa una clave
        de caché nueva (`retry`) para volver a resolver.
      - Título que arranca pero no da imagen: vigilante de 20 s en el
        reproductor del catálogo; si no hay `readyState 2`, reintenta una vez
        y luego muestra un error claro.
    - Verificado: una URL de proxy caducada ahora muestra
      «Error HLS: manifestLoadError (410)» en 6 ms en vez de quedarse
      cargando, y la reproducción normal de Pluto sigue funcionando.

63. **Pluto TV LatAm en la pestaña Novelas (dramas, realities, cocina/estilo)**
    - `pluto-vod.js` clasifica cada serie Pluto por género/descripción:
      Corea, Turca, Asiática, Cocina, Reality, Telenovela, Estilo o Drama
      (las categorías Familia/Animación/Infantil/Deportes se excluyen).
    - `catalogPage` con `postType=novels` mezcla esas series Pluto delante de
      las novelas de MovieZone, mostrando la etiqueta de categoría en el
      espacio del año de la tarjeta. Resultado actual: 35 títulos Pluto
      (Drama, Telenovela, Reality, Estilo, Asiática).
    - Los canales Pluto en vivo (463 de LatAm) ya incluyen los canales
      temáticos de novelas, realities y cocina.
    - Nota: el catálogo VOD incrustado de Pluto LatAm no expone hoy títulos
      etiquetados como Corea, Turca o Cocina; si aparecen, la clasificación
      los etiquetará automáticamente. Las páginas de categoría de Pluto
      cargan sus carruseles por JavaScript, así que no se pueden raspar de
      forma estática sin ejecutar su cliente/API.

62. **Pluto TV Latinoamérica: canales en vivo y catálogo VOD de películas/series**
    - **Canales en vivo:** `service/pluto.js` ya no usa la guía de España;
      une las guías de México, Argentina y Chile de i.mjh.nz (463 canales
      únicos), obtiene el `sessionJwt` de `https://pluto.tv/latam/watch/live-tv/`
      con cabeceras de navegador real y reproduce por el playout oficial.
      Verificado: 10/10 canales de muestra responden HLS 200.
    - **Películas y series:** nuevo `service/pluto-vod.js` que lee las
      carruseles incrustados en `/latam/movies/` y `/latam/shows/`
      (62 películas y 76 series), la ficha de cada serie
      (`/latam/shows/<slug>/`) para temporadas/episodios, y resuelve la
      reproducción con
      `.../api/tn/video/playout/v2/stitch/hls/episode/<id>/master.m3u8`
      más `Authorization: Bearer <sessionJwt>`.
    - **Integración:** `catalogPage` mezcla los títulos de Pluto en la primera
      página de Películas/Series del catálogo, `catalogEpisodes` responde las
      series Pluto y `resolve` entrega el HLS proxificado de Pluto (el proxy
      reescribe segmentos y claves AES-128, así que no hay DRM propietario).
    - Verificado en el servicio: catálogo con 62 películas + 76 series,
      episodios de una serie (14), y `resolve` de una película devuelve un
      manifiesto 200 con las URLs hijas reescritas al proxy local.
    - Notas: de cada serie se muestra la temporada incrustada en su ficha (la
      más reciente); la búsqueda del catálogo no incluye títulos Pluto; la
      lista de canales se puede recortar con `pluto-curated-latam.json`.

61. **Cuelgue al usar el Reproductor 2 para audio o subtítulos (mpegts sobre SourceBuffer eliminado)**
    - Síntoma: al cambiar de audio o activar subtítulos con el Reproductor 2
      la app se quedaba sin responder.
    - Causa: al desmontar o reiniciar el MSE, Chromium elimina el
      SourceBuffer pero mpegts sigue leyendo `SourceBuffer.buffered`; cada
      lectura lanzaba `InvalidStateError` en bucle. Reproducido con cambios
      rápidos de audio en vivo: decenas de miles de excepciones y ~1 GB de
      memoria en el renderer.
    - Correcciones en `desktop-media.js` y `desktop-video-intercept.js`:
      - Guarda en `SourceBuffer.prototype.buffered`: si el buffer ya no
        pertenece a un MediaSource devuelve un rango vacío en lugar de lanzar.
      - `stop()` reinicia por completo el elemento multimedia
        (`removeAttribute("src")` + `load()`) dentro del guard de reentrada.
      - El manejo de errores de mpegts usa un número de secuencia de carga:
        la instancia rota se destruye de inmediato y un reintento viejo ya no
        puede recargar por encima de una reproducción nueva.
      - El puente pasa el MIME correcto (`video/mp2t`, `video/mp4` o HLS) para
        que el fMP4 del relay no se entregue a mpegts.
    - Verificado con 5 cambios de audio seguidos en una fuente en vivo
      multi-audio: interfaz respondiendo, `readyState 4`, sin errores de vídeo,
      y las excepciones bajaron de más de 16.000 por prueba a 32.

60. **Catálogo Xtream: multi-idioma, subtítulos embebidos y compatibilidad de códecs en películas**
    - Las películas de los addons Xtream se reproducían con `<video>` nativo
      sobre la URL del proveedor: Chromium mostraba solo la primera pista de
      audio (normalmente inglés) y no reproducía MKV/AVI ni códecs ajenos.
    - Nuevo método `resolveMovie` en el servicio: registra una sesión del
      relay FFmpeg para cualquier URL VOD. `desktop-media.js` la usa
      automáticamente en el Reproductor 2 (H.264) y carga la salida fMP4 del
      relay, con vuelta a la reproducción directa si el servicio no responde.
    - Con eso las películas Xtream ganan:
      - **Multi-idioma**: el botón «🎧 Idioma» lista las pistas reales del
        archivo y cambia entre ellas reiniciando el relay en la posición
        actual (`?start=<s>&a=<n>`), conservando el estado de tiempo de la app
        (`__xuperSetRelayState`).
      - **Compatibilidad**: el relay convierte a H.264/AAC (perfil compatible)
        los MKV, AVI, HEVC, MPEG-2 y vídeos que Chromium no decodifica. No hay
        que descargar ningún códec: FFmpeg ya incluye decodificadores y
        codificadores, y ahora se usan.
      - **Subtítulos embebidos**: el relay publica las pistas de subtítulos
        (idioma y códec) y las extrae a WebVTT bajo demanda (caché en
        `%APPDATA%\Super TV\subtitles`). El botón «💬 Subs» permite elegir
        español, inglés u otro idioma del propio archivo.
    - Verificado con un MKV de prueba (2 audios español/inglés + 2 subtítulos):
      reproducción H.264 estable, cambio de audio a inglés reiniciando el
      relay desde el segundo 15, y subtítulos en español cargados con sus 2
      cues.
    - Límites: los subtítulos de imagen (PGS/DVD) no se convierten a texto; y
      si el archivo no trae subtítulos en español no se pueden descargar de
      internet sin un proveedor con clave (OpenSubtitles exige API key).

59. **Anime: excluidos «Dark Machine: The Animation» y «Demons' Crest»**
    - Se filtraron de la sección Anime los episodios de **Dark Machine: The
      Animation** (E7–E9) y **Demons' Crest** (E5–E7) en
      `ui/data/anime-sources.js`.
    - La exclusión también se añadió a `tools/import-anime-sources.js` para
      que no vuelvan a aparecer al regenerar la lista.
    - Verificado: 0 coincidencias restantes y 61 elementos de anime/novela
      conservados.

58. **Menú del reproductor: se quitó «Relación de aspecto»**
    - Se eliminó la fila **RELACIÓN DE ASPECTO** (`psv-sec-aspect` /
      `psv-aspect-row`) del menú de opciones del reproductor en `index.html`,
      porque ya existe el botón **«▣ Formato»** en la barra del reproductor.
    - Verificado en la interfaz: el menú sigue abriendo y cerrando
      correctamente y la fila ya no aparece.

57. **Menú único del reproductor: «⚙ Opciones» en la barra superior y sin clic derecho**
    - Se añadió el botón **«⚙ Opciones»** a la barra superior del reproductor
      (visible tanto en TV en vivo como en VOD/películas). Abre exactamente el
      mismo menú que antes aparecía con el clic derecho o la tecla Menú
      (`player-playsetting-view`: capítulos, audio, subtítulos, calidad,
      formato, reproductor y feedback).
    - `desktop-video-tune.js` ya no abre ese menú con el clic derecho; solo
      cancela el menú contextual del navegador.
    - Verificado en la interfaz: el botón abre la vista, la tecla Menú la
      cierra y el evento `contextmenu` queda cancelado sin abrir nada.

56. **Ampliación del reproductor: fuentes DASH/RTSP/SMB/FTP, grabación, ecualizador y multi-audio en vivo**
    - **Multi-audio en TV en vivo:** `/liveTs` acepta `audio=N` y mapea
      `0:a:N`; cada stream lleva un `sid` y el servicio expone `liveTracks`,
      que devuelve las pistas de audio del FFmpeg en curso (idioma, códec,
      canales) sin abrir otra conexión al proveedor. El botón «Audio» del
      reproductor en vivo cicla las pistas (probado alternando español →
      inglés → español con una fuente de dos audios). Si el canal se abre con
      HLS directo, se siguen usando las pistas de HLS.js.
    - **Grabación de canales:** el servicio escribe a la vez en disco lo que
      entrega `/liveTs` (`recordStart`/`recordStop`/`recordStatus`), en
      `%APPDATA%\Super TV\recordings\`. Botón «⏺ Grabar» con contador y parada
      automática al terminar el stream; no consume otro cupo del proveedor.
      Requiere el Reproductor 2 (H.264) porque graba la salida transcodificada
      (probado: 2,5 MB en 3 s y archivo TS válido con vídeo+AAC).
    - **Ecualizador en vivo:** panel con 5 bandas (60 Hz–14 kHz) y presets
      (Plano, Voces, Graves, Agudos, Cine) sobre Web Audio API
      (`createMediaElementSource` + `BiquadFilter`), accesible desde los
      botones «🎚 EQ» del reproductor de VOD y de TV en vivo.
    - **Fuentes ampliadas:** `desktop-media`/intercept enrutan por `/liveTs`
      las URLs DASH (`.mpd`), RTSP/RTMP, FTP/SFTP, `smb://` (convertido a ruta
      UNC en Windows) y `file://`/rutas locales; `resolveLive` ya no intenta
      proxificar URLs que no sean HTTP(S). Probado DASH público (32 MB, pista
      AAC detectada) y `file://` (pista española/inglesa y selección `audio=1`).
      Las listas M3U cuyo origen sea FTP/SMB todavía no se descargan; eso
      aplica a los canales dentro de listas ya existentes.
    - Corregido además: `-extension_picky` solo se pasa a fuentes HLS, y el
      parser de pistas solo lee los streams de entrada (no los de salida de
      FFmpeg), que confundía los idiomas.

55. **Lista M3U «Android Latinos TV» añadida**
    - La URL indicada `https://android-latinos.com/tv/tv.php` devuelve hoy solo
      un anuncio M3U con una imagen (`Screenshot_9.jpg`), sin canales.
    - Se añadió la lista real publicada por el mismo sitio:
      `https://android-latinos.com/tv/tv2342.php` como addon M3U
      **«Android Latinos TV»** (`id: android_latinos_tv`) en
      `xuper_m3u_addons` (65 addons: 21 Xtream, 2 Stalker y 42 M3U).
    - `fetchM3u` del servicio la parsea correctamente: **761 canales**
      (servidor `181.225.96.99:8000`) y el primer canal responde HLS 200.
      Su disponibilidad depende de ese servidor público, ajeno a la app.

54. **Cambio de idioma / pista de audio durante la reproducción (películas multi-idioma)**
    - Se agregó un botón **«🎧 Idioma»** en la barra del reproductor de VOD con
      un menú de pistas detectadas en el propio stream (idioma, códec y
      canales), marcando la pista activa.
    - `service/ffmpeg-relay.js` ahora lee la lista de streams de audio del
      stderr de FFmpeg (a nivel `info`, sin estadísticas de progreso) y la
      guarda por sesión; se expone en `http://127.0.0.1:8795/tracks/<id>`.
      Ya existía el cambio real de pista: la URL del relay acepta `?a=N` y
      FFmpeg mapea `0:a:N`. También se corrigió que el parser guardaba las
      pistas en el objeto temporal en vez de la sesión del relay.
    - Al elegir un idioma se usa el mecanismo interno de la app
      (`window.__xuperSetAudio`, expuesto desde `app.js`), que reinicia el
      relay en la posición actual y conserva el estado de tiempo/reanudación
      en lugar de recargar el vídeo a ciegas.
    - Verificado con una película real del portal (Scooby-Doo): el resolve
      informa `audio: spa,eng`; `/tracks/<id>` devolvió las dos pistas
      (`spa`/`eng`, AAC estéreo) y el menú del reproductor mostró
      «Español · stereo» e «Inglés · stereo». El cambio con `a=1` inicia un
      nuevo FFmpeg mapeando la segunda pista.
    - En canales en vivo multi-audio se mantiene el botón «Audio» existente:
      cambia pistas cuando la fuente expone varias (HLS); si el canal se
      transcodifica a un único audio, el proveedor solo entrega una pista.

53. **TV en vivo: «No se pudo abrir el stream (código 4)» en canales Xtream (pirostv)**
    - Síntoma reportado: muchos canales de pirostv.lat fallan con código 4,
      sobre todo al entrar en pantalla completa.
    - Diagnóstico: la cuenta es un código x200 compartido con
      `max_connections: 3`. El panel respondía `active_cons: 3` incluso sin
      conexiones locales de XuperTV, y las pruebas directas de los `.m3u8`
      devolvían `403 {"message":"Max Connections Reached"}`. El handler
      `/liveTs` enviaba las cabeceras `200` de inmediato y descartaba el
      stderr de FFmpeg: si el proveedor rechazaba la conexión, FFmpeg no
      producía bytes y el reproductor solo veía un stream vacío → error de
      media → «código 4».
    - Nuevo módulo `service/live-ts.js` (usado por `/liveTs`):
      - Las cabeceras se envían solo con el primer bloque de FFmpeg; si no
        hay salida responde **502 JSON** con un mensaje claro (403 = límite
        de conexiones, 404 = canal inexistente).
      - Parámetro opcional `alt`: si la fuente principal no produce nada,
        reintenta una vez con la URL alternativa.
      - Watchdog de 25 s sin salida y muerte de FFmpeg al cerrar el cliente
        (sin procesos huérfanos).
    - `desktop-media.js`:
      - En canales Xtream con Reproductor 2/H.264 intenta primero el endpoint
        `.ts` (una sola conexión) y usa el `.m3u8` proxificado como
        alternativa; en proveedores sin `.ts` cae al HLS de siempre.
      - Ya no se entrega una URL `blob:` a mpegts: se reutiliza la última
        fuente real del vídeo (evita motores MSE peleando por el mismo
        elemento).
      - Ante error de red/medio en el modo transcodificado muestra el motivo
        y reintenta automáticamente 2 veces; tras el último intento detiene
        el reproductor roto.
      - `stop()` ignora llamadas reentrantes mientras destruye un motor.
      - La vista previa de la pantalla de inicio ya no transcodifica: usa HLS
        directo, así que no arranca un FFmpeg por cada canal enfocado.
    - Verificado: prueba aislada de `/liveTs` (fuente inválida → 502 JSON;
      `alt` válida → reproduce; fuente buena → TS continuo); en el servicio en
      vivo, pirostv reprodujo por la alternativa (16,6 MB en 8 s) cuando había
      un cupo libre, y al abortar el cliente no quedaron procesos FFmpeg ni
      conexiones locales. Si los 3 cupos están ocupados por otros usuarios del
      código compartido, la app ahora reintenta y lo explica en vez de
      quedarse en código 4.

52. **Cuentas Xtream x200 y curaduría de idiomas del catálogo Xtream**
    - Se depuró `New_x200_Fresh_Xtream_Codes.txt` (150 cuentas únicas tras
      normalizar letras decorativas): 92 activas, 4 caducadas y 54 sin
      respuesta. Se eligieron 10 cuentas activas con categorías en
      español/latino y se añadieron a Addons: **21 cuentas Xtream** en total
      (más las 2 de Stalker, sin cambios): myultratv.com, visiona2.digital,
      mcwqgstx.otlza.com, line.hello-ott.com, 195.128.27.253:2095,
      4kip55.xyz (×2), radioactivetv1.com, activefrance.net y pirostv.lat.
    - Nuevo módulo `service/xtream-curation.js` y filtrado en
      `service/xtream.js` (`getLive`, `getVodCatalog`, `getSeriesCatalog`):
      oculta categorías y contenidos en turco, árabe, India
      (hindi/tamil/telugu/etc.), francés, chino y japonés, salvo que la
      categoría o el título indiquen subtítulos en español; las categorías
      en español o latino se conservan siempre. Dentro de categorías
      permitidas se descartan títulos con escritura árabe, índica, china o
      japonesa. Solo se filtra la salida del servicio: no se borra nada del
      panel ni se tocan listas M3U ni Stalker.
    - Barrido de las 21 cuentas: 4.526 nombres de categoría únicos; se
      ocultaron 1.502 pares categoría/tipo (francés 370, árabe 839, turco
      114, India 163, chino 8, japonés 8) y ninguna categoría posiblemente
      en español. Se corrigió la tokenización Unicode para no confundir
      letras decorativas (p. ej. `ᴹᵒᵛᶦᵉˢ`) con el código `ES`.
    - Verificado en el servicio y en la interfaz: 21 cuentas en el overlay
      Xtream; myultratv muestra 57 categorías filtradas (+ «Todas») y 9.415
      películas; `xtreamChannels` devuelve canales en vivo solo de
      categorías permitidas, sin títulos bloqueados.
    - `service/catalog-store.js` aplica el mismo filtro al buscar o leer las
      instantáneas Xtream ya indexadas (la búsqueda pasó de 899.352 a
      635.465 entradas y no devuelve elementos bloqueados). La
      reconstrucción completa con las 61 fuentes queda pendiente de un
      rediseño del snapshot, porque el JSON supera el tamaño de cadena que
      admite el proceso actual.

51. **Listas de MametchiKitty**
    - El repositorio tiene 8 listas M3U; las 2 grandes (Dibujos animados y
      Studio Ghibli Latino) ya estaban instaladas.
    - Las 6 restantes (Animal Crossing, Winnie the Pooh, Un jefe en pañales,
      Sylvanian Families, Super Mario Bros y test) apuntan a archive.org con
      nodos `ia*.us.archive.org` que no responden; el parser de la app los
      reescribe a `archive.org/download`.
    - Se unificaron en `service/m3u-curadas/mametchi-extras.m3u`
      (7 títulos únicos) y se añadió el preset «MametchiKitty · Extras».
    - Verificado con `fetchM3u`: 7 canales.
    - Herramienta: `tools/merge-mametchi.js`.

50. **Listas de TecnoTV filtradas**
    - Se leyeron las 9 listas de `tecnotv.club/zthb` (5.226 entradas).
    - Se eliminaron **37 radios/emisoras**, **10 duplicados por URL** y
      **3.461 duplicados por nombre** normalizado (sin HD/SD/4K ni año).
    - Resultado: **1.718 canales** en
      `service/m3u-curadas/tecnotv-curada.m3u`, servidos en
      `/m3u/tecnotv-curada.m3u` y añadidos como preset
      «TecnoTV · filtrada (sin radios)».
    - Verificado con `fetchM3u`: 1.718 canales.
    - Herramienta reutilizable: `tools/merge-tecnotv.js`.

49. **Metadatos de ViX (enriquecimiento)**
    - `service/vix-meta.js` extrae los `VideoContent` públicos de vix.com
      (`__NEXT_DATA__`): título, sinopsis, año, géneros y póster del CDN de ViX,
      con caché de 24 h en `vix-meta.json`.
    - `ui/js/desktop-vix-enrich.js` cruza por título normalizado (y base sin año
      o temporada) y **solo rellena campos vacíos**: póster, backdrop, sinopsis
      y géneros.
    - No se integra la reproducción: ViX resuelve sus streams con token/DRM y no
      publica enlaces directos.
    - Verificado: 21 títulos ViX disponibles; el cruce no cambió fichas porque
      las coincidencias ya tenían metadatos. Para ampliar, hay que descubrir
      más páginas públicas de ViX.

48. **Aportes del repositorio XuperLegal**
    - Se revisó `C:\laragon\www\XuperLegal` (Android TV legal, Kotlin):
      providers de Archive.org, FreeTV, Pluto, Plex, HLS oficiales, TMDB,
      YouTube, Dailymotion y Odysee, más un `ResolverService` que consulta
      providers en paralelo y deduplica por URL.
    - **Integrado ahora**: lista «Canales oficiales · HLS» con 5 señales
      públicas verificadas (NASA TV, DW English, NHK World, TRT World y
      Red Bull TV), servida en `/m3u/canales-oficiales.m3u` y añadida como
      preset. France 24 se descartó porque su variante no envía CORS.
    - **Candidatos siguientes**: catálogo de dominio público de Archive.org
      (API de búsqueda + MP4 directo), metadatos de TMDB y el patrón de
      resolución en paralelo con deduplicado.
    - Archivos: `service/m3u-curadas/canales-oficiales.m3u`, `ui/js/app.js`
      (preset) y `ui/index.html`.

47. **Correcciones del catálogo de películas**
    - Los episodios de TioAnime pasan a `kind/type: "anime"` (generador y
      corrección en tiempo de ejecución): dejan de aparecer en PELÍCULA y siguen
      en ANIME.
    - La fila «Se acerca Halloween» se renombra a **Horror** de forma permanente
      (Halloween ya pasó).
    - El CDN de carátulas cambió de host: `dio3ka.lpsyujwj.xyz` ya no existe
      (sin DNS ni por DoH) y el actual es `rsoinrbinevu.sk2udp5ku.com`. Se
      reescribe el host conservando la ruta y, si una carátula falla igualmente
      (403/404), se muestra un marcador SVG local con la inicial y el título.
    - Nuevo `applyCatalog` en `window.__xuper` y módulo
      `ui/js/desktop-catalog-fix.js`, que se reaplica tras cada refresco del
      portal.
    - Verificado: 42 títulos TioAnime fuera de PELÍCULA y dentro de ANIME; 29
      ítems en la fila Horror con carátula local; la página de PELÍCULA carga
      con sus filas.

46. **Tema estacional remoto y filas destacadas**
    - `service/theme-store.js` lee temas de `service/themes` y
      `%APPDATA%\Super TV\themes`, elige el activo por fecha (u override) y
      expone `themeApi` (`appConfig`, `catalogHome`).
    - `ui/data/theme-catalog.js` aplica las filas estacionales reubicando
      títulos existentes al frente, sin borrar nada.
    - `ui/js/desktop-theme.js` + `theme-particles.js` aplican colores
      (variables CSS), logo, splash, fondo y partículas; con caché en
      localStorage y respaldo sin conexión.
    - Tema **Navidad 2026** activo: assets en `ui/images/themes/navidad` y filas
      «Especial de Navidad» y «Cine en Familia». Se puede forzar otro tema con
      `%APPDATA%\Super TV\theme-selection.json` (`{"themeId":"default"}`);
      borrando ese archivo vuelve la selección por fecha.
    - Verificado: `navidad_2026`, `--primary-color` `#c1121f`, logo/splash/fondo
      aplicados y 9 títulos con fila estacional (6 objetivos + variantes). Las
      partículas se desactivan con `prefers-reduced-motion`, activo en este PC.
    - Archivos: `service/theme-store.js`, `service/themes/*`,
      `service/index.js`, `ui/data/theme-catalog.js`, `ui/js/desktop-theme.js`,
      `ui/js/theme-particles.js`, `ui/css/desktop-patches.css`,
      `ui/images/themes/navidad/*` y `ui/index.html`.

45. **Catálogos de Anime Underworld (TioAnime y DoramasYT)**
    - `tools/import-anime-sources.js` scrapea el directorio de TioAnime y el
      catálogo de DoramasYT y genera `ui/data/anime-sources.js` (24 anime +
      24 doramas), que se carga después de `portal.js`.
    - Los títulos externos llevan `external:true` y `externalUrl`; se anteponen
      al catálogo para aparecer en ANIME y NOVELAS. `L()` conserva esos campos y
      `us()` abre el enlace en el navegador en vez de intentar reproducir.
    - Verificado: las páginas ANIME y NOVELAS muestran los títulos importados y
      el botón Reproducir mantiene la pantalla de detalle (delega en el
      navegador).
    - **Reproducción**: `service/anime-sources.js` obtiene los episodios de
      TioAnime (`anime_info`/`episodes`), extrae los servidores del capítulo y
      resuelve **YourUpload** a MP4. El servicio expone `animeSources` y la ruta
      `/animeStream?src=<capítulo>`, que redirige al proxy local.
    - `tools/import-anime-sources.js` genera ahora tarjetas por episodio (hasta
      3 por serie) con `streamUrl` al resolvedor. Verificado en la app:
      «Dark Machine: The Animation · E9» reproduce a 1280×720 (`readyState` 4).
    - **DoramasYT**: `doramaResolve` lee los `data-player` cifrados del
      episodio, los descifra el propio sitio vía `/reproductor?video=` y
      devuelve el embed (Mega). La app lo muestra en un iframe a pantalla
      completa con botón Cerrar (`dp-embed-overlay`), en vez de salir al
      navegador. GoFile queda como enlace externo.
    - Los ítems de dorama enlazan ahora el primer episodio (`/ver/...`) y
      `doramaResolve` acepta también la página `/dorama/...`, resolviendo su
      primer episodio.
    - Verificado: el episodio 16 de «Qué le ocurre a la secretaria Kim Latino»
      resuelve a `https://mega.nz/embed/...` y se abre dentro de la app; el
      episodio 1 del mismo dorama también.
    - Si el dorama no tiene episodios publicados (p. ej. «Forbidden Love»), la
      app muestra un aviso interno en vez de abrir el navegador.
    - Voe sigue sin resolvedor. La cuenta de DoramasYT no se usa porque el
      catálogo es público.

44. **Actualización del catálogo del portal al iniciar**
    - La app ya refrescaba la primera página de cada sección desde el portal
      (`magis.home`) y reconstruía la interfaz; ahora carga hasta **3 páginas**
      por sección y **conserva los títulos del snapshot** que no vengan en la
      respuesta.
    - Resultado medido: el catálogo en memoria pasó de **591 a 2.134 títulos**
      al arrancar, incluyendo estrenos de las páginas 2-3.
    - Las páginas siguientes siguen disponibles al abrir cada sección, y los
      capítulos/temporadas nuevos de una serie aparecen al abrir su ficha
      (consulta en vivo).
    - Archivo: `ui/js/app.js`.

43. **Pestañas Plex TV / Pluto TV: ida y vuelta**
    - Antes, al abrir PLEX TV o PLUTO TV desde una pestaña de catálogo, la
      pestaña anterior seguía seleccionada y no había forma de volver salvo
      pulsar TV.
    - Ahora, al abrir PLEX TV o PLUTO TV se muestra la vista **TV** con los
      canales de esa fuente; pulsar de nuevo la misma fuente (o cualquier
      pestaña de catálogo) restaura la lista original y vuelve a la pestaña
      donde estabas.
    - Verificado: ANIME → PLEX TV (241 canales, vista TV) → PLEX TV de nuevo
      (vuelve a ANIME con los 1.036 canales) y lo mismo con PLUTO TV
      (160 canales).
    - Archivo: `ui/js/app.js`.

42. **Catálogo canónico versionado (Fase 1 del plan)**
    - `service/catalog-store.js` normaliza el catálogo del portal a un modelo
      canónico con IDs estables por tipo y origen
      (`movie|series|anime|novel:portal:<id>`), aplica overrides de curaduría
      (`catalog-overrides.json`: `hide`/`remove`/`pin`/`patch`) y publica
      snapshots inmutables con manifiesto y delta en `<userData>/catalog/`.
    - API del servicio: `catalogApi` (`manifest`, `rebuild`, `full`, `delta`,
      `stats`) y rutas estáticas `/catalog/manifest.json`,
      `/catalog/full-<rev>.json` y `/catalog/delta-<rev>.json`.
    - Cliente `ui/js/desktop-catalog-sync.js`: sincroniza al arrancar, aplica
      delta o full y cachea de forma atómica en localStorage
      (`xuper_catalog_cache_v1`); expone `window.__xuperCatalog` sin tocar la
      interfaz.
    - Verificado: catálogo inicial de 610 ítems (318 películas, 226 series,
      66 anime); al ocultar un ítem se publica una revisión con delta de 1
      actualización y el cliente pasa a 609 visibles; al restaurarlo vuelve a
      610.
    - **Fase 2**: el catálogo incluye fuentes de addons **Xtream y M3U**
      (Stalker queda fuera, a petición del usuario) enviadas por el cliente.
      Revisión publicada con **899.352 ítems** de 48 fuentes (11 Xtream + 37
      M3U). El cliente guarda solo el resumen cuando supera 15.000 ítems y la
      búsqueda se resuelve en el servicio (`catalogApi op=search`).
    - Los snapshots grandes no duplican el delta (si supera el 50 % del full no
      se escribe) y se conservan solo 2 revisiones.
    - Siguiente fase: conectar el catálogo a la interfaz (vistas y búsqueda).

41. **Barra superior con nombres y firma al pie del menú**
    - Cada icono de la barra superior muestra su nombre debajo (Buscar,
      Filtrar, Historial, Favoritos, Canales, IPTV, Xtream, Opciones) y
      **Opciones queda al final**, después de los botones de catálogo.
    - Al pie del menú lateral se añadió **Xuper TV Gama Edition** en grande y
      **Creado por Javier Gamardo · 100% gratis** más pequeño. Después se retiró
      el nombre y el crédito se movió a la línea superior de la pantalla de
      inicio, debajo de «Xuper TV GAMA EDITION».
    - Archivos: `ui/js/desktop-home-brand.js` (nuevo), `ui/js/desktop-xtream.js`,
      `ui/css/desktop-patches.css` y `ui/index.html`.

37. **Soporte Stalker/Ministra (cajas MAG)**
    - `service/stalker.js` emula una caja MAG: handshake, perfil, géneros,
      canales y `create_link`, con MAC, serial, Device ID 1/2, modelo y versión
      de API configurables. Protocolo reimplementado en Node a partir del
      proyecto Stalker-Portal (Jitendraunatti, GPL).
    - Las cuentas se guardan en `<userData>/stalker-accounts.json` y se
      gestionan con `stalkerApi` (`accounts`, `save`, `remove`, `live`, `link`).
    - Rutas locales: `/stalker/<cuenta>.m3u` (lista completa, con caché de
      10 min) y `/stalker/<cuenta>/<canal>` (resuelve `create_link` y redirige
      al proxy HLS/TS local).
    - Cargadas 2 cuentas MAC de `line.hey-ott.net` (MAG254): 25.849 y 4.042
      canales, ambas añadidas a Addons M3U.
    - Verificado: handshake/perfil (usuario 3695), lista M3U de 25.849 canales,
      reproducción de un canal por el proxy local (`video/mp2t`) y carga
      completa en la app.
    - Pendiente: formulario de cuentas en la interfaz, VOD/series, EPG y
      catch-up del portal Stalker.

38. **Plex TV: reproducción directa aunque esté activo P2/H.264**
    - Síntoma: en Plex TV algunos canales fallaban con código 4 (también al
      entrar en pantalla completa). El mismo canal reproducía en una prueba
      aislada con HLS.js.
    - Causa: con el Reproductor 2 o el códec forzado a H.264, el HLS de Plex se
      enrutaba al relay FFmpeg, que no abría esos streams. No era la pantalla
      completa ni el canal.
    - Solución: el puente de vídeo marca `forceDirect` cuando la fuente es
      `plex:` y `desktop-media.js` no aplica la conversión en ese caso; Plex se
      reproduce con HLS.js directo.
    - Verificado: 123GO!, 21 Jump Street, 4Fangs, 5-Minute Crafts y ACL
      Cornhole TV reproducen sin error, en ventana y en pantalla completa.
    - Archivos: `ui/js/desktop-video-intercept.js`, `ui/js/desktop-media.js`,
      `ui/index.html`.

39. **Pluto TV: lista verificada y proxy con más tokens**
    - `m3u-curadas/curar-pluto.js` prueba cada canal (master, variante y primer
      segmento) y escribe la lista blanca `pluto-curated.json`;
      `service/pluto.js` la aplica al cargar la guía si existe.
    - Resultado: **160 de 160 canales responden**; no se descartó ninguno.
    - El proxy local guardaba solo **6 tokens** de stream y los segmentos HLS
      los agotaban enseguida (respuestas 410 «expired» al abrir el master). Se
      subió `MAX_TOKENS` a **64** en `service/proxy.js`, lo que estabiliza la
      reproducción y las comprobaciones simultáneas.

40. **Lista de canales en vivo por defecto: revisión y caché**
    - Revisión: 1.036 canales, sin duplicados por nombre; una muestra de 25
      canales resolvió 25/25 (≈0,9 s por canal). La lista está sana.
    - El problema era la carga: la app pide 52 páginas de 20 canales en serie y
      tardaba **23,4 s** en completar la lista.
    - Solución: caché opportunista del listado completo en
      `live-cache-<columnId>.json` (vigencia 6 h). Se escribe cuando la app
      termina una carga completa y, a partir de ahí, las páginas se sirven al
      instante.
    - Medido tras la caché: las 52 páginas completas en **0,35 s** (antes
      23,4 s) y la primera página en **10 ms**. La app sigue mostrando los 1.036
      canales.
    - Archivo: `service/index.js`.
    - Archivos: `ui/index.html`, `ui/js/desktop-xtream.js` (nuevo),
      `ui/css/desktop-patches.css` y `ui/js/app.js` (`playVod`).

35. **EPG y catch-up en TV en vivo (Fase 3)**
    - Los canales Xtream llevan ahora `now`/`next` (de `show`/`next_show`),
      `tvArchive`, `tvArchiveDuration` y sus datos de cuenta.
    - Al recorrer la lista de canales del reproductor, el canal enfocado
      muestra **Ahora / Después** con `get_short_epg` (caché de 5 minutos) y una
      insignia **C · Catch-up** si tiene archivo.
    - La tecla **C** abre un selector con los programas pasados de la guía
      completa (`get_simple_data_table`, con respaldo del error tipográfico).
      Al elegir un programa se genera la URL de timeshift y se intenta
      reproducir por `/liveTs` probando `legacy/ts`, `rest/ts` y `rest/m3u8`.
    - La hora de inicio se toma del texto original del EPG (reloj del panel)
      cuando existe, para no desviar el programa por zonas horarias.
    - Verificado: «Ahora: One Nation With Brian Kilmeade · Después: Life,
      Liberty & Levin» en el raíl, 30 programas en el selector y generación de
      las tres variantes de timeshift. La reproducción del catch-up depende del
      proveedor: con Queen Pro las tres variantes devolvieron un stream vacío
      (aunque el canal figura con archivo), así que no se pudo completar la
      reproducción.
    - Archivos: `ui/index.html`, `ui/js/desktop-live-epg.js` (nuevo),
      `ui/css/desktop-patches.css` y `service/xtream.js`.
