(function () {
  "use strict";
  /* Tema estacional remoto:
     - Caché local primero; luego /themeApi?op=appConfig.
     - Colores como variables CSS, logo/splash/fondo y partículas ligeras.
     - No bloquea el arranque ni toca la lógica de reproducción. */
  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  var CACHE = "xuper_theme_cache_v1";
  var COLOR_VARS = {
    primary: "--primary-color",
    secondary: "--secondary-color",
    accent: "--accent-color",
    surface: "--surface-color",
    surfaceAlt: "--surface-alt",
    text: "--text-color",
    textMuted: "--text-muted",
    cardBorder: "--card-border",
    bgGradient: "--bg-gradient",
    heroGradient: "--hero-gradient"
  };
  var state = { themeId: "", theme: null, fromCache: false, error: "" };

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeCache(config) {
    try { localStorage.setItem(CACHE, JSON.stringify(config)); } catch (e) {}
  }

  function ensureCanvas() {
    var canvas = document.getElementById("theme-particles");
    if (canvas) return canvas;
    canvas = document.createElement("canvas");
    canvas.id = "theme-particles";
    canvas.className = "theme-particles";
    canvas.setAttribute("aria-hidden", "true");
    var app = document.getElementById("app");
    if (app && app.firstChild) app.insertBefore(canvas, app.firstChild);
    else if (app) app.appendChild(canvas);
    return canvas;
  }

  function applyParticles(theme) {
    var animation = theme && theme.animation || {};
    if (!window.ThemeParticles) return;
    if (animation.type !== "particles") {
      window.ThemeParticles.stop();
      return;
    }
    window.ThemeParticles.start(ensureCanvas(), {
      kind: animation.particleKind,
      density: animation.particleDensity,
      maxFps: animation.maxFps,
      disableOnLowEnd: animation.disableOnLowEnd
    });
  }

  function apply(config) {
    var theme = config && config.theme;
    if (!theme) return null;
    var root = document.documentElement;
    var colors = theme.colors || {};
    Object.keys(COLOR_VARS).forEach(function (key) {
      if (colors[key]) root.style.setProperty(COLOR_VARS[key], colors[key]);
    });
    var assets = theme.assets || {};
    if (assets.logoUrl) {
      var logo = document.querySelector(".welcome-logo img");
      if (logo) logo.src = assets.logoUrl;
    }
    var hero = document.querySelector(".welcome-hero");
    if (hero) {
      if (!hero.__xpOriginalSrc) hero.__xpOriginalSrc = hero.getAttribute("src") || "";
      hero.src = assets.splashBannerUrl || hero.__xpOriginalSrc;
    }
    root.style.setProperty("--theme-bg", assets.backgroundUrl ? 'url("' + assets.backgroundUrl + '")' : "none");
    root.style.setProperty("--theme-bg-opacity", String(assets.backgroundOpacity != null ? assets.backgroundOpacity : 0));
    root.style.setProperty("--theme-card-frame", assets.cardFrameUrl ? 'url("' + assets.cardFrameUrl + '")' : "none");
    root.style.setProperty("--theme-badge", assets.badgeIconUrl ? 'url("' + assets.badgeIconUrl + '")' : "none");
    root.setAttribute("data-theme-id", theme.themeId || "");
    state.themeId = theme.themeId || "";
    state.theme = theme;
    applyParticles(theme);
    return theme;
  }

  function request(cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", SERVICE + "/themeApi?q=" + encodeURIComponent(JSON.stringify({ op: "appConfig" })), true);
    xhr.timeout = 8000;
    xhr.onload = function () {
      var config = null;
      try { config = JSON.parse(xhr.responseText || "null"); } catch (e) {}
      cb(xhr.status === 200 ? config : null, xhr.status === 200 ? "" : "HTTP " + xhr.status);
    };
    xhr.onerror = function () { cb(null, "sin conexión"); };
    xhr.ontimeout = function () { cb(null, "tiempo agotado"); };
    xhr.send();
  }

  function load() {
    var cached = readCache();
    if (cached) {
      state.fromCache = true;
      apply(cached);
    }
    request(function (config, error) {
      if (error || !config) {
        state.error = error || "sin configuración";
        return;
      }
      state.error = "";
      state.fromCache = false;
      apply(config);
      writeCache(config);
    });
  }

  /* Aplica las filas estacionales sobre la lista definitiva del catálogo,
     también después de cada refresco del portal. */
  var seasonalRails = null;
  function applySeasonal() {
    if (!seasonalRails) return;
    if (!(window.__xuper && typeof window.__xuper.seasonal === "function")) return;
    try { window.__xuper.seasonal(seasonalRails); } catch (e) {}
  }
  (function waitSeasonal(attempt) {
    attempt = attempt || 0;
    if (window.__XUPER_SEASONAL_RAILS) {
      seasonalRails = window.__XUPER_SEASONAL_RAILS;
      applySeasonal();
      return;
    }
    if (attempt < 40) setTimeout(function () { waitSeasonal(attempt + 1); }, 500);
  })();
  window.addEventListener("xuper-catalog-refreshed", applySeasonal);

  window.__xuperTheme = {
    get: function () {
      return { themeId: state.themeId, fromCache: state.fromCache, error: state.error, animation: state.theme && state.theme.animation ? state.theme.animation.type : null };
    },
    apply: apply,
    reload: load
  };

  load();
})();
