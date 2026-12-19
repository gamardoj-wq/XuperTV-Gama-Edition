(function () {
  "use strict";
  /* Reproductor 1 (directo) / Reproductor 2 (compatible H.264+AAC) para PC.
     - Guarda la elección en localStorage y en %APPDATA%\Super TV\playback-prefs.json.
     - P2 usa FFmpeg (relay 8795 en VOD, /liveTs en TV en vivo).
     - Si hay audio pero no imagen, cambia solo a P2 una vez por contenido. */
  var KEY = "xuper_player_prefs_v1";
  var state = { player: 1, codec: "auto" };
  var toastTimer = null;
  var monitorTimer = null;
  var badChecks = 0;
  var lastFrames = -1;
  var lastTime = -1;
  var autoTriedUrl = "";

  function svcBase() {
    return (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  }

  function normalize(p) {
    p = p || {};
    var codec = String(p.codec || "auto").toLowerCase();
    return {
      player: Number(p.player) === 2 ? 2 : 1,
      codec: codec === "h264" ? "h264" : (codec === "original" ? "original" : "auto")
    };
  }

  function read() {
    try {
      return normalize(JSON.parse(window.localStorage.getItem(KEY) || "null"));
    } catch (e) {
      return { player: 1, codec: "auto" };
    }
  }

  function effective(p) {
    if (p.codec === "original") return 1;
    if (p.codec === "h264") return 2;
    return p.player === 2 ? 2 : 1;
  }

  function codecLabel(p) {
    return p.codec === "h264" ? "H.264" : (p.codec === "original" ? "Original" : "Auto");
  }

  function fullLabel(p) {
    var eff = effective(p);
    var player = eff === 2 ? "Reproductor 2 · Compatible (H.264/AAC)" : "Reproductor 1 · Directo";
    return player + " — Códec " + codecLabel(p);
  }

  function applyToApp(p) {
    var mode = effective(p) === 2 ? "smooth" : "normal";
    try {
      if (window.X) {
        window.X.streamMode = mode;
        window.X.streamPlayer = effective(p);
        window.X.streamCodec = p.codec;
        if (window.X.playback) window.X.playback.streamMode = mode;
      }
    } catch (e) {}
    return mode;
  }

  function showToast(message, duration) {
    var el = document.getElementById("xp-player-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
      toastTimer = null;
    }, duration || 3600);
  }

  function setOn(id, on) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle("is-on", !!on);
    el.classList.toggle("is-selected", !!on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function updateUI() {
    var eff = effective(state);
    setOn("xp-switch-p1", eff === 1);
    setOn("xp-switch-p2", eff === 2);
    setOn("xp-set-p1", eff === 1);
    setOn("xp-set-p2", eff === 2);
    var short = codecLabel(state);
    var quick = document.getElementById("xp-switch-codec");
    if (quick) {
      quick.textContent = short;
      quick.setAttribute("data-codec", state.codec);
    }
    var full = document.getElementById("xp-set-codec");
    if (full) {
      full.textContent = "Códec: " + short;
      full.setAttribute("data-codec", state.codec);
    }
  }

  function pushPrefs(p, done) {
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      if (done) done();
    }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", svcBase() + "/setPlaybackPrefs?q=" + encodeURIComponent(JSON.stringify({
        player: p.player,
        codec: p.codec
      })), true);
      xhr.timeout = 1500;
      xhr.onload = xhr.onerror = xhr.ontimeout = finish;
      xhr.send();
      setTimeout(finish, 1700);
    } catch (e) {
      finish();
    }
  }

  function isLive() {
    if (window.X && window.X.playerMode === "live") return true;
    var bar = document.getElementById("player-infobar");
    if (bar && bar.classList.contains("is-active")) return true;
    return !!(window.__xuperDesktopPlayback && window.__xuperDesktopPlayback.isLive);
  }

  function reloadCurrent() {
    var video = document.getElementById("player-video");
    if (!video) return;
    var hasSource = !!(video.currentSrc || video.getAttribute("src") || window.__xuperDesktopPlayback);
    if (!hasSource) return;
    var live = isLive();
    try {
      if (live && typeof window.__xuperRestartLive === "function") {
        window.__xuperRestartLive();
        return;
      }
      if (!live && typeof window.__xuperReloadVod === "function") {
        window.__xuperReloadVod();
        return;
      }
    } catch (e) {}
    try {
      var url = video.currentSrc || video.getAttribute("src") || "";
      if (url && window.XuperDesktopMedia) {
        window.XuperDesktopMedia.stop(video);
        window.XuperDesktopMedia.load(video, url, { isLive: live });
      }
    } catch (e) {}
  }

  function apply(next, options) {
    options = options || {};
    var p = normalize(next);
    var changed = p.player !== state.player || p.codec !== state.codec;
    state = p;
    try { window.localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
    applyToApp(p);
    updateUI();
    if (!options.silent) showToast(fullLabel(p));
    if (!changed && !options.force) {
      return;
    }
    pushPrefs(p, function () {
      if (!options.noReload) reloadCurrent();
    });
  }

  function cycleCodec() {
    var order = ["auto", "h264", "original"];
    var idx = order.indexOf(state.codec);
    if (idx < 0) idx = 0;
    apply({ player: state.player, codec: order[(idx + 1) % order.length] });
  }

  function bind(id, handler) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", function (event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      handler();
    });
  }

  function resetMonitor() {
    badChecks = 0;
    lastFrames = -1;
    lastTime = -1;
  }

  function monitor() {
    var video = document.getElementById("player-video");
    if (!video) return;
    if (video.paused || video.ended || video.readyState < 2) {
      resetMonitor();
      return;
    }
    var time = Number(video.currentTime) || 0;
    var frames = -1;
    try {
      var quality = video.getVideoPlaybackQuality ? video.getVideoPlaybackQuality() : null;
      if (quality) frames = Number(quality.totalVideoFrames) || 0;
    } catch (e) {}
    var noPicture = Number(video.videoWidth) === 0 && Number(video.videoHeight) === 0;
    var frozen = frames >= 0 && lastFrames >= 0 && frames <= lastFrames && time > lastTime + 0.5;
    var audioAdvances = lastTime >= 0 && time > lastTime + 0.8;
    if (audioAdvances && (noPicture || frozen)) {
      badChecks++;
    } else {
      badChecks = 0;
    }
    lastFrames = frames;
    lastTime = time;
    if (badChecks < 4 || effective(state) === 2 || state.codec === "original") return;
    var contentUrl = (window.__xuperDesktopPlayback && window.__xuperDesktopPlayback.url) || "";
    if (contentUrl && contentUrl === autoTriedUrl) return;
    autoTriedUrl = contentUrl;
    badChecks = 0;
    showToast("Se escucha pero no se ve. Cambiando a Reproductor 2 (H.264).", 5200);
    apply({ player: 2, codec: "auto" }, { silent: true });
  }

  function bindVideo() {
    var video = document.getElementById("player-video");
    if (!video || video.__xpMonitorBound) return;
    video.__xpMonitorBound = true;
    video.addEventListener("loadstart", resetMonitor);
    video.addEventListener("emptied", resetMonitor);
  }

  function init() {
    state = read();
    applyToApp(state);
    updateUI();
    bind("xp-switch-p1", function () {
      apply({ player: 1, codec: state.codec === "h264" ? "auto" : state.codec });
    });
    bind("xp-switch-p2", function () {
      apply({ player: 2, codec: state.codec === "original" ? "auto" : state.codec });
    });
    bind("xp-switch-codec", cycleCodec);
    bind("xp-set-p1", function () {
      apply({ player: 1, codec: state.codec === "h264" ? "auto" : state.codec });
    });
    bind("xp-set-p2", function () {
      apply({ player: 2, codec: state.codec === "original" ? "auto" : state.codec });
    });
    bind("xp-set-codec", cycleCodec);
    bindVideo();
    if (monitorTimer) clearInterval(monitorTimer);
    monitorTimer = setInterval(monitor, 2000);
    pushPrefs(state, null);
    window.__xuperPlayer = {
      get: function () {
        return { player: state.player, codec: state.codec, effective: effective(state) };
      },
      set: function (p) {
        apply(p, { force: true });
      },
      transcode: function () {
        return effective(state) === 2;
      },
      refresh: updateUI
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
