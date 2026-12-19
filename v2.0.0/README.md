# XuPer Tv Gama Edition 2.0 — Port nativo para Windows (base 3.1.97)

Carpeta lista para copiar a otra PC. Incluye el programa completo en `data\` y el lanzador `INICIAR XUPERTV 3.1.96.bat`. No requiere instalar Node.js, Chrome ni emuladores.

## Instalación en otra PC
1. Copia toda esta carpeta a la PC destino (por ejemplo `C:\XuPerTV`).
2. Ejecuta `INICIAR XUPERTV 3.1.96.bat`.
3. Opcional: crea un acceso directo al `.bat` en el Escritorio.

Requisitos recomendados: Windows 10/11 de 64 bits, DirectX 11/H.264, 4 GB de RAM, 2 GB de disco libre, 1280×720, 10 Mbps para HD, puertos locales 8915 y 8795 libres y Visual C++ 2015-2022 x64 recomendado.

Más detalle en `LEEME.txt`.

## Novedades recientes (sobre la base 3.1.97)
- **Botón +18 en TV en vivo**: aparece debajo de TV en vivo solo cuando el control parental tiene activado "Contenido +18"; al pulsarlo muestra la lista de canales para adultos y desaparece al desactivarlo.
- **Catálogo IPTV más fiable (Android Latinos TV)**: la comprobación de señal exige bytes reales de vídeo/datos, por lo que se ocultan los canales caídos (respuestas HTTP 200 sin contenido) y se conservan los espejos lentos que antes se descartaban por tiempo. En Android Latinos pasan de mostrarse 755 a 739 canales útiles y 22 sin señal ocultados (5 TELEVID 404 + 17 FIBERLINK muertos).
- **Emisoras solo audio**: si un canal solo emite audio, a los 9 segundos se muestra "Este canal solo emite audio (sin vídeo)" en lugar de dejar "Conectando con el vídeo…" indefinidamente.
- **Catálogo SoloLatino**: películas, series, anime y novelas con reproducción mediante servidor alterno (modo público).
