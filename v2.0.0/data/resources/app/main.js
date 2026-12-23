"use strict";
const { app, BrowserWindow, dialog, shell, ipcMain, screen, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const http = require("node:http");
const crypto = require("node:crypto");

const CACHE_DIR_NAMES = [
  "Cache",
  "Code Cache",
  "GPUCache",
  "GPUPersistentCache",
  "ShaderCache",
  "GrShaderCache",
  "DawnGraphiteCache",
  "DawnWebGPUCache",
  "Shared Dictionary",
  "VideoDecodeStats",
  "blob_storage"
];

const VALID_VIDEO_PROFILES = ["auto", "nvidia", "amd_intel", "opengl", "low_end"];
const gpuProfilePath = path.join(app.getPath("userData"), "gpu-profile.json");
const gpuFallbackPath = path.join(app.getPath("userData"), "gpu-fallback.json");
function readVideoProfile() {
  try {
    const raw = JSON.parse(fs.readFileSync(gpuProfilePath, "utf8"));
    const p = String(raw && raw.profile || "auto").trim();
    if (VALID_VIDEO_PROFILES.includes(p)) return p;
  } catch (_) {}
  return "auto";
}
/* Marca que deja un arranque en el que el renderer cayo dos veces: el
   siguiente arranque usa renderizado por software durante 6 horas, hasta
   que un arranque estable la borra. */
function readGpuFallback() {
  try {
    const raw = JSON.parse(fs.readFileSync(gpuFallbackPath, "utf8"));
    if (raw && Date.now() - (Number(raw.at) || 0) < 6 * 60 * 60 * 1000) return raw;
  } catch (_) {}
  return null;
}
function writeVideoProfile(profile) {
  const safe = VALID_VIDEO_PROFILES.includes(profile) ? profile : "auto";
  try {
    fs.mkdirSync(path.dirname(gpuProfilePath), { recursive: true });
    fs.writeFileSync(gpuProfilePath, JSON.stringify({ profile: safe, updatedAt: Date.now() }, null, 2), "utf8");
  } catch (_) {}
  return safe;
}

const activeVideoProfile = readVideoProfile();
const gpuFallback = readGpuFallback();
if (gpuFallback) {
  app.disableHardwareAcceleration();
} else if (activeVideoProfile === "nvidia") {
  app.commandLine.appendSwitch("use-angle", "d3d11");
  app.commandLine.appendSwitch("ignore-gpu-blocklist");
  app.commandLine.appendSwitch("enable-gpu-compositing");
  app.commandLine.appendSwitch("enable-accelerated-video-decode");
  app.commandLine.appendSwitch("enable-features", "D3D11VideoDecoder,MediaFoundationVideoDecoder,DirectCompositionUseNV12DecodeSwapChain,UseMultiPlaneFormatForHardwareVideo");
} else if (activeVideoProfile === "amd_intel") {
  app.commandLine.appendSwitch("use-angle", "d3d11");
  app.commandLine.appendSwitch("enable-gpu-compositing");
  app.commandLine.appendSwitch("enable-accelerated-video-decode");
  app.commandLine.appendSwitch("enable-features", "D3D11VideoDecoder");
} else if (activeVideoProfile === "opengl") {
  app.commandLine.appendSwitch("use-angle", "gl");
  app.commandLine.appendSwitch("enable-gpu-compositing");
  app.commandLine.appendSwitch("enable-accelerated-video-decode");
} else if (activeVideoProfile === "low_end") {
  app.commandLine.appendSwitch("disable-accelerated-video-decode");
  app.commandLine.appendSwitch("disable-gpu-vsync");
  app.commandLine.appendSwitch("use-angle", "swiftshader");
} else {
  app.commandLine.appendSwitch("use-angle", "d3d11");
  app.commandLine.appendSwitch("enable-gpu-compositing");
  app.commandLine.appendSwitch("enable-accelerated-video-decode");
  app.commandLine.appendSwitch("enable-features", "D3D11VideoDecoder,MediaFoundationVideoDecoder");
}
app.commandLine.appendSwitch("disk-cache-size", "268435456");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  let mainWindow = null;
  let desktopService = null;
  let quitting = false;
  let dlnaController = null;
  const userDataDir = app.getPath("userData");
  fs.mkdirSync(userDataDir, { recursive: true });
  const logPath = path.join(userDataDir, "desktop.log");
  const windowConfigPath = path.join(userDataDir, "window-settings.json");
  let windowSaveTimer = null;

  /* Token local de la API del servicio: sin él, cualquier página web abierta
     en un iframe sandbox (Origin: null) podría leer o accionar el servicio en
     127.0.0.1:8915. Se genera una vez por instalación. */
  function readApiToken() {
    const tokenPath = path.join(userDataDir, "api-token");
    try {
      const saved = fs.readFileSync(tokenPath, "utf8").trim();
      if (/^[a-f0-9]{32,}$/i.test(saved)) return saved;
    } catch (_) {}
    const token = crypto.randomBytes(24).toString("hex");
    try { fs.writeFileSync(tokenPath, token, "utf8"); } catch (_) {}
    return token;
  }
  const apiToken = readApiToken();
  process.env.XUPER_API_TOKEN = apiToken;
  ipcMain.on("xuper:api:token", (event) => { event.returnValue = apiToken; });

  function readWindowConfig() {
    try {
      const value = JSON.parse(fs.readFileSync(windowConfigPath, "utf8"));
      return {
        width: Number(value.width) || 1600,
        height: Number(value.height) || 900,
        maximized: value.maximized !== false
      };
    } catch (_) {
      return { width: 1600, height: 900, maximized: true };
    }
  }
  let windowConfig = readWindowConfig();
  function saveWindowConfig(patch) {
    windowConfig = Object.assign({}, windowConfig, patch || {});
    try { fs.writeFileSync(windowConfigPath, JSON.stringify(windowConfig, null, 2), "utf8"); }
    catch (e) { log("No se pudo guardar ventana:", e.message); }
  }
  function saveCurrentWindowBounds() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMaximized() || mainWindow.isFullScreen()) return;
    const bounds = mainWindow.getBounds();
    saveWindowConfig({ width: bounds.width, height: bounds.height, maximized: false });
  }

  // --- Mantenimiento -------------------------------------------------------
  // Solo se tocan rutas propias de la app (userData y temporales con su nombre).
  // Nunca se borra %TEMP% completo ni archivos de otros programas.
  function pathStats(target) {
    let bytes = 0;
    let files = 0;
    try {
      const root = fs.lstatSync(target);
      if (!root.isDirectory()) return { bytes: root.size, files: 1 };
      const stack = [target];
      while (stack.length) {
        const dir = stack.pop();
        let entries = [];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { continue; }
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          try {
            if (entry.isDirectory()) stack.push(full);
            else { bytes += fs.lstatSync(full).size; files += 1; }
          } catch (_) {}
        }
      }
    } catch (_) {}
    return { bytes, files };
  }

  function removePath(target) {
    const stats = pathStats(target);
    let removed = false;
    try {
      fs.rmSync(target, { recursive: true, force: true, maxRetries: 2, retryDelay: 80 });
      removed = true;
    } catch (e) {
      // Algunos archivos de caché están en uso: se intenta borrar hijo a hijo.
      try {
        const st = fs.lstatSync(target);
        if (st.isDirectory()) {
          for (const name of fs.readdirSync(target)) {
            try { fs.rmSync(path.join(target, name), { recursive: true, force: true, maxRetries: 1 }); } catch (_) {}
          }
        }
      } catch (_) {}
    }
    try { fs.accessSync(target); removed = false; } catch (_) { removed = true; }
    return { bytes: removed ? stats.bytes : 0, files: removed ? stats.files : 0, removed };
  }

  function tempTargets() {
    const root = app.getPath("temp");
    const out = [];
    let names = [];
    try { names = fs.readdirSync(root); } catch (_) {}
    for (const name of names) {
      if (/^(xuper|super[\s._-]?tv|supertv)/i.test(String(name || ""))) out.push(path.join(root, name));
    }
    return out;
  }

  function cacheTargets() {
    return CACHE_DIR_NAMES.map(name => path.join(userDataDir, name));
  }

  function sumStats(targets) {
    let bytes = 0;
    let files = 0;
    for (const target of targets) {
      const st = pathStats(target);
      bytes += st.bytes;
      files += st.files;
    }
    return { bytes, files };
  }

  function cleanTempFolders() {
    const targets = tempTargets();
    let bytes = 0;
    let files = 0;
    let folders = 0;
    for (const target of targets) {
      const r = removePath(target);
      bytes += r.bytes;
      files += r.files;
      if (r.removed) folders += 1;
    }
    return { bytes, files, folders };
  }

  async function clearAppCache() {
    const before = sumStats(cacheTargets());
    try { await session.defaultSession.clearCache(); } catch (e) { log("mantenimiento: clearCache", e.message); }
    try {
      if (typeof session.defaultSession.clearCodeCaches === "function") {
        await session.defaultSession.clearCodeCaches({});
      }
    } catch (e) { log("mantenimiento: clearCodeCaches", e.message); }
    for (const target of cacheTargets()) removePath(target);
    const after = sumStats(cacheTargets());
    return { bytes: Math.max(0, before.bytes - after.bytes), files: Math.max(0, before.files - after.files), beforeBytes: before.bytes, afterBytes: after.bytes };
  }

  function formatBytes(bytes) {
    const value = Number(bytes) || 0;
    if (value >= 1073741824) return (value / 1073741824).toFixed(2) + " GB";
    if (value >= 1048576) return (value / 1048576).toFixed(1) + " MB";
    if (value >= 1024) return Math.round(value / 1024) + " KB";
    return value + " B";
  }

  function maintenanceInfo() {
    const temp = sumStats(tempTargets());
    const cache = sumStats(cacheTargets());
    return {
      ok: true,
      tempBytes: temp.bytes,
      tempFiles: temp.files,
      cacheBytes: cache.bytes,
      cacheFiles: cache.files,
      userDataDir
    };
  }

  async function resetSystem() {
    const cache = await clearAppCache();
    const temp = cleanTempFolders();
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        await mainWindow.webContents.executeJavaScript("try{localStorage.clear();sessionStorage.clear();}catch(e){}", true);
      }
    } catch (e) { log("mantenimiento: localStorage", e.message); }
    try { await session.defaultSession.clearStorageData(); } catch (e) { log("mantenimiento: clearStorageData", e.message); }
    const files = [
      "playback-prefs.json",
      "window-settings.json",
      "gpu-profile.json",
      "xuper-proxy.json",
      "ar_lista.m3u"
    ];
    for (const name of files) {
      try { fs.rmSync(path.join(userDataDir, name), { force: true }); } catch (_) {}
    }
    try { fs.rmSync(path.join(userDataDir, "catalog-backup"), { recursive: true, force: true }); } catch (_) {}
    try {
      fs.writeFileSync(path.join(userDataDir, "playback-prefs.json"),
        JSON.stringify({ player: 1, codec: "auto", quality: 1080, updatedAt: Date.now() }, null, 2), "utf8");
    } catch (_) {}
    return { cacheBytes: cache.bytes, tempBytes: temp.bytes, tempFiles: temp.files };
  }

  function scheduleRelaunch(delayMs) {
    setTimeout(() => {
      try { app.relaunch(); } catch (e) { log("relaunch", e.message); }
      app.exit(0);
    }, Math.max(200, Number(delayMs) || 800));
  }
  // ------------------------------------------------------------------------

  let logWrites = 0;
  const LOG_MAX_BYTES = 5 * 1024 * 1024;
  function rotateLogIfNeeded() {
    try {
      const st = fs.statSync(logPath);
      if (st.size > LOG_MAX_BYTES) {
        try { fs.unlinkSync(logPath + ".1"); } catch (_) {}
        fs.renameSync(logPath, logPath + ".1");
      }
    } catch (_) {}
  }
  function log() {
    const line = "[" + new Date().toISOString() + "] [XuperTV-3.1.96-PC] " + Array.from(arguments).map(x => String(x && x.stack || x)).join(" ") + "\n";
    try {
      logWrites++;
      if (logWrites === 1 || logWrites % 25 === 0) rotateLogIfNeeded();
      fs.appendFile(logPath, line, "utf8", () => {});
    } catch (_) {}
    try { console.log(line.trim()); } catch (_) {}
  }

  process.env.XUPER_USERDATA_DIR = userDataDir;
  process.env.XUPER_SERVICE_PORT = process.env.XUPER_SERVICE_PORT || "8915";
  process.env.XUPER_RELAY_PORT = process.env.XUPER_RELAY_PORT || "8795";
  if (!process.env.XUPER_FFMPEG_PATH) {
    try {
      const ffmpegPath = require("ffmpeg-static");
      if (ffmpegPath && fs.existsSync(ffmpegPath)) process.env.XUPER_FFMPEG_PATH = ffmpegPath;
    } catch (_) {}
  }
  process.on("uncaughtException", err => log("uncaughtException", err));
  process.on("unhandledRejection", err => log("unhandledRejection", err));

  function waitForService(timeoutMs) {
    const started = Date.now();
    return new Promise((resolve, reject) => {
      function check() {
        const req = http.get("http://127.0.0.1:" + process.env.XUPER_SERVICE_PORT + "/ping?q=%7B%7D", res => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", chunk => (body += chunk));
          res.on("end", () => {
            try {
              const value = JSON.parse(body);
              if (value && value.returnValue) return resolve(value);
            } catch (_) {}
            retry();
          });
        });
        req.on("error", retry);
        req.setTimeout(900, () => req.destroy());
      }
      function retry() {
        if (Date.now() - started > timeoutMs) {
          return reject(new Error("El servicio local 3.1.96 no inició en el puerto " + process.env.XUPER_SERVICE_PORT));
        }
        setTimeout(check, 250);
      }
      check();
    });
  }

  async function createWindow() {
    const savedWidth = Math.max(640, Math.min(7680, Number(windowConfig.width) || 1600));
    const savedHeight = Math.max(360, Math.min(4320, Number(windowConfig.height) || 900));
    mainWindow = new BrowserWindow({
      width: savedWidth,
      height: savedHeight,
      minWidth: 640,
      minHeight: 360,
      resizable: true,
      maximizable: true,
      show: false,
      backgroundColor: "#000000",
      title: "XuPer Tv Gama Edition 2.0",
      autoHideMenuBar: true,
      icon: path.join(__dirname, "build", "icon.ico"),
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true
      }
    });
    mainWindow.webContents.on("before-input-event", (event, input) => {
      if (input.type !== "keyDown") return;
      const ctrlEnter = !!input.control && input.key === "Enter";
      if (input.key === "F11" || ctrlEnter) {
        event.preventDefault();
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    });
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) shell.openExternal(url).catch(err => log("openExternal", err));
      return { action: "deny" };
    });
    mainWindow.webContents.on("will-navigate", (event, url) => {
      if (!url.startsWith("file://")) event.preventDefault();
    });
    let shown = false;
    let rendererRecoveries = 0;
    function revealWindow(reason) {
      if (shown || !mainWindow || mainWindow.isDestroyed()) return;
      shown = true;
      log("mostrando ventana (" + reason + ")");
      if (windowConfig.maximized !== false) mainWindow.maximize();
      else mainWindow.center();
      mainWindow.show();
      mainWindow.focus();
    }
    mainWindow.once("ready-to-show", () => revealWindow("ready-to-show"));
    mainWindow.webContents.once("dom-ready", () => {
      log("dom-ready");
      revealWindow("dom-ready");
    });
    mainWindow.webContents.on("did-finish-load", () => {
      log("did-finish-load");
      revealWindow("did-finish-load");
    });
    mainWindow.webContents.on("did-fail-load", (_e, code, desc, url) => {
      log("did-fail-load", code, desc, url);
      revealWindow("did-fail-load");
    });
    mainWindow.webContents.on("render-process-gone", (_e, details) => {
      const reason = String(details && details.reason || "desconocido");
      const exitCode = Number(details && details.exitCode) || 0;
      log("render-process-gone", reason, "codigo", exitCode);
      if (reason === "clean-exit") return;
      /* Primera caída: recargar la ventana. Segunda: dejar marcador y
         reiniciar con renderizado por software para el próximo arranque. */
      if (rendererRecoveries < 1) {
        rendererRecoveries++;
        log("recuperando renderer: recargando la ventana");
        setTimeout(() => {
          try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload(); } catch (_) {}
        }, 900);
        return;
      }
      log("renderer caído dos veces: la GPU se desactivará en el próximo arranque");
      try { fs.writeFileSync(gpuFallbackPath, JSON.stringify({ at: Date.now(), reason, exitCode }, null, 2), "utf8"); } catch (_) {}
      setTimeout(() => { try { app.relaunch(); app.exit(0); } catch (_) {} }, 1200);
    });
    mainWindow.webContents.on("console-message", (_e, level, message, line, sourceId) => {
      if (level >= 2 && !/passive event listener/i.test(String(message || ""))) {
        log("renderer[" + level + "]", message, sourceId + ":" + line);
      }
    });
    mainWindow.on("resize", () => {
      if (windowSaveTimer) clearTimeout(windowSaveTimer);
      windowSaveTimer = setTimeout(saveCurrentWindowBounds, 350);
    });
    mainWindow.on("maximize", () => saveWindowConfig({ maximized: true }));
    mainWindow.on("unmaximize", () => saveWindowConfig({ maximized: false }));
    mainWindow.on("close", saveCurrentWindowBounds);
    mainWindow.on("closed", () => {
      mainWindow = null;
      /* Las ventanas auxiliares ocultas del servicio (sincronización) impiden
         que "window-all-closed" se dispare; al cerrar la ventana principal se
         sale siempre para no dejar un proceso fantasma sin interfaz. */
      log("ventana principal cerrada: saliendo");
      app.quit();
    });
    const fallbackReveal = setTimeout(() => revealWindow("timeout-fallback"), 2500);
    mainWindow.once("show", () => clearTimeout(fallbackReveal));
    mainWindow.loadFile(path.join(__dirname, "ui", "index.html")).catch(err => {
      log("loadFile error", err);
      revealWindow("loadFile-error");
    });
    log("perfil de video: " + (gpuFallback ? "fallback por software (GPU desactivada)" : activeVideoProfile));
    /* Si la ventana sigue viva un minuto, el arranque fue estable: se borra
       el marcador para volver a intentar la GPU en el próximo inicio. */
    setTimeout(() => {
      try {
        if (fs.existsSync(gpuFallbackPath)) { fs.unlinkSync(gpuFallbackPath); log("arranque estable: marcador de GPU borrado"); }
      } catch (_) {}
    }, 60000);
  }

  app.on("second-instance", () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      log("segunda instancia sin ventana: recreando");
      createWindow().catch((err) => log("second-instance createWindow", err));
      return;
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    try {
      const ffmpegPath = process.env.XUPER_FFMPEG_PATH || "";
      dlnaController = new (require("./desktop-dlna"))({ log, ffmpegPath });
      ipcMain.handle("xuper:dlna:discover", async event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return dlnaController.discover();
      });
      ipcMain.handle("xuper:dlna:cast", async (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return dlnaController.castWithDevice(payload || {});
      });
      ipcMain.handle("xuper:dlna:stop", async event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return dlnaController.stop(true);
      });
      ipcMain.handle("xuper:window:choose-directory", async event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const result = await dialog.showOpenDialog(mainWindow, {
          title: "Elegir carpeta de grabaciones",
          properties: ["openDirectory", "createDirectory"]
        });
        return result.canceled ? "" : (result.filePaths[0] || "");
      });
      ipcMain.handle("xuper:window:toggle-fullscreen", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
        return mainWindow.isFullScreen();
      });
      ipcMain.handle("xuper:window:is-fullscreen", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return !!mainWindow.isFullScreen();
      });
      ipcMain.handle("xuper:window:get-info", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const bounds = mainWindow.getBounds();
        const work = screen.getDisplayMatching(bounds).workAreaSize;
        return {
          width: bounds.width, height: bounds.height,
          maximized: mainWindow.isMaximized(), fullscreen: mainWindow.isFullScreen(),
          workAreaWidth: work.width, workAreaHeight: work.height,
          maxWidth: Math.max(640, work.width - 24), maxHeight: Math.max(360, work.height - 32)
        };
      });
      ipcMain.handle("xuper:window:set-size", (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const width = Math.round(Number(payload && payload.width));
        const height = Math.round(Number(payload && payload.height));
        if (!Number.isFinite(width) || !Number.isFinite(height) || width < 640 || height < 360) return { ok: false };
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        mainWindow.setSize(width, height);
        mainWindow.center();
        saveWindowConfig({ width, height, maximized: false });
        return { ok: true, width, height };
      });
      ipcMain.handle("xuper:window:maximize", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        mainWindow.maximize();
        saveWindowConfig({ maximized: true });
        return { ok: true };
      });
      ipcMain.handle("xuper:video-profile:get", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return { active: activeVideoProfile, saved: readVideoProfile() };
      });
      ipcMain.handle("xuper:video-profile:set", (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const saved = writeVideoProfile(payload && payload.profile);
        return { ok: true, active: activeVideoProfile, saved, needsRestart: saved !== activeVideoProfile };
      });
      ipcMain.handle("xuper:app:relaunch", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        app.relaunch();
        app.exit(0);
        return { ok: true };
      });
      ipcMain.handle("xuper:maintenance:info", event => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        return maintenanceInfo();
      });
      ipcMain.handle("xuper:maintenance:run", async (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const action = String(payload && payload.action || "").trim().toLowerCase();
        if (action === "temp") {
          const result = cleanTempFolders();
          log("mantenimiento: temporales " + result.files + " archivo(s), " + formatBytes(result.bytes));
          return Object.assign({ ok: true, action }, result);
        }
        if (action === "cache") {
          const result = await clearAppCache();
          log("mantenimiento: caché liberada " + formatBytes(result.bytes));
          return Object.assign({ ok: true, action }, result);
        }
        if (action === "restart") {
          log("mantenimiento: reinicio solicitado");
          scheduleRelaunch(800);
          return { ok: true, action, restarting: true };
        }
        if (action === "reset") {
          const result = await resetSystem();
          log("mantenimiento: sistema restablecido (" + formatBytes(result.cacheBytes + result.tempBytes) + ")");
          scheduleRelaunch(1200);
          return Object.assign({ ok: true, action, restarting: true }, result);
        }
        return { ok: false, action, message: "Acción de mantenimiento desconocida" };
      });
      ipcMain.handle("xuper:shell:open-url", async (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const target = String(payload && payload.url ? payload.url : payload || "").trim();
        if (!/^https?:\/\//i.test(target)) return { ok: false, message: "URL no válida" };
        await shell.openExternal(target);
        log("shell: abierta URL externa");
        return { ok: true, url: target };
      });
      /* Vista embebida (SoloLatino y similares): preload exponía estos canales
         pero el proceso principal no los implementaba. */
      let embedView = null;
      function embedBounds(bounds) {
        const b = bounds || {};
        return {
          x: Math.max(0, Math.round(Number(b.x) || 0)),
          y: Math.max(0, Math.round(Number(b.y) || 0)),
          width: Math.max(1, Math.round(Number(b.width) || 800)),
          height: Math.max(1, Math.round(Number(b.height) || 450))
        };
      }
      ipcMain.handle("xuper:embed:open", async (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const target = String(payload && payload.url || "").trim();
        if (!/^https?:\/\//i.test(target)) return { ok: false, error: "URL no válida" };
        const { WebContentsView } = require("electron");
        if (!embedView || embedView.webContents.isDestroyed()) {
          embedView = new WebContentsView({ webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
          mainWindow.contentView.addChildView(embedView);
          embedView.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
          embedView.webContents.on("did-finish-load", () => log("embed: página cargada"));
          embedView.webContents.on("did-fail-load", (_e, code, desc, url) => log("embed did-fail-load", code, desc, url));
        }
        embedView.setBounds(embedBounds(payload && payload.bounds));
        if (typeof embedView.setBackgroundColor === "function") embedView.setBackgroundColor("#000000");
        try {
          embedView.webContents.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36");
        } catch (_) {}
        try {
          await embedView.webContents.loadURL(target);
        } catch (err) {
          log("embed loadURL", err);
          return { ok: false, error: String(err && err.message || err) };
        }
        log("embed: abierto " + target);
        return { ok: true };
      });
      ipcMain.handle("xuper:embed:bounds", (event, payload) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        if (embedView && !embedView.webContents.isDestroyed()) embedView.setBounds(embedBounds(payload && payload.bounds));
        return { ok: true };
      });
      ipcMain.handle("xuper:embed:close", (event) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        if (embedView) {
          try { mainWindow.contentView.removeChildView(embedView); } catch (_) {}
          try { embedView.webContents.close(); } catch (_) {}
          embedView = null;
          log("embed: cerrado");
        }
        return { ok: true };
      });
      ipcMain.handle("xuper:system:open-settings", async (event, target) => {
        if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("No autorizado");
        const panel = String(target || "").trim().toLowerCase();
        const allowed = {
          bluetooth: "ms-settings:bluetooth",
          wifi: "ms-settings:network-wifi",
          "paired-devices": "ms-settings:bluetooth",
          controllers: "ms-settings:devices",
          network: "ms-settings:network"
        };
        const uri = allowed[panel];
        if (!uri) return { ok: false, panel, message: "Panel no soportado" };
        try {
          await shell.openExternal(uri);
          log("sistema: abierto panel " + panel);
          return { ok: true, panel, uri };
        } catch (err) {
          try {
            require("child_process").exec('cmd /c start "" ' + uri);
            log("sistema: abierto panel " + panel + " (respaldo)");
            return { ok: true, panel, uri, fallback: true };
          } catch (err2) {
            return { ok: false, panel, message: String(err && err.message || err) };
          }
        }
      });

      desktopService = require("./service/index.js");
      await waitForService(12000);
      log("servicio local 3.1.96 listo en puerto " + process.env.XUPER_SERVICE_PORT);
      await createWindow();
    } catch (err) {
      log("startup", err);
      await dialog.showMessageBox({
        type: "error",
        title: "XuPer Tv Gama Edition 2.0 no pudo iniciar",
        message: err.message || String(err),
        detail: "Comprueba que el puerto 8915 no esté ocupado. Log: " + logPath,
        buttons: ["Cerrar"]
      });
      app.quit();
    }
  });

  app.on("before-quit", () => {
    if (quitting) return;
    quitting = true;
    try { dlnaController && dlnaController.shutdown && dlnaController.shutdown(); } catch (_) {}
    try { desktopService && desktopService.shutdown && desktopService.shutdown(); } catch (_) {}
  });
  app.on("window-all-closed", () => app.quit());
}
