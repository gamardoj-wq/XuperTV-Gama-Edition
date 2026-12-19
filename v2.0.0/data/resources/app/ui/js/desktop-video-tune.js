(function () {
  "use strict";
  /* Ajustes de imagen del reproductor para PC:
     - Zoom (ampliar / alejar 2 niveles por pulsación).
     - Brillo, contraste, saturación y matiz con CSS filters.
     - Restablecer valores.
     Se guarda en localStorage y se aplica al vídeo del reproductor. */
  var KEY = "xuper_video_tune_v1";
  var DEFAULTS = { zoom: 100, brightness: 100, contrast: 100, saturation: 100, hue: 0 };
  var LIMITS = {
    zoom: [50, 200],
    brightness: [0, 200],
    contrast: [0, 200],
    saturation: [0, 200],
    hue: [-180, 180]
  };
  var LABELS = {
    brightness: "xp-vt-brightness",
    contrast: "xp-vt-contrast",
    saturation: "xp-vt-saturation",
    hue: "xp-vt-hue"
  };
  var state = load();

  function clamp(value, min, max) {
    if (!isFinite(value)) return min;
    return Math.max(min, Math.min(max, Math.round(value)));
  }

  function copy(source) {
    return {
      zoom: source.zoom,
      brightness: source.brightness,
      contrast: source.contrast,
      saturation: source.saturation,
      hue: source.hue
    };
  }

  function load() {
    var out = copy(DEFAULTS);
    try {
      var raw = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        for (var key in out) {
          if (!Object.prototype.hasOwnProperty.call(out, key)) continue;
          if (raw[key] === undefined || raw[key] === null) continue;
          out[key] = clamp(Number(raw[key]), LIMITS[key][0], LIMITS[key][1]);
        }
      }
    } catch (e) {}
    return out;
  }

  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function isDefault() {
    for (var key in DEFAULTS) {
      if (state[key] !== DEFAULTS[key]) return false;
    }
    return true;
  }

  function videoEl() {
    return document.getElementById("player-video");
  }

  function apply() {
    var video = videoEl();
    if (!video) return;
    video.style.transformOrigin = "center center";
    if (state.zoom === 100) {
      video.style.transform = "";
      video.style.webkitTransform = "";
    } else {
      var scale = state.zoom / 100;
      video.style.transform = "scale(" + scale + ") translateZ(0)";
      video.style.webkitTransform = "scale(" + scale + ") translateZ(0)";
    }
    if (isDefault()) {
      video.style.filter = "";
      video.style.webkitFilter = "";
    } else {
      var filter = "brightness(" + state.brightness + "%) contrast(" + state.contrast +
        "%) saturate(" + state.saturation + "%) hue-rotate(" + state.hue + "deg)";
      video.style.filter = filter;
      video.style.webkitFilter = filter;
    }
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function updateLabels() {
    setText("xp-zoom-value", state.zoom + " %");
    setText("xp-vt-brightness", state.brightness + " %");
    setText("xp-vt-contrast", state.contrast + " %");
    setText("xp-vt-saturation", state.saturation + " %");
    setText("xp-vt-hue", state.hue + "°");
  }

  function setValue(key, value) {
    state[key] = clamp(value, LIMITS[key][0], LIMITS[key][1]);
    save();
    apply();
    updateLabels();
  }

  function reset() {
    state = copy(DEFAULTS);
    save();
    apply();
    updateLabels();
  }

  function openPlayerSettings() {
    if (!window.__xuper || typeof window.__xuper.key !== "function") return;
    if (window.X && window.X.screen !== "player") return;
    window.__xuper.key(93);
  }

  function bindContextMenu() {
    var screen = document.getElementById("screen-player");
    if (!screen || screen.__xpContextBound) return;
    screen.__xpContextBound = true;
    /* El menú del reproductor se abre desde «⚙ Opciones» en la barra
       superior; el clic derecho ya no despliega opciones. */
    screen.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });
  }

  function bind(el, handler) {
    if (!el) return;
    el._activate = handler;
    el.addEventListener("click", function (event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      handler();
    });
  }

  function init() {
    apply();
    updateLabels();
    bind(document.getElementById("xp-zoom-out"), function () {
      setValue("zoom", state.zoom - 10);
    });
    bind(document.getElementById("xp-zoom-in"), function () {
      setValue("zoom", state.zoom + 10);
    });
    var steps = document.querySelectorAll(".xp-vt-step");
    for (var i = 0; i < steps.length; i++) {
      (function (el) {
        var key = el.getAttribute("data-vt");
        var delta = Number(el.getAttribute("data-step")) || 0;
        if (!key || !LIMITS[key]) return;
        bind(el, function () {
          setValue(key, state[key] + delta);
        });
      })(steps[i]);
    }
    bind(document.getElementById("xp-vt-reset"), reset);
    bindContextMenu();
    window.__xuperVideoTune = {
      get: function () {
        return copy(state);
      },
      set: function (next) {
        next = next || {};
        for (var key in DEFAULTS) {
          if (next[key] !== undefined) setValue(key, Number(next[key]));
        }
      },
      reset: reset,
      apply: apply
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
