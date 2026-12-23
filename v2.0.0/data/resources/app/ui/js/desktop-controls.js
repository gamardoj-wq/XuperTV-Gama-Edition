(function () {
  "use strict";
  /* One-time migration: ensure PC starts in Modo Fluido + 1080p (never 4K) */
  try {
    if (!localStorage.getItem("xuper_pc_defaults_smooth_1080_v1")) {
      localStorage.setItem("xuper_pc_defaults_smooth_1080_v1", "1");
      var gp = JSON.parse(localStorage.getItem("xuper_global_playback_v1") || "{}");
      gp.streamMode = "smooth";
      gp.quality = "1080";
      localStorage.setItem("xuper_global_playback_v1", JSON.stringify(gp));
      var lp = JSON.parse(localStorage.getItem("xuper_local_profile_v1") || "{}");
      if (lp && typeof lp === "object") {
        lp.playback = Object.assign({}, lp.playback || {}, { streamMode: "smooth", quality: "1080" });
        localStorage.setItem("xuper_local_profile_v1", JSON.stringify(lp));
      }
      if (window.X) {
        window.X.streamMode = "smooth";
        if (window.X.playback) {
          window.X.playback.streamMode = "smooth";
          window.X.playback.quality = "1080";
        }
      }
    }
  } catch (_) {}
  var api = window.xuperDesktopInfo || null;
  var overlay = document.getElementById("desktop-cast-overlay");
  var openButton = document.getElementById("desktop-cast-open");
  var closeButton = document.getElementById("desktop-cast-close");
  var refreshButton = document.getElementById("desktop-cast-refresh");
  var stopButton = document.getElementById("desktop-cast-stop");
  var fullButton = document.getElementById("desktop-fullscreen");
  var aspectButton = document.getElementById("desktop-aspect");
  var list = document.getElementById("desktop-cast-list");
  var status = document.getElementById("desktop-cast-status");
  var busy = false;

  function playerIsActive() {
    var player = document.getElementById("screen-player");
    return !!(player && player.classList.contains("is-active"));
  }
  function isTextEntry(target) {
    if (!target) return false;
    var tag = String(target.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
  }
  /* CRITICAL: Prevent app.js TV-remote global handlers (Backspace = BACK, arrows, Space)
     from firing when the user is typing or deleting inside any PC text input! */
  ["keydown", "keyup", "keypress"].forEach(function (evName) {
    window.addEventListener(evName, function (ev) {
      if (isTextEntry(ev.target) && ev.key !== "Escape") {
        ev.stopPropagation();
      }
    }, true);
  });
  function playback() {
    var value = window.__xuperDesktopPlayback;
    if (!value || !value.url) return null;
    if (Date.now() - Number(value.updatedAt || 0) > 8 * 60 * 60 * 1000) return null;
    return value;
  }
  function setStatus(message) {
    if (status) status.textContent = String(message || "");
  }
  function setBusy(value) {
    busy = !!value;
    if (refreshButton) refreshButton.disabled = busy;
    if (stopButton) stopButton.disabled = busy;
  }
  function clearList() {
    if (list) while (list.firstChild) list.removeChild(list.firstChild);
  }
  function emptyMessage(message) {
    clearList();
    var node = document.createElement("div");
    node.className = "desktop-cast-empty";
    node.textContent = message;
    list.appendChild(node);
  }
  function closeDialog() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
  }
  function openDialog() {
    if (!api || !overlay) {
      setStatus("La transmisión no está disponible en esta versión.");
      return;
    }
    if (!playerIsActive() || !playback()) {
      setStatus("Primero inicia un canal, película o capítulo de XuPer Tv Gama Edition 2.0.");
      return;
    }
    overlay.classList.add("is-open");
    if (closeButton && closeButton.focus) closeButton.focus();
    refreshDevices();
  }
  async function castTo(deviceId, deviceName) {
    var current = playback();
    if (!current) {
      setStatus("No hay una reproducción activa de XuPer Tv Gama Edition 2.0.");
      return;
    }
    setBusy(true);
    setStatus("Conectando con " + (deviceName || "el televisor") + "…");
    try {
      var result = await api.castToDlnaDevice({ deviceId: deviceId, playback: current });
      setStatus("Transmitiendo en " + (result.device || deviceName || "el televisor") + ". Puedes seguir usando la PC.");
    } catch (err) {
      setStatus((err && err.message) || "No se pudo iniciar la transmisión.");
    } finally {
      setBusy(false);
    }
  }
  async function refreshDevices() {
    if (!api || busy) return;
    setBusy(true);
    setStatus("Buscando televisores y reproductores DLNA/UPnP…");
    emptyMessage("Buscando dispositivos en la red local…");
    try {
      var devices = await api.discoverDlnaDevices();
      clearList();
      if (!devices || !devices.length) {
        emptyMessage("No se encontraron reproductores DLNA. Comprueba que el televisor esté encendido, en la misma red y que UPnP esté habilitado.");
        setStatus("Búsqueda terminada: no se encontraron dispositivos compatibles.");
        return;
      }
      devices.forEach(function (device) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "desktop-cast-device focusable";
        var copy = document.createElement("span");
        var name = document.createElement("span");
        name.className = "desktop-cast-device-name";
        name.textContent = device.name || "Televisor DLNA";
        var detail = document.createElement("span");
        detail.className = "desktop-cast-device-detail";
        detail.textContent = [device.manufacturer, device.model, device.address].filter(Boolean).join(" · ") || "DLNA / UPnP";
        copy.appendChild(name);
        copy.appendChild(detail);
        var action = document.createElement("span");
        action.className = "desktop-cast-device-action";
        action.textContent = "Transmitir";
        button.appendChild(copy);
        button.appendChild(action);
        button._activate = function () { castTo(device.id, device.name); };
        button.addEventListener("click", function () { castTo(device.id, device.name); });
        list.appendChild(button);
      });
      setStatus(devices.length + (devices.length === 1 ? " dispositivo compatible encontrado." : " dispositivos compatibles encontrados."));
    } catch (err) {
      emptyMessage("No se pudo explorar la red local.");
      setStatus((err && err.message) || "Error al buscar dispositivos DLNA.");
    } finally {
      setBusy(false);
    }
  }
  async function stopCasting() {
    if (!api || busy) return;
    setBusy(true);
    setStatus("Deteniendo la transmisión…");
    try {
      await api.stopDlnaCasting();
      setStatus("Transmisión detenida.");
    } catch (err) {
      setStatus((err && err.message) || "No se pudo detener la transmisión.");
    } finally {
      setBusy(false);
    }
  }
  var lastFsToggleAt = 0;
  var desktopFullscreen = false;
  function syncFullscreenUi(isFs) {
    desktopFullscreen = !!isFs;
    if (fullButton) fullButton.textContent = desktopFullscreen ? "✕ Salir pantalla completa" : "⛶ Pantalla completa";
    var sp = document.getElementById("screen-player");
    if (sp) sp.classList.toggle("is-fullscreen", desktopFullscreen);
  }
  async function toggleFullscreen(ev) {
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    var now = Date.now();
    if (now - lastFsToggleAt < 300) return;
    lastFsToggleAt = now;
    try {
      var isFs = false;
      if (api && typeof api.toggleFullscreen === "function") {
        isFs = !!(await api.toggleFullscreen());
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        isFs = false;
      } else {
        await document.documentElement.requestFullscreen();
        isFs = true;
      }
      syncFullscreenUi(isFs);
    } catch (err) {
      setStatus("No se pudo cambiar a pantalla completa.");
    }
  }
  /* El botón «Salir» del reproductor debe responder también en pantalla
     completa: antes enviaba Escape a window, pero la app escucha en document,
     así que no hacía nada. Ahora sale de pantalla completa y repite Escape
     hasta abandonar el reproductor (cerrando capas abiertas si hace falta). */
  function leavePlayer(ev) {
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    var pressed = 0;
    function pressEscape() {
      if (pressed >= 4) return;
      var screen = window.X && window.X.screen;
      if (screen && screen !== "player") return;
      pressed++;
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      setTimeout(pressEscape, 380);
    }
    try {
      if (api && typeof api.getFullscreenState === "function") {
        api.getFullscreenState().then(function (on) {
          if (!on || typeof api.toggleFullscreen !== "function") return;
          return api.toggleFullscreen().then(function (now) { syncFullscreenUi(now); });
        }).catch(function () {}).then(pressEscape);
        return;
      }
    } catch (_) {}
    pressEscape();
  }
  var aspectModes = [
    { key: "cover", label: "Pantalla completa" },
    { key: "contain", label: "Normal" },
    { key: "16-9", label: "Estirar 16:9" },
    { key: "4-3", label: "4:3" }
  ];
  function readAspectIndex() {
    try {
      var stored = JSON.parse(localStorage.getItem("xuper_global_playback_v1") || "{}");
      var index = Number(stored.screen);
      return index >= 0 && index < aspectModes.length ? index : 0;
    } catch (_) { return 0; }
  }
  var aspectIndex = readAspectIndex();
  var aspectMenu = null;
  var aspectWrap = null;
  function updateAspectButton() {
    if (!aspectButton) return;
    var label = aspectModes[aspectIndex].label;
    aspectButton.textContent = "▣ Formato: " + label;
    aspectButton.title = "Formato actual: " + label + ". Clic para elegir otro.";
    if (aspectMenu) {
      var opts = aspectMenu.querySelectorAll(".desktop-aspect-opt");
      for (var i = 0; i < opts.length; i++) opts[i].classList.toggle("is-active", Number(opts[i].getAttribute("data-aspect")) === aspectIndex);
    }
  }
  function applyAspect(index) {
    index = Math.max(0, Math.min(aspectModes.length - 1, Number(index) || 0));
    aspectIndex = index;
    var key = aspectModes[index].key;
    try {
      if (typeof window.__xuperSetAspect === "function") {
        window.__xuperSetAspect(key, true);
      } else {
        var videoEl = document.getElementById("player-video");
        if (videoEl) {
          videoEl.classList.remove("aspect-cover", "aspect-contain", "aspect-16-9", "aspect-4-3");
          videoEl.classList.add("aspect-" + key);
        }
        window.dispatchEvent(new CustomEvent("xuper-pc-aspect-change", { detail: key }));
      }
    } catch (_) {}
    updateAspectButton();
  }
  function closeAspectMenu(ev) {
    if (ev && ev.target && aspectWrap && aspectWrap.contains(ev.target)) return;
    if (aspectMenu) aspectMenu.classList.remove("is-open");
  }
  function buildAspectMenu() {
    if (aspectMenu || !aspectButton || !aspectButton.parentNode) return aspectMenu;
    var wrap = document.createElement("div");
    wrap.className = "desktop-aspect-wrap";
    aspectButton.parentNode.insertBefore(wrap, aspectButton);
    wrap.appendChild(aspectButton);
    aspectWrap = wrap;
    var menu = document.createElement("div");
    menu.className = "desktop-aspect-menu";
    aspectModes.forEach(function (mode, idx) {
      var opt = document.createElement("button");
      opt.type = "button";
      opt.className = "desktop-aspect-opt";
      opt.setAttribute("data-aspect", String(idx));
      opt.textContent = mode.label;
      opt.addEventListener("click", function (ev) {
        ev.stopPropagation();
        applyAspect(idx);
        closeAspectMenu();
      });
      menu.appendChild(opt);
    });
    wrap.appendChild(menu);
    aspectMenu = menu;
    updateAspectButton();
    return menu;
  }
  function toggleAspectMenu(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var menu = buildAspectMenu();
    if (!menu) return;
    menu.classList.toggle("is-open");
  }
  if (aspectButton) {
    aspectButton._activate = toggleAspectMenu;
    aspectButton.addEventListener("click", toggleAspectMenu);
    updateAspectButton();
    document.addEventListener("click", closeAspectMenu);
  }
  window.addEventListener("xuper-pc-aspect-sync", function (event) {
    var index = aspectModes.map(function (item) { return item.key; }).indexOf(event && event.detail);
    if (index >= 0) {
      aspectIndex = index;
      updateAspectButton();
    }
  });

  if (openButton) { openButton._activate = openDialog; openButton.addEventListener("click", openDialog); }
  if (closeButton) { closeButton._activate = closeDialog; closeButton.addEventListener("click", closeDialog); }
  if (refreshButton) { refreshButton._activate = refreshDevices; refreshButton.addEventListener("click", refreshDevices); }
  if (stopButton) { stopButton._activate = stopCasting; stopButton.addEventListener("click", stopCasting); }
  if (fullButton) { fullButton._activate = toggleFullscreen; fullButton.addEventListener("click", toggleFullscreen); }
  /* F11 lo gestiona el proceso principal: sincroniza el estado al cambiar el tamaño. */
  window.addEventListener("resize", function () {
    if (api && typeof api.getFullscreenState === "function") {
      api.getFullscreenState().then(syncFullscreenUi).catch(function () {});
    }
  });

  /* =========================================================================
     PC MOUSE PLAYER BAR (Seek, Play/Pause, -10s/+10s, Volume, HD Quality)
     ========================================================================= */
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return "00:00:00";
    var s = Math.floor(sec);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return pad(h) + ":" + pad(m) + ":" + pad(r);
  }

  function mountDesktopPlayerBar() {
    var screenPlayer = document.getElementById("screen-player");
    var video = document.getElementById("player-video");
    var vodBar = document.getElementById("player-vod-infobar");
    var liveBar = document.getElementById("player-infobar");
    var track = document.getElementById("vod-seekbar");
    var bufferedEl = document.getElementById("vod-seek-buffered");
    var playedEl = document.getElementById("vod-seek-progress");
    var thumbEl = document.getElementById("vod-seek-thumb");
    var curTimeEl = document.getElementById("vod-time-current");
    var totTimeEl = document.getElementById("vod-time-total");
    var bottomRow = vodBar && vodBar.querySelector(".vod-bottom-row");
    var topTools = screenPlayer && screenPlayer.querySelector(".desktop-player-tools");
    if (!screenPlayer || !video || !vodBar || !track || !bottomRow || document.getElementById("dpb-native-controls")) return;

    var hoverTimeEl = document.createElement("div");
    hoverTimeEl.id = "dpb-hover-time";
    hoverTimeEl.className = "dpb-hover-time";
    hoverTimeEl.textContent = "00:00:00";
    track.appendChild(hoverTimeEl);

    var oldTips = bottomRow.querySelector(".vod-infobar-tips");
    if (oldTips) oldTips.style.display = "none";

    var controls = document.createElement("div");
    controls.id = "dpb-native-controls";
    controls.className = "dpb-native-controls";
    controls.innerHTML =
      '<button type="button" class="dpb-btn dpb-exit" id="dpb-exit" title="Volver (Esc)">← Salir</button>' +
      '<button type="button" class="dpb-btn" id="dpb-back" title="Retroceder 10s (←)">↺ -10s</button>' +
      '<button type="button" class="dpb-btn dpb-play" id="dpb-play" title="Pausa / Reproducir (Espacio)">❚❚</button>' +
      '<button type="button" class="dpb-btn" id="dpb-fwd" title="Adelantar 10s (→)">+10s ↻</button>' +
      '<button type="button" class="dpb-btn dpb-subs" id="dpb-subs" title="Subtítulos en español (CC)">CC Español</button>' +
      '<div class="dpb-speed-wrap" id="dpb-audio-wrap">' +
        '<button type="button" class="dpb-btn dpb-audio" id="dpb-audio" title="Pista de audio / idioma">🎧 Idioma ▾</button>' +
        '<div class="dpb-speed-menu" id="dpb-audio-menu"></div>' +
      '</div>' +
      '<div class="dpb-speed-wrap" id="dpb-sub-wrap">' +
        '<button type="button" class="dpb-btn dpb-sublang" id="dpb-sublang" title="Subtítulos del vídeo">💬 Subs ▾</button>' +
        '<div class="dpb-speed-menu" id="dpb-sub-menu"></div>' +
      '</div>' +
      '<button type="button" class="dpb-btn" id="dpb-eq" title="Ecualizador en vivo">🎚 EQ</button>' +
      '<div class="dpb-speed-wrap" id="dpb-speed-wrap">' +
        '<button type="button" class="dpb-btn dpb-speed" id="dpb-speed" title="Elegir velocidad de reproducción ([ / ])">⚡ 1× ▾</button>' +
        '<div class="dpb-speed-menu" id="dpb-speed-menu">' +
          '<button type="button" class="dpb-speed-opt" data-rate="0.75">0.75×</button>' +
          '<button type="button" class="dpb-speed-opt is-active" data-rate="1">1× (Normal)</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="1.25">1.25×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="1.5">1.5×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="1.75">1.75×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="2">2×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="2.5">2.5×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="3">3×</button>' +
          '<button type="button" class="dpb-speed-opt" data-rate="4">4×</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="dpb-btn dpb-quality" id="dpb-quality" title="Cambiar calidad de video">HD</button>' +
      '<button type="button" class="dpb-btn dpb-mute" id="dpb-mute" title="Silenciar (M)">🔊</button>' +
      '<input type="range" class="dpb-vol" id="dpb-vol" min="0" max="100" value="100" aria-label="Volumen">';
    bottomRow.appendChild(controls);

    if (topTools && !document.getElementById("dpb-live-exit")) {
      var liveExit = document.createElement("button");
      liveExit.type = "button";
      liveExit.id = "dpb-live-exit";
      liveExit.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveExit.textContent = "← Salir";
      liveExit.title = "Volver (Esc)";
      liveExit.addEventListener("click", leavePlayer);
      var optionsBtn = document.createElement("button");
      optionsBtn.type = "button";
      optionsBtn.id = "dpb-player-options";
      optionsBtn.className = "desktop-tool-button desktop-tool-secondary";
      optionsBtn.textContent = "⚙ Opciones";
      optionsBtn.title = "Menú del reproductor (equivale a la tecla Menú)";
      optionsBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (window.__xuper && typeof window.__xuper.key === "function") window.__xuper.key(93);
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "ContextMenu", keyCode: 93, which: 93, bubbles: true }));
      });
      var liveQual = document.createElement("button");
      liveQual.type = "button";
      liveQual.id = "dpb-live-quality";
      liveQual.className = "desktop-tool-button dpb-quality dpb-live-only";
      liveQual.textContent = "HD";
      var liveMute = document.createElement("button");
      liveMute.type = "button";
      liveMute.id = "dpb-live-mute";
      liveMute.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveMute.textContent = "🔊";
      liveMute.title = "Silenciar (M)";
      liveMute.addEventListener("click", function (ev) {
        ev.stopPropagation();
        video.muted = !video.muted;
        updateBarState();
      });
      var liveSubs = document.createElement("button");
      liveSubs.id = "dpb-live-subs";
      liveSubs.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveSubs.textContent = "CC";
      liveSubs.title = "Subtítulos (S)";
      var liveAudio = document.createElement("button");
      liveAudio.id = "dpb-live-audio";
      liveAudio.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveAudio.textContent = "Audio";
      liveAudio.title = "Pista de audio (A)";
      var liveRec = document.createElement("button");
      liveRec.id = "dpb-live-rec";
      liveRec.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveRec.textContent = "⏺ Grabar";
      liveRec.title = "Grabar el canal que estás viendo";
      var liveEq = document.createElement("button");
      liveEq.id = "dpb-live-eq";
      liveEq.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveEq.textContent = "🎚 EQ";
      liveEq.title = "Ecualizador en vivo";
      function liveHls() { return window.__xuperHls || null; }
      function cycleLiveSubs() {
        var h = liveHls();
        var tracks = (h && h.subtitleTracks) ? h.subtitleTracks : [];
        if (tracks.length) {
          /* Prioriza español latino/España, después inglés y luego el resto. */
          function langRank(t) {
            var s = String((t && (t.lang || t.name)) || "").toLowerCase();
            if (/latino|latam|419/.test(s)) return 0;
            if (/^es/.test(s)) return 1;
            if (/^en/.test(s)) return 2;
            return 3;
          }
          var order = tracks.map(function (t, idx) { return { idx: idx, t: t }; }).sort(function (a, b) { return langRank(a.t) - langRank(b.t) || a.idx - b.idx; });
          var pos = -1;
          for (var i = 0; i < order.length; i++) if (order[i].idx === h.subtitleTrack) pos = i;
          var next = pos + 1 >= order.length ? -1 : order[pos + 1].idx;
          try { h.subtitleTrack = next; } catch (_) {}
          if (next < 0) {
            liveSubs.textContent = "CC";
          } else {
            var tr = tracks[next] || {};
            var code = String(tr.lang || tr.name || "").toLowerCase();
            liveSubs.textContent = "CC " + (/latino|latam|419/.test(code) ? "ES-LAT" : String(tr.lang || tr.name || "").toUpperCase().slice(0, 3));
          }
          return;
        }
        var native = video.textTracks;
        if (native && native.length) {
          var anyOn = false;
          for (var i2 = 0; i2 < native.length; i2++) if (native[i2].mode === "showing") anyOn = true;
          for (var j = 0; j < native.length; j++) native[j].mode = !anyOn && j === 0 ? "showing" : "disabled";
          liveSubs.textContent = anyOn ? "CC" : "CC ON";
          return;
        }
        liveSubs.textContent = "CC —";
      }
      var svcUrl = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
      var liveAudioInfo = { src: "", tracks: [], busy: false };
      function liveTranscoding() {
        try {
          if (window.__xuperPlayer && typeof window.__xuperPlayer.transcode === "function") return !!window.__xuperPlayer.transcode();
          if (window.X && Number(window.X.streamPlayer) === 2) return true;
        } catch (_) {}
        try {
          var pref = JSON.parse(window.localStorage.getItem("xuper_player_prefs_v1") || "null");
          if (pref) {
            var codec = String(pref.codec || "auto").toLowerCase();
            if (codec === "h264") return true;
            if (codec === "original") return false;
            return Number(pref.player) === 2;
          }
        } catch (_) {}
        return !!(window.X && window.X.streamMode === "smooth");
      }
      function liveTsInfo() {
        if (!liveTranscoding()) return null;
        var s = String(video.__xuperLiveTsUrl || video.currentSrc || video.getAttribute("src") || "");
        var m = /\/liveTs\?([^#]+)/i.exec(s);
        if (!m) return null;
        var q = {};
        m[1].split("&").forEach(function (pair) {
          var i = pair.indexOf("=");
          if (i < 0) return;
          try { q[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1)); } catch (_) {}
        });
        if (!q.src) return null;
        return { src: q.src, alt: q.alt || "", audio: Number(q.audio || 0) || 0, sid: q.sid || "", base: s.split("?")[0] };
      }
      function setLiveAudioLabel(lang) {
        liveAudio.textContent = lang ? "Audio " + String(lang).toUpperCase().slice(0, 5) : "Audio";
      }
      function switchLiveAudio(info, index) {
        var url = info.base + "?src=" + encodeURIComponent(info.src) +
          (info.alt ? "&alt=" + encodeURIComponent(info.alt) : "") +
          (info.sid ? "&sid=" + encodeURIComponent(info.sid) : "") +
          "&audio=" + index;
        if (window.XuperDesktopMedia) window.XuperDesktopMedia.load(video, url, { isLive: true, mime: "video/mp2t" });
        var tr = liveAudioInfo.tracks[index] || {};
        setLiveAudioLabel(audioLangLabel(tr.lang));
      }
      function cycleLiveAudio() {
        var h = liveHls();
        var hlsTracks = (h && h.audioTracks) ? h.audioTracks : [];
        if (hlsTracks.length >= 2) {
          var cur = typeof h.audioTrack === "number" ? h.audioTrack : 0;
          var nextHls = (cur + 1) % hlsTracks.length;
          try { h.audioTrack = nextHls; } catch (_) {}
          setLiveAudioLabel(hlsTracks[nextHls].lang || hlsTracks[nextHls].name);
          return;
        }
        var info = liveTsInfo();
        if (!info) {
          setLiveAudioLabel(hlsTracks.length ? hlsTracks[0].lang : "");
          if (!hlsTracks.length) liveAudio.textContent = "Audio —";
          return;
        }
        if (liveAudioInfo.src !== info.src || !liveAudioInfo.tracks.length) {
          if (liveAudioInfo.busy) return;
          liveAudioInfo = { src: info.src, tracks: [], busy: true };
          liveAudio.textContent = "Audio…";
          fetch(svcUrl + "/liveTracks?q=" + encodeURIComponent(JSON.stringify({ sid: info.sid })))
            .then(function (r) { return r.json(); })
            .then(function (data) {
              liveAudioInfo.busy = false;
              liveAudioInfo.tracks = (data && data.tracks) || [];
              if (liveAudioInfo.tracks.length < 2) {
                setLiveAudioLabel(liveAudioInfo.tracks.length ? liveAudioInfo.tracks[0].lang : "");
                if (!liveAudioInfo.tracks.length) liveAudio.textContent = "Audio —";
                return;
              }
              switchLiveAudio(info, 1);
            })
            .catch(function () { liveAudioInfo.busy = false; liveAudio.textContent = "Audio —"; });
          return;
        }
        switchLiveAudio(info, (info.audio + 1) % liveAudioInfo.tracks.length);
      }
      liveSubs.addEventListener("click", function (ev) { ev.stopPropagation(); cycleLiveSubs(); });
      liveAudio.addEventListener("click", function (ev) { ev.stopPropagation(); cycleLiveAudio(); });
      var recTimer = null;
      var recStart = 0;
      var recCheck = 0;
      var recBusy = false;
      var recNoticeTimer = null;
      function fmtRec(sec) {
        sec = Math.max(0, Math.floor(sec));
        var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
        return (h ? h + ":" : "") + (h && m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
      }
      function currentChannelName() {
        try {
          var ch = window.X && window.X.channels && window.X.channels[window.X.channel];
          var name = ch && (ch.name || ch.title);
          if (!name) { var el = document.querySelector(".live-channel"); name = el && el.textContent; }
          return String(name || "canal").trim();
        } catch (_) { return "canal"; }
      }
      function recNotice(msg, ms) {
        var el = document.getElementById("xp-player-toast");
        if (!el) { if (msg) playerToast(msg); return; }
        el.textContent = msg || "";
        el.classList.toggle("is-visible", !!msg);
        if (recNoticeTimer) clearTimeout(recNoticeTimer);
        if (msg) {
          recNoticeTimer = setTimeout(function () {
            if (el.textContent === msg) { el.textContent = ""; el.classList.remove("is-visible"); }
            recNoticeTimer = null;
          }, ms || 4500);
        }
      }
      function setRecUi(active, seconds) {
        liveRec.classList.toggle("is-active", !!active);
        liveRec.textContent = active ? "⏹ " + fmtRec(seconds) : "⏺ Grabar";
      }
      function stopRecTimer() {
        if (recTimer) { clearInterval(recTimer); recTimer = null; }
      }
      function startRecTimer(fromSeconds) {
        stopRecTimer();
        recStart = Date.now() - Math.max(0, Number(fromSeconds) || 0) * 1000;
        recCheck = 0;
        setRecUi(true, (Date.now() - recStart) / 1000);
        recTimer = setInterval(function () {
          setRecUi(true, (Date.now() - recStart) / 1000);
          if (++recCheck % 5 === 0) refreshRecStatus();
        }, 1000);
      }
      function refreshRecStatus() {
        fetch(svcUrl + "/recordStatus").then(function (r) { return r.json(); }).then(function (d) {
          if (!d || !d.active) { stopRecTimer(); setRecUi(false, 0); }
        }).catch(function () {});
      }
      function syncRecStatus() {
        fetch(svcUrl + "/recordStatus").then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.active) { if (!recTimer) startRecTimer(d.seconds); }
          else { stopRecTimer(); setRecUi(false, 0); }
        }).catch(function () {});
      }
      function recPlayerReady() {
        return !!(video && liveTsInfo() && video.readyState >= 2 && Number(video.videoWidth) > 0 && !video.paused);
      }
      function activatePlayer2ForRecording() {
        try {
          if (window.__xuperPlayer && typeof window.__xuperPlayer.transcode === "function" && window.__xuperPlayer.transcode()) return false;
        } catch (_) {}
        /* Evita que una URL /liveTs antigua (de una sesión previa en Reproductor 2)
           haga creer que el canal actual ya está listo para grabar. */
        try { if (video) video.__xuperLiveTsUrl = ""; } catch (_) {}
        if (window.__xuperPlayer && typeof window.__xuperPlayer.set === "function") {
          try { window.__xuperPlayer.set({ player: 2, codec: "auto" }); return true; } catch (_) {}
        }
        try {
          window.localStorage.setItem("xuper_player_prefs_v1", JSON.stringify({ player: 2, codec: "auto" }));
          if (window.X) { window.X.streamMode = "smooth"; window.X.streamPlayer = 2; window.X.streamCodec = "auto"; }
          if (window.__xuperRestartLive) window.__xuperRestartLive();
          return true;
        } catch (_) {}
        return false;
      }
      function waitForRecordStream(done) {
        var startedAt = Date.now();
        var seqBefore = Number(video && video.__xuperLoadSeq) || 0;
        var restarted = false;
        function poll() {
          if (recPlayerReady()) { done(true); return; }
          var elapsed = Date.now() - startedAt;
          var seqNow = Number(video && video.__xuperLoadSeq) || 0;
          if (!restarted && elapsed > 2600 && (!liveTsInfo() || seqNow === seqBefore)) {
            restarted = true;
            try { if (window.__xuperRestartLive) window.__xuperRestartLive(); } catch (_) {}
          }
          if (elapsed > 20000) { done(false); return; }
          setTimeout(poll, 250);
        }
        setTimeout(poll, 250);
      }
      var recordDialog = null;
      function setRecMsg(msg) {
        if (!recordDialog) return;
        var el = recordDialog.querySelector("#xp-rec-msg");
        if (el) el.textContent = msg || "";
      }
      function updateRecordDialogNote() {
        if (!recordDialog) return;
        var note = recordDialog.querySelector("#xp-rec-note");
        if (!note) return;
        var ready = recPlayerReady();
        var noteText = ready ? "" : "Al iniciar se activará automáticamente el Reproductor 2 (H.264) para poder grabar.";
        note.textContent = noteText;
        note.style.display = noteText ? "block" : "none";
      }
      function openRecordDialog() {
        if (!recordDialog) {
          var ov = document.createElement("div");
          ov.className = "xp-rec-overlay";
          ov.innerHTML =
            '<div class="xp-rec-box" role="dialog" aria-label="Opciones de grabación">' +
              '<div class="xp-rec-title">Grabar canal</div>' +
              '<label class="xp-rec-row"><span>Resolución</span><select id="xp-rec-resolution">' +
                '<option value="original">Original</option><option value="1080">Hasta 1080p</option><option value="720">Hasta 720p</option><option value="480">Hasta 480p</option><option value="360">Hasta 360p</option>' +
              '</select></label>' +
              '<label class="xp-rec-row"><span>FPS</span><select id="xp-rec-fps">' +
                '<option value="original">Original</option><option value="60">60</option><option value="30">30</option><option value="25">25</option>' +
              '</select></label>' +
              '<label class="xp-rec-row"><span>Carpeta</span>' +
                '<div class="xp-rec-dir"><input id="xp-rec-dir" type="text" placeholder="Carpeta predeterminada de grabaciones"><button type="button" id="xp-rec-browse">Elegir…</button></div>' +
              '</label>' +
              '<label class="xp-rec-row"><span>Duración</span><select id="xp-rec-duration">' +
                '<option value="0">Hasta detener</option><option value="15">15 minutos</option><option value="30">30 minutos</option><option value="60">60 minutos</option><option value="120">120 minutos</option>' +
              '</select></label>' +
              '<div class="xp-rec-row"><span>Formato</span><strong>MP4</strong></div>' +
              '<div class="xp-rec-actions"><button type="button" id="xp-rec-cancel">Cancelar</button><button type="button" id="xp-rec-start">Iniciar grabación</button></div>' +
              '<div class="xp-rec-note" id="xp-rec-note" style="display:none"></div>' +
              '<div class="xp-rec-msg" id="xp-rec-msg"></div>' +
            '</div>';
          document.getElementById("app").appendChild(ov);
          recordDialog = ov;
          ov.addEventListener("click", function (ev) { if (ev.target === ov) ov.classList.remove("is-open"); });
          ov.querySelector("#xp-rec-cancel").addEventListener("click", function () { if (!recBusy) ov.classList.remove("is-open"); });
          ov.querySelector("#xp-rec-browse").addEventListener("click", function () {
            if (!api || typeof api.chooseDirectory !== "function") return;
            api.chooseDirectory().then(function (dir) { if (dir) ov.querySelector("#xp-rec-dir").value = dir; }).catch(function () {});
          });
          ov.querySelector("#xp-rec-start").addEventListener("click", function () {
            if (recBusy) return;
            if (recTimer) { ov.classList.remove("is-open"); return; }
            var startBtn = ov.querySelector("#xp-rec-start");
            var payload = {
              name: currentChannelName(),
              resolution: ov.querySelector("#xp-rec-resolution").value,
              fps: ov.querySelector("#xp-rec-fps").value,
              dir: String(ov.querySelector("#xp-rec-dir").value || "").trim(),
              durationMin: Number(ov.querySelector("#xp-rec-duration").value) || 0
            };
            function beginRecording() {
              setRecMsg("Iniciando grabación…");
              fetch(svcUrl + "/recordStart?q=" + encodeURIComponent(JSON.stringify(payload))).then(function (r) { return r.json(); }).then(function (d) {
                recBusy = false;
                if (startBtn) startBtn.disabled = false;
                if (!d || !d.ok) { setRecMsg((d && d.errorText) || "No se pudo iniciar la grabación."); return; }
                ov.classList.remove("is-open");
                setRecMsg("");
                startRecTimer(0);
                recNotice("Grabando en " + d.file + " · MP4", 5200);
              }).catch(function () {
                recBusy = false;
                if (startBtn) startBtn.disabled = false;
                setRecMsg("No se pudo iniciar la grabación.");
              });
            }
            recBusy = true;
            if (startBtn) startBtn.disabled = true;
            if (recPlayerReady()) { beginRecording(); return; }
            if (liveTsInfo() && video && video.readyState >= 2 && Number(video.videoWidth) > 0) {
              /* El stream ya es liveTs (Reproductor 2) pero aún no está reproduciendo: esperar sin reiniciar. */
              setRecMsg("Esperando a que el canal esté listo…");
            } else {
              setRecMsg("Activando Reproductor 2 (H.264)…");
              activatePlayer2ForRecording();
            }
            waitForRecordStream(function (ok) {
              if (!ok) {
                recBusy = false;
                if (startBtn) startBtn.disabled = false;
                setRecMsg("No se pudo activar la señal para grabar. Comprueba que el canal se esté viendo e inténtalo de nuevo.");
                return;
              }
              beginRecording();
            });
          });
        }
        updateRecordDialogNote();
        setRecMsg("");
        recordDialog.classList.add("is-open");
        syncRecStatus();
      }
      liveRec.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (recBusy) return;
        if (recTimer) {
          recBusy = true;
          fetch(svcUrl + "/recordStop").then(function (r) { return r.json(); }).then(function (d) {
            recBusy = false;
            stopRecTimer();
            setRecUi(false, 0);
            if (d && d.file) recNotice("Grabación guardada: " + d.file, 6000);
          }).catch(function () { recBusy = false; stopRecTimer(); setRecUi(false, 0); });
          return;
        }
        openRecordDialog();
      });
      liveEq.addEventListener("click", function (ev) { toggleEqPanel(ev); });
      var liveFav = document.createElement("button");
      liveFav.id = "dpb-live-fav";
      liveFav.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveFav.textContent = "★ Favoritos";
      liveFav.title = "Mostrar solo canales favoritos";
      liveFav.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var target = document.querySelector("#player-channels .pc-btn-fav");
        if (target && target._activate) target._activate();
        var on = target && target.classList.contains("is-active");
        liveFav.textContent = on ? "★ Favoritos ✓" : "★ Favoritos";
        liveFav.classList.toggle("is-active", !!on);
      });
      var liveAll = document.createElement("button");
      liveAll.id = "dpb-live-all";
      liveAll.className = "desktop-tool-button desktop-tool-secondary dpb-live-only";
      liveAll.textContent = "☰ Todos";
      liveAll.title = "Mostrar todos los canales";
      liveAll.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var target = document.querySelector("#player-channels .pc-btn-all");
        if (target && target._activate) target._activate();
        liveFav.textContent = "★ Favoritos";
        liveFav.classList.remove("is-active");
      });
      topTools.insertBefore(liveAll, topTools.firstChild);
      topTools.insertBefore(liveFav, topTools.firstChild);
      topTools.insertBefore(liveMute, topTools.firstChild);
      topTools.insertBefore(liveRec, topTools.firstChild);
      topTools.insertBefore(liveEq, topTools.firstChild);
      topTools.insertBefore(liveAudio, topTools.firstChild);
      topTools.insertBefore(liveSubs, topTools.firstChild);
      topTools.insertBefore(liveQual, topTools.firstChild);
      topTools.insertBefore(optionsBtn, topTools.firstChild);
      topTools.insertBefore(liveExit, topTools.firstChild);
    }

    var exitBtn = document.getElementById("dpb-exit");
    var backBtn = document.getElementById("dpb-back");
    var playBtn = document.getElementById("dpb-play");
    var fwdBtn = document.getElementById("dpb-fwd");
    var subsBtn = document.getElementById("dpb-subs");
    var speedBtn = document.getElementById("dpb-speed");
    var speedMenu = document.getElementById("dpb-speed-menu");
    var qualityBtn = document.getElementById("dpb-quality");
    var liveQualityBtn = document.getElementById("dpb-live-quality");
    var liveMuteBtn = document.getElementById("dpb-live-mute");
    var muteBtn = document.getElementById("dpb-mute");
    var volRange = document.getElementById("dpb-vol");
    var speeds = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
    var speedIdx = 1;

    function applySpeed(idx) {
      speedIdx = ((idx % speeds.length) + speeds.length) % speeds.length;
      var r = speeds[speedIdx];
      try { video.preservesPitch = true; video.playbackRate = r; } catch (_) {}
      if (speedBtn) speedBtn.textContent = "⚡ " + r + "× ▾";
      if (speedMenu) {
        var opts = speedMenu.querySelectorAll(".dpb-speed-opt");
        for (var i = 0; i < opts.length; i++) {
          opts[i].classList.toggle("is-active", Number(opts[i].getAttribute("data-rate")) === r);
        }
      }
    }
    if (speedBtn && speedMenu) {
      speedBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        speedMenu.classList.toggle("is-open");
        showBar();
      });
      speedMenu.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var opt = ev.target && ev.target.closest && ev.target.closest(".dpb-speed-opt");
        if (!opt) return;
        var rate = Number(opt.getAttribute("data-rate"));
        var found = speeds.indexOf(rate);
        if (found >= 0) applySpeed(found);
        speedMenu.classList.remove("is-open");
        showBar();
      });
      document.addEventListener("click", function () {
        speedMenu.classList.remove("is-open");
      });
    }

    var audioBtn = document.getElementById("dpb-audio");
    var audioMenu = document.getElementById("dpb-audio-menu");
    var audioTracks = [];
    var audioFetchTimer = null;
    function relaySession() {
      var candidates = [video.__xuperSourceUrl, video.currentSrc, video.getAttribute("src")];
      for (var c = 0; c < candidates.length; c++) {
        var m = /127\.0\.0\.1:8795\/(?:s|t)\/([0-9a-f]+)/i.exec(String(candidates[c] || ""));
        if (m) return { id: m[1], src: String(candidates[c]) };
      }
      return null;
    }
    function audioLangLabel(code) {
      var c = String(code || "").toLowerCase();
      if (!c || c === "und") return "Original";
      if (/^(es|spa|esp)/.test(c)) return "Español";
      if (/^(en|eng|ing)/.test(c)) return "Inglés";
      if (/^(pt|por|bra)/.test(c)) return "Portugués";
      if (/^(fr|fra|fre|franc)/.test(c)) return "Francés";
      if (/^(it|ita)/.test(c)) return "Italiano";
      if (/^(de|deu|ger)/.test(c)) return "Alemán";
      if (/^(ja|jpn|jap)/.test(c)) return "Japonés";
      if (/^(ko|kor)/.test(c)) return "Coreano";
      if (/^(zh|chi|zho)/.test(c)) return "Chino";
      if (/^(ar|ara)/.test(c)) return "Árabe";
      if (/^(ru|rus)/.test(c)) return "Ruso";
      if (/^(hi|hin)/.test(c)) return "Hindi";
      return c.charAt(0).toUpperCase() + c.slice(1, 3);
    }
    function currentAudioIndex() {
      var m = /[?&]a=(\d+)/.exec(String(video.currentSrc || video.getAttribute("src") || ""));
      return m ? Number(m[1]) : 0;
    }
    function renderAudioMenu() {
      if (!audioMenu) return;
      audioMenu.innerHTML = "";
      if (!audioTracks.length) {
        var empty = document.createElement("div");
        empty.className = "dpb-speed-opt";
        empty.textContent = relaySession() ? "Detectando pistas…" : "Usa el Reproductor 2 (H.264) para cambiar idioma";
        audioMenu.appendChild(empty);
        return;
      }
      var cur = currentAudioIndex();
      for (var i = 0; i < audioTracks.length; i++) {
        (function (tr) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "dpb-speed-opt" + (tr.index === cur ? " is-active" : "");
          b.textContent = audioLangLabel(tr.lang) + (tr.channels ? " · " + tr.channels : "");
          b.title = [tr.lang, tr.codec, tr.channels].filter(Boolean).join(" · ");
          b.addEventListener("click", function (ev) {
            ev.stopPropagation();
            switchAudio(tr.index);
          });
          audioMenu.appendChild(b);
        })(audioTracks[i]);
      }
    }
    function fetchAudioTracks(tries) {
      var sess = relaySession();
      if (!sess) {
        audioTracks = [];
        renderAudioMenu();
        if (audioBtn) audioBtn.textContent = "🎧 Idioma ▾";
        return;
      }
      if (audioFetchTimer) { clearTimeout(audioFetchTimer); audioFetchTimer = null; }
      fetch("http://127.0.0.1:8795/tracks/" + sess.id).then(function (r) { return r.json(); }).then(function (data) {
        audioTracks = (data && data.tracks) || [];
        if (!audioTracks.length && tries < 10) {
          audioFetchTimer = setTimeout(function () { fetchAudioTracks(tries + 1); }, 1200);
          return;
        }
        renderAudioMenu();
        var tr = audioTracks[currentAudioIndex()] || audioTracks[0];
        if (audioBtn) audioBtn.textContent = tr ? "🎧 " + audioLangLabel(tr.lang) + " ▾" : "🎧 Idioma ▾";
      }).catch(function () {
        audioTracks = [];
        renderAudioMenu();
      });
    }
    function switchAudio(index) {
      if (audioMenu) audioMenu.classList.remove("is-open");
      var tr = audioTracks[index] || {};
      var sess = relaySession();
      if (sess && typeof window.__xuperSetRelayState === "function" && window.XuperDesktopMedia) {
        var base = sess.src.split("?")[0];
        var at = Math.max(0, Math.floor(Number(video.currentTime) || 0));
        window.__xuperSetRelayState(base, at);
        window.XuperDesktopMedia.load(video, base + "?start=" + at + "&a=" + index, { isLive: false });
        if (audioBtn) audioBtn.textContent = "🎧 " + audioLangLabel(tr.lang) + " ▾";
        return;
      }
      if (typeof window.__xuperSetAudio === "function") {
        window.__xuperSetAudio(index);
        if (audioBtn) audioBtn.textContent = "🎧 " + audioLangLabel(tr.lang) + " ▾";
        return;
      }
      var sess = relaySession();
      if (!sess) return;
      var base = sess.src.split("?")[0];
      var cur = Math.max(0, Math.floor(Number(video.currentTime) || 0));
      var url = base + "?start=" + cur + "&a=" + index;
      if (window.XuperDesktopMedia) window.XuperDesktopMedia.load(video, url, { isLive: false });
      else { video.src = url; video.play().catch(function () {}); }
    }
    if (audioBtn && audioMenu) {
      audioBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var open = audioMenu.classList.contains("is-open");
        audioMenu.classList.toggle("is-open", !open);
        if (!open) fetchAudioTracks(0);
        showBar();
      });
      audioMenu.addEventListener("click", function (ev) { ev.stopPropagation(); });
      document.addEventListener("click", function () { audioMenu.classList.remove("is-open"); });
    }

    var subBtn = document.getElementById("dpb-sublang");
    var subMenu = document.getElementById("dpb-sub-menu");
    var subTracks = [];
    var subPollTimer = null;
    function renderSubMenu() {
      if (!subMenu) return;
      subMenu.innerHTML = "";
      var off = document.createElement("button");
      off.type = "button";
      off.className = "dpb-speed-opt";
      off.textContent = "Apagar subtítulos";
      off.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var old = video.querySelector("track[data-xuper-relay]");
        if (old && old.parentNode) old.parentNode.removeChild(old);
        try { for (var i = 0; i < video.textTracks.length; i++) video.textTracks[i].mode = "disabled"; } catch (_) {}
        subMenu.classList.remove("is-open");
        playerToast("Subtítulos desactivados");
      });
      subMenu.appendChild(off);
      if (!subTracks.length) {
        var empty = document.createElement("div");
        empty.className = "dpb-speed-opt";
        empty.textContent = relaySession() ? "Sin subtítulos en el archivo" : "Usa el Reproductor 2 (H.264) para ver subtítulos";
        subMenu.appendChild(empty);
        return;
      }
      for (var i = 0; i < subTracks.length; i++) {
        (function (tr) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "dpb-speed-opt";
          b.textContent = audioLangLabel(tr.lang) + " · " + String(tr.codec || "").split(" ")[0];
          b.title = [tr.lang, tr.codec].filter(Boolean).join(" · ");
          b.addEventListener("click", function (ev) {
            ev.stopPropagation();
            subMenu.classList.remove("is-open");
            attachSubtitle(tr);
          });
          subMenu.appendChild(b);
        })(subTracks[i]);
      }
    }
    function fetchSubtitleTracks(tries) {
      var sess = relaySession();
      if (!sess) { subTracks = []; renderSubMenu(); return; }
      fetch("http://127.0.0.1:8795/tracks/" + sess.id).then(function (r) { return r.json(); }).then(function (data) {
        subTracks = (data && data.subtitles) || [];
        if (!subTracks.length && tries < 10) { setTimeout(function () { fetchSubtitleTracks(tries + 1); }, 1200); return; }
        renderSubMenu();
        if (subBtn) subBtn.textContent = subTracks.length ? "💬 " + subTracks.length + " Subs ▾" : "💬 Subs ▾";
      }).catch(function () { subTracks = []; renderSubMenu(); });
    }
    function attachSubtitle(tr) {
      var sess = relaySession();
      if (!sess) return;
      var url = "http://127.0.0.1:8795/subtitle/" + sess.id + "/" + tr.index + ".vtt";
      if (subPollTimer) { clearTimeout(subPollTimer); subPollTimer = null; }
      function poll(n) {
        fetch(url + "?check=1").then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.ready) {
            var old = video.querySelector("track[data-xuper-relay]");
            if (old && old.parentNode) old.parentNode.removeChild(old);
            var track = document.createElement("track");
            track.kind = "subtitles";
            track.label = audioLangLabel(tr.lang);
            track.srclang = String(tr.lang || "und").slice(0, 3) || "und";
            track.src = url;
            track.default = true;
            track.setAttribute("data-xuper-relay", "1");
            video.appendChild(track);
            setTimeout(function () {
              try {
                for (var i = 0; i < video.textTracks.length; i++) video.textTracks[i].mode = i === video.textTracks.length - 1 ? "showing" : "disabled";
              } catch (_) {}
            }, 800);
            playerToast("Subtítulos: " + audioLangLabel(tr.lang));
            return;
          }
          if (d && d.error) { playerToast(d.error); return; }
          if (n === 0) playerToast("Extrayendo subtítulos… puede tardar unos minutos.");
          if (n < 120) subPollTimer = setTimeout(function () { poll(n + 1); }, 2500);
        }).catch(function () { if (n < 120) subPollTimer = setTimeout(function () { poll(n + 1); }, 2500); });
      }
      poll(0);
    }
    if (subBtn && subMenu) {
      subBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var open = subMenu.classList.contains("is-open");
        subMenu.classList.toggle("is-open", !open);
        if (!open) fetchSubtitleTracks(0);
        showBar();
      });
      subMenu.addEventListener("click", function (ev) { ev.stopPropagation(); });
      document.addEventListener("click", function () { subMenu.classList.remove("is-open"); });
    }

    var eqPanel = null;
    var eqGraph = null;
    var eqBandsFreq = [60, 230, 910, 3600, 14000];
    var eqPresets = {
      "Plano": [0, 0, 0, 0, 0],
      "Voces": [-2, 0, 3, 4, 1],
      "Graves": [6, 4, 1, 0, -1],
      "Agudos": [-1, 0, 1, 3, 5],
      "Cine": [4, 2, 0, 2, 4]
    };
    var eqToastTimer = null;
    function playerToast(msg) {
      var el = document.getElementById("player-status");
      if (!el) return;
      el.textContent = msg || "";
      el.classList.toggle("is-active", !!msg);
      if (eqToastTimer) clearTimeout(eqToastTimer);
      if (msg) eqToastTimer = setTimeout(function () {
        if (el.textContent === msg) { el.textContent = ""; el.classList.remove("is-active"); }
      }, 5000);
    }
    function eqCanUse() {
      var cur = String(video.currentSrc || video.src || "");
      return /^blob:/i.test(cur) || video.crossOrigin === "anonymous";
    }
    function ensureEqGraph() {
      if (eqGraph) return eqGraph;
      if (!eqCanUse()) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        var ctx = new AC();
        var source = ctx.createMediaElementSource(video);
        var filters = [];
        for (var i = 0; i < eqBandsFreq.length; i++) {
          var f = ctx.createBiquadFilter();
          f.type = "peaking";
          f.frequency.value = eqBandsFreq[i];
          f.Q.value = 1.1;
          f.gain.value = 0;
          filters.push(f);
        }
        var master = ctx.createGain();
        master.gain.value = 1;
        source.connect(filters[0]);
        for (var j = 1; j < filters.length; j++) filters[j - 1].connect(filters[j]);
        filters[filters.length - 1].connect(master);
        master.connect(ctx.destination);
        eqGraph = { ctx: ctx, filters: filters, master: master };
        return eqGraph;
      } catch (e) {
        return null;
      }
    }
    function buildEqPanel() {
      if (eqPanel) return eqPanel;
      var host = document.getElementById("screen-player") || document.body;
      var panel = document.createElement("div");
      panel.id = "dpb-eq-panel";
      panel.className = "dpb-eq-panel";
      var head = document.createElement("div");
      head.className = "dpb-eq-head";
      var title = document.createElement("span");
      title.textContent = "🎚 Ecualizador en vivo";
      var close = document.createElement("button");
      close.type = "button";
      close.className = "dpb-eq-close";
      close.textContent = "✕";
      close.addEventListener("click", function (ev) { ev.stopPropagation(); panel.classList.remove("is-open"); });
      head.appendChild(title);
      head.appendChild(close);
      panel.appendChild(head);
      var presets = document.createElement("div");
      presets.className = "dpb-eq-presets";
      Object.keys(eqPresets).forEach(function (name) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "dpb-eq-preset";
        b.textContent = name;
        b.addEventListener("click", function (ev) { ev.stopPropagation(); applyEqPreset(name); });
        presets.appendChild(b);
      });
      panel.appendChild(presets);
      var bands = document.createElement("div");
      bands.className = "dpb-eq-bands";
      eqBandsFreq.forEach(function (freq, idx) {
        var row = document.createElement("label");
        row.className = "dpb-eq-band";
        var name = document.createElement("em");
        name.textContent = freq >= 1000 ? (freq / 1000) + " kHz" : freq + " Hz";
        var input = document.createElement("input");
        input.type = "range";
        input.min = "-12";
        input.max = "12";
        input.step = "1";
        input.value = "0";
        input.setAttribute("data-band", String(idx));
        var val = document.createElement("span");
        val.textContent = "0";
        input.addEventListener("input", function () {
          var g = ensureEqGraph();
          if (g) g.filters[idx].gain.value = Number(input.value);
          val.textContent = (Number(input.value) > 0 ? "+" : "") + input.value;
        });
        row.appendChild(name);
        row.appendChild(input);
        row.appendChild(val);
        bands.appendChild(row);
      });
      panel.appendChild(bands);
      host.appendChild(panel);
      eqPanel = panel;
      return panel;
    }
    function applyEqPreset(name) {
      var values = eqPresets[name] || eqPresets.Plano;
      var g = ensureEqGraph();
      if (!g || !eqPanel) return;
      var inputs = eqPanel.querySelectorAll("input[data-band]");
      for (var i = 0; i < values.length; i++) {
        g.filters[i].gain.value = values[i];
        if (inputs[i]) {
          inputs[i].value = String(values[i]);
          var span = inputs[i].parentNode.querySelector("span");
          if (span) span.textContent = (values[i] > 0 ? "+" : "") + values[i];
        }
      }
    }
    function toggleEqPanel(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var panel = buildEqPanel();
      if (panel.classList.contains("is-open")) { panel.classList.remove("is-open"); return; }
      var g = ensureEqGraph();
      if (!g) { playerToast("El ecualizador no está disponible para esta fuente."); return; }
      try { if (g.ctx.state === "suspended") g.ctx.resume(); } catch (_) {}
      panel.classList.add("is-open");
    }
    var eqBtn = document.getElementById("dpb-eq");
    if (eqBtn) eqBtn.addEventListener("click", function (ev) { toggleEqPanel(ev); });

    function updateSubsButton() {
      if (!subsBtn) return;
      var tracks = video.textTracks;
      var anyShowing = false;
      if (tracks && tracks.length) {
        for (var i = 0; i < tracks.length; i++) {
          if (tracks[i].mode === "showing") { anyShowing = true; break; }
        }
      }
      var appSubSwitch = document.getElementById("dps-sub-switch");
      var appSubOn = !!(appSubSwitch && appSubSwitch.classList.contains("is-on"));
      subsBtn.classList.toggle("is-on", anyShowing || appSubOn);
      subsBtn.textContent = (anyShowing || appSubOn) ? "CC Español ✓" : "CC Español";
    }
    if (subsBtn) {
      subsBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var tracks = video.textTracks;
        if (tracks && tracks.length) {
          var esIdx = -1, anyOn = false;
          for (var i = 0; i < tracks.length; i++) {
            if (tracks[i].mode === "showing") anyOn = true;
            if (esIdx < 0 && /^es|spa|espa/i.test(String(tracks[i].language || tracks[i].label || ""))) esIdx = i;
          }
          if (esIdx < 0) esIdx = 0;
          for (var j = 0; j < tracks.length; j++) {
            tracks[j].mode = (!anyOn && j === esIdx) ? "showing" : "disabled";
          }
          updateSubsButton();
          showBar();
          return;
        }
        var cfgBtn = document.getElementById("psv-btn-config");
        var dpsDlg = document.getElementById("dialog-playsettings");
        if (dpsDlg && dpsDlg.classList.contains("is-open")) {
          var exitDps = document.getElementById("dps-btn-exit");
          if (exitDps) exitDps.click();
        } else if (cfgBtn) {
          cfgBtn.click();
        } else if (dpsDlg) {
          dpsDlg.classList.add("is-open");
        }
        updateSubsButton();
        showBar();
      });
    }

    var hideTimer = null;
    var hoveringBar = false;
    var scrubbing = false;
    var hlsLevels = [];
    var currentHlsLevel = -1;

    function parseClockSec(text) {
      var m = String(text || "").trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if (!m) return 0;
      return m[3] != null ? (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) : (Number(m[1]) * 60 + Number(m[2]));
    }
    function isRelayVod() {
      var u = String(video.src || (playback() && playback().url) || "");
      return /:8795\/[st]\//.test(u);
    }
    function getEffectiveDuration() {
      if (isFinite(video.duration) && video.duration > 180 && video.duration < 86400) return video.duration;
      if (liveBar && liveBar.classList.contains("is-active") && !isRelayVod()) return 0;
      var parsed = parseClockSec(totTimeEl && totTimeEl.textContent);
      return (parsed > 180 && parsed < 86400) ? parsed : 0;
    }
    function isSeekableVod() {
      if (isRelayVod()) return true;
      if (vodBar && vodBar.classList.contains("is-active")) return true;
      var titleEl = document.getElementById("vod-infobar-title");
      if (titleEl && titleEl.textContent && titleEl.textContent.trim() && !(liveBar && liveBar.classList.contains("is-active"))) return true;
      return getEffectiveDuration() > 180;
    }

    function showBar() {
      if (!playerIsActive()) return;
      var isVod = isSeekableVod();
      if (isVod) {
        if (liveBar) liveBar.classList.remove("dpb-mouse-visible");
        vodBar.classList.add("is-visible", "dpb-mouse-visible");
      } else if (liveBar) {
        vodBar.classList.remove("dpb-mouse-visible");
        liveBar.classList.add("dpb-mouse-visible");
      }
      if (topTools) topTools.classList.add("is-visible");
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        if (hoveringBar || scrubbing || video.paused || desktopFullscreen || (speedMenu && speedMenu.classList.contains("is-open")) || (audioMenu && audioMenu.classList.contains("is-open")) || (eqPanel && eqPanel.classList.contains("is-open"))) {
          return;
        }
        vodBar.classList.remove("dpb-mouse-visible");
        if (liveBar) liveBar.classList.remove("dpb-mouse-visible");
        if (topTools) topTools.classList.remove("is-visible");
      }, 3600);
    }

    function applyQualityToButton(btn) {
      if (!btn) return;
      var h = Number(video.videoHeight || 0);
      var videoLevels = hlsLevels.filter(function (l) { return l.isVideo; });
      if (videoLevels.length > 1) {
        var active = videoLevels.find(function (l) { return l.index === currentHlsLevel; });
        var labelH = (active && active.height) || h;
        btn.textContent = (labelH >= 720 ? ("HD " + labelH + "p") : (labelH ? (labelH + "p") : "Calidad")) + " ▾";
        btn.title = "Clic para cambiar entre " + videoLevels.map(function (l) { return l.height + "p"; }).join(" / ");
        btn.disabled = false;
        btn.classList.remove("is-fixed");
        btn.style.display = "";
      } else if (h > 0) {
        btn.textContent = (h >= 720 ? "HD " : "") + h + "p (única)";
        btn.title = "Esta señal solo emite en " + video.videoWidth + "×" + h + " desde el servidor";
        btn.disabled = true;
        btn.classList.add("is-fixed");
        btn.style.display = "";
      } else {
        btn.style.display = "none";
      }
    }
    function updateQualityLabel() {
      applyQualityToButton(qualityBtn);
      applyQualityToButton(liveQualityBtn);
    }

    function updateBarState() {
      if (!playerIsActive()) return;
      var seekable = isSeekableVod();
      var liveOnlyEls = screenPlayer.querySelectorAll(".dpb-live-only");
      for (var li = 0; li < liveOnlyEls.length; li++) {
        liveOnlyEls[li].style.display = seekable ? "none" : "";
      }
      playBtn.textContent = video.paused ? "▶" : "❚❚";
      var volIcon = (video.muted || video.volume === 0) ? "🔇" : (video.volume < 0.5 ? "🔉" : "🔊");
      muteBtn.textContent = volIcon;
      if (liveMuteBtn) liveMuteBtn.textContent = volIcon;
      if (!scrubbing && volRange) volRange.value = String(Math.round((video.muted ? 0 : video.volume) * 100));
      if (!seekable && video.playbackRate !== 1) applySpeed(1);
      if (seekable) updateSubsButton();

      if (seekable && !scrubbing && isFinite(video.duration) && video.duration > 180) {
        var dur = video.duration;
        var cur = Math.max(0, Math.min(dur, Number(video.currentTime || 0)));
        var pct = (cur / dur) * 100;
        playedEl.style.width = pct.toFixed(2) + "%";
        thumbEl.style.left = pct.toFixed(2) + "%";
        if (curTimeEl) curTimeEl.textContent = fmtTime(cur);
        if (totTimeEl) totTimeEl.textContent = fmtTime(dur);
        try {
          if (video.buffered && video.buffered.length) {
            var bEnd = video.buffered.end(video.buffered.length - 1);
            bufferedEl.style.width = Math.min(100, (bEnd / dur) * 100).toFixed(2) + "%";
          }
        } catch (_) {}
      }
      updateQualityLabel();
    }

    function ratioFromEvent(ev) {
      var rect = track.getBoundingClientRect();
      if (!rect || rect.width <= 0) return 0;
      return Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    }
    var pendingSeekRatio = null;
    function previewSeekRatio(r, dur) {
      var target = Math.max(0, Math.min(dur - 1, r * dur));
      playedEl.style.width = (r * 100).toFixed(2) + "%";
      thumbEl.style.left = (r * 100).toFixed(2) + "%";
      if (curTimeEl) curTimeEl.textContent = fmtTime(target);
    }
    var seekWatchTimer = null;
    function commitSeekRatio(r, lastClientX) {
      var dur = getEffectiveDuration();
      if (dur <= 180) return;
      // In fMP4 relay (:8795/s/), delegate directly to app.js's server-side ?start=<sec> seek!
      if (isRelayVod() && typeof track._activate === "function") {
        var rect = track.getBoundingClientRect();
        var cx = (typeof lastClientX === "number") ? lastClientX : (rect.left + r * rect.width);
        previewSeekRatio(r, dur);
        try { track._activate({ clientX: cx }); } catch (_) {}
        showBar();
        return;
      }
      var target = Math.max(0, Math.min(dur - 1, r * dur));
      var wasPaused = video.paused;
      var engine = window.XuperDesktopMedia && window.XuperDesktopMedia.current ? window.XuperDesktopMedia.current(video) : null;
      if (engine && engine.kind === "mpegts") {
        var maxBuf = 0;
        try { if (video.buffered && video.buffered.length) maxBuf = video.buffered.end(video.buffered.length - 1); } catch (_) {}
        if (maxBuf <= 4 || target > maxBuf - 2) return;
      }
      if (seekWatchTimer) { clearTimeout(seekWatchTimer); seekWatchTimer = null; }
      try { video.currentTime = target; } catch (_) {}
      if (!wasPaused) {
        try { var p = video.play(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
        // Safety watchdog: if seek stalls on a PTS gap after 2.2s, snap to nearest buffered keyframe
        seekWatchTimer = setTimeout(function () {
          seekWatchTimer = null;
          if (!playerIsActive() || video.paused) return;
          if (video.seeking || video.readyState < 3) {
            try {
              var cur = video.currentTime || target;
              if (video.buffered && video.buffered.length) {
                for (var bi = 0; bi < video.buffered.length; bi++) {
                  var bs = video.buffered.start(bi), be = video.buffered.end(bi);
                  if (bs >= cur - 0.5 && bs <= cur + 5.0) {
                    video.currentTime = bs + 0.05;
                    break;
                  }
                  if (cur >= bs && cur < be - 0.3) {
                    video.currentTime = cur + 0.2;
                    break;
                  }
                }
              }
              if (window.__xuperHls && window.__xuperMediaActiveVideo === video) {
                window.__xuperHls.startLoad(video.currentTime || target);
              }
              var p2 = video.play();
              if (p2 && p2.catch) p2.catch(function () {});
            } catch (_) {}
          }
        }, 2200);
      }
      previewSeekRatio(r, dur);
      showBar();
    }

    track.addEventListener("mousedown", function (ev) {
      var dur = getEffectiveDuration();
      if (dur <= 180) return;
      ev.preventDefault();
      ev.stopPropagation();
      scrubbing = true;
      track.classList.add("is-scrubbing");
      pendingSeekRatio = ratioFromEvent(ev);
      previewSeekRatio(pendingSeekRatio, dur);
    }, true);
    track.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }, true);
    window.addEventListener("mousemove", function (ev) {
      if (scrubbing) {
        var dur = getEffectiveDuration();
        if (dur > 180) {
          pendingSeekRatio = ratioFromEvent(ev);
          previewSeekRatio(pendingSeekRatio, dur);
        }
      }
    });
    window.addEventListener("mouseup", function (ev) {
      if (scrubbing) {
        scrubbing = false;
        track.classList.remove("is-scrubbing");
        if (pendingSeekRatio !== null) {
          var r = pendingSeekRatio;
          pendingSeekRatio = null;
          commitSeekRatio(r, ev && ev.clientX);
        }
        showBar();
      }
    });
    track.addEventListener("mousemove", function (ev) {
      var dur = getEffectiveDuration();
      if (dur <= 180) return;
      var r = ratioFromEvent(ev);
      hoverTimeEl.textContent = fmtTime(r * dur);
      hoverTimeEl.style.left = (r * 100).toFixed(2) + "%";
      hoverTimeEl.style.display = "block";
    });
    track.addEventListener("mouseleave", function () {
      hoverTimeEl.style.display = "none";
    });

    vodBar.addEventListener("mouseenter", function () { hoveringBar = true; showBar(); });
    vodBar.addEventListener("mouseleave", function () { hoveringBar = false; showBar(); });
    controls.addEventListener("click", function (ev) { ev.stopPropagation(); });

    exitBtn.addEventListener("click", leavePlayer);
    backBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var dur = getEffectiveDuration();
      if (dur > 180) {
        if (isRelayVod()) {
          var cur = parseClockSec(curTimeEl && curTimeEl.textContent);
          commitSeekRatio(Math.max(0, cur - 10) / dur);
          return;
        }
        try { video.currentTime = Math.max(0, (video.currentTime || 0) - 10); } catch (_) {}
      }
      updateBarState(); showBar();
    });
    fwdBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var dur = getEffectiveDuration();
      if (dur > 180) {
        if (isRelayVod()) {
          var cur = parseClockSec(curTimeEl && curTimeEl.textContent);
          commitSeekRatio(Math.min(dur - 2, cur + 10) / dur);
          return;
        }
        try { video.currentTime = Math.min(dur - 1, (video.currentTime || 0) + 10); } catch (_) {}
      }
      updateBarState(); showBar();
    });
    function toggleVodPlayPause() {
      var wasPaused = video.paused;
      window.__xuperUserPaused = !wasPaused;
      var stage = document.getElementById("player-stage");
      if (stage && typeof stage._activate === "function") {
        try { stage._activate(); } catch (_) {}
      } else {
        if (wasPaused) video.play().catch(function () {});
        else video.pause();
      }
      if (wasPaused) {
        if (!isRelayVod()) {
          try {
            if (window.__xuperHls && window.__xuperMediaActiveVideo === video && video.readyState < 2) {
              window.__xuperHls.startLoad();
            }
            var p = video.play();
            if (p && p.catch) p.catch(function () {});
          } catch (_) {}
        } else {
          // Safety net: if Modo Fluido (:8795/s/) didn't resume (e.g. closed HTTP stream), reload from current second
          var curBefore = parseClockSec(curTimeEl && curTimeEl.textContent);
          var durBefore = getEffectiveDuration();
          setTimeout(function () {
            if (!playerIsActive() || !isRelayVod()) return;
            if (video.paused || video.ended || video.readyState < 2) {
              if (durBefore > 180) {
                commitSeekRatio(Math.max(0, Math.min(durBefore - 2, curBefore)) / durBefore);
              }
            }
          }, 450);
        }
      }
      updateBarState();
      showBar();
    }
    playBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleVodPlayPause();
    });
    muteBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      video.muted = !video.muted;
      updateBarState(); showBar();
    });
    volRange.addEventListener("input", function (ev) {
      ev.stopPropagation();
      var v = Math.max(0, Math.min(1, Number(volRange.value) / 100));
      video.volume = v; video.muted = v === 0;
      updateBarState(); showBar();
    });
    function cycleQuality(ev) {
      ev.stopPropagation();
      var hls = window.__xuperHls;
      var videoLevels = hlsLevels.filter(function (l) { return l.isVideo; });
      if (!hls || videoLevels.length <= 1) return;
      videoLevels.sort(function (a, b) { return b.height - a.height || b.bitrate - a.bitrate; });
      var pos = videoLevels.findIndex(function (l) { return l.index === currentHlsLevel; });
      var next = videoLevels[(pos + 1) % videoLevels.length];
      if (next) {
        currentHlsLevel = next.index;
        try { hls.nextLevel = next.index; hls.loadLevel = next.index; } catch (_) {}
        updateQualityLabel();
      }
      showBar();
    }
    if (qualityBtn) qualityBtn.addEventListener("click", cycleQuality);
    if (liveQualityBtn) liveQualityBtn.addEventListener("click", cycleQuality);

    var clickTimer = null;
    video.addEventListener("click", function (ev) {
      if (!playerIsActive()) return;
      var chDrawer = document.getElementById("player-channels");
      var psView = document.getElementById("player-playsetting-view");
      if ((chDrawer && chDrawer.classList.contains("is-open")) || (psView && psView.classList.contains("is-open"))) return;
      ev.stopPropagation();
      showBar();
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; return; }
      clickTimer = setTimeout(function () {
        clickTimer = null;
        if (isSeekableVod()) {
          toggleVodPlayPause();
        }
      }, 210);
    });
    video.addEventListener("dblclick", function (ev) {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      ev.preventDefault(); ev.stopPropagation();
      toggleFullscreen();
    });

    screenPlayer.addEventListener("mousemove", showBar);
    var lastBaseSrc = "";
    video.addEventListener("loadstart", function () {
      var base = String(video.src || "").split("?")[0];
      if (base && base !== lastBaseSrc) {
        lastBaseSrc = base;
        applySpeed(1);
      }
    });
    var lastBarTick = 0;
    video.addEventListener("timeupdate", function () {
      var now = Date.now();
      if (now - lastBarTick < 150) return;
      lastBarTick = now;
      if (vodBar.classList.contains("dpb-mouse-visible") || vodBar.classList.contains("is-visible") || (liveBar && liveBar.classList.contains("dpb-mouse-visible"))) {
        updateBarState();
      }
    });
    var lastProgTick = 0;
    video.addEventListener("progress", function () {
      var now = Date.now();
      if (now - lastProgTick < 200) return;
      lastProgTick = now;
      updateBarState();
    });
    video.addEventListener("durationchange", updateBarState);
    video.addEventListener("canplay", updateBarState);
    video.addEventListener("loadedmetadata", function () {
      if (isSeekableVod() && speedIdx !== 1) applySpeed(speedIdx);
      updateBarState();
      showBar();
    });
    video.addEventListener("play", updateBarState);
    video.addEventListener("pause", function () { updateBarState(); showBar(); });
    window.addEventListener("xuper-hls-levels", function (ev) {
      var d = ev && ev.detail || {};
      hlsLevels = Array.isArray(d.levels) ? d.levels : [];
      currentHlsLevel = typeof d.current === "number" ? d.current : -1;
      updateQualityLabel();
    });
  }

  /* =========================================================================
     CRISP SVG CHANNEL BADGE FALLBACK (ZERO BLANK BOXES IN LIVE TV)
     ========================================================================= */
  function makeChannelBadgeSvg(name) {
    var clean = String(name || "TV").trim();
    var u = clean.toUpperCase();
    var bg1 = "#1e293b", bg2 = "#0f172a", fg = "#ffffff", line1 = "", line2 = "";

    if (/ESPN\s*PREMIUM/i.test(clean)) {
      bg1 = "#c8102e"; bg2 = "#6b0617"; line1 = "ESPN"; line2 = "PREMIUM";
    } else if (/ESPN\s*([2-7])\s*M[EÉ]XICO/i.test(clean)) {
      var m1 = clean.match(/ESPN\s*([2-7])/i);
      bg1 = "#b91c1c"; bg2 = "#450a0a"; line1 = "ESPN " + m1[1]; line2 = "MX";
    } else if (/ESPN\s*M[EÉ]XICO/i.test(clean)) {
      bg1 = "#b91c1c"; bg2 = "#450a0a"; line1 = "ESPN"; line2 = "MX";
    } else if (/ESPN\s*([2-7])/i.test(clean)) {
      var m2 = clean.match(/ESPN\s*([2-7])/i);
      bg1 = "#dc2626"; bg2 = "#7f1d1d"; line1 = "ESPN"; line2 = m2[1];
    } else if (/ESPN/i.test(clean)) {
      bg1 = "#dc2626"; bg2 = "#7f1d1d"; line1 = "ESPN"; line2 = "HD";
    } else if (/DSPORTS\s*\+|DIRECTV.*PLUS/i.test(clean)) {
      bg1 = "#0284c7"; bg2 = "#0c4a6e"; line1 = "DSPORTS"; line2 = "+";
    } else if (/DSPORTS\s*2|DIRECTV.*2/i.test(clean)) {
      bg1 = "#0369a1"; bg2 = "#082f49"; line1 = "DSPORTS"; line2 = "2";
    } else if (/DSPORTS|DIRECTV/i.test(clean)) {
      bg1 = "#0284c7"; bg2 = "#0c4a6e"; line1 = "DSPORTS"; line2 = "HD";
    } else if (/TYC/i.test(clean)) {
      bg1 = "#1d4ed8"; bg2 = "#1e3a8a"; line1 = "TyC"; line2 = "SPORTS";
    } else if (/FOX\s*SPORTS/i.test(clean)) {
      bg1 = "#0f172a"; bg2 = "#1e3a8a"; line1 = "FOX"; line2 = "SPORTS";
    } else if (/TUDN/i.test(clean)) {
      bg1 = "#16a34a"; bg2 = "#14532d"; line1 = "TUDN"; line2 = "HD";
    } else if (/SKY\s*SPORTS/i.test(clean)) {
      bg1 = "#1d4ed8"; bg2 = "#7f1d1d"; line1 = "SKY"; line2 = "LALIGA";
    } else if (/MOVISTAR/i.test(clean)) {
      bg1 = "#0284c7"; bg2 = "#075985"; line1 = "M+"; line2 = "UCL";
    } else if (/LIGA\s*1\s*MAX/i.test(clean)) {
      bg1 = "#ea580c"; bg2 = "#7c2d12"; line1 = "LIGA 1"; line2 = "MAX";
    } else if (/LIGA\s*1/i.test(clean)) {
      bg1 = "#dc2626"; bg2 = "#7f1d1d"; line1 = "LIGA 1"; line2 = "TV";
    } else if (/AZTECA/i.test(clean)) {
      bg1 = "#7c3aed"; bg2 = "#4c1d95"; line1 = "AZTECA"; line2 = "DEP";
    } else if (/BEIN/i.test(clean)) {
      bg1 = "#6d28d9"; bg2 = "#3b0764"; line1 = "beIN"; line2 = "XTRA";
    } else if (/TELEFE/i.test(clean)) {
      bg1 = "#2563eb"; bg2 = "#1e40af"; line1 = "TELEFE"; line2 = "AR";
    } else if (/EL\s*TRECE|ELTRECE/i.test(clean)) {
      bg1 = "#f59e0b"; bg2 = "#b45309"; line1 = "EL 13"; line2 = "HD";
    } else if (/\bTN\b|TODO NOTICIAS/i.test(clean)) {
      bg1 = "#dc2626"; bg2 = "#1e3a8a"; line1 = "TN"; line2 = "VIVO";
    } else if (/C5N/i.test(clean)) {
      bg1 = "#b91c1c"; bg2 = "#1f2937"; line1 = "C5N"; line2 = "VIVO";
    } else if (/A24/i.test(clean)) {
      bg1 = "#0284c7"; bg2 = "#0f172a"; line1 = "A24"; line2 = "HD";
    } else if (/LN\+|LA NACI/i.test(clean)) {
      bg1 = "#1e40af"; bg2 = "#0f172a"; line1 = "LN+"; line2 = "HD";
    } else if (/CR[OÓ]NICA/i.test(clean)) {
      bg1 = "#dc2626"; bg2 = "#991b1b"; line1 = "CRÓNICA"; line2 = "TV";
    } else {
      var words = u.replace(/[^A-Z0-9ÁÉÍÓÚÑ\s]/g, " ").trim().split(/\s+/).filter(Boolean);
      line1 = (words[0] || "TV").slice(0, 6);
      line2 = words[1] ? words[1].slice(0, 6) : "LIVE";
      var hash = 0;
      for (var i = 0; i < u.length; i++) hash = ((hash << 5) - hash) + u.charCodeAt(i);
      var palettes = [
        ["#2563eb", "#1e3a8a"], ["#0891b2", "#164e63"], ["#059669", "#064e3b"],
        ["#d97706", "#78350f"], ["#9333ea", "#4c1d95"], ["#e11d48", "#881337"]
      ];
      var pal = palettes[Math.abs(hash) % palettes.length];
      bg1 = pal[0]; bg2 = pal[1];
    }

    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="96" height="64" rx="10" fill="url(#g)"/>' +
      '<text x="48" y="' + (line2 ? "31" : "39") + '" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="900" font-size="' + (line1.length > 5 ? "16" : "20") + '" fill="' + fg + '">' + esc(line1) + '</text>' +
      (line2 ? '<text x="48" y="49" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="13" fill="rgba(255,255,255,0.88)">' + esc(line2) + '</text>' : '') +
      '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function makeChannelBadgeBase64(name) {
    var uri = makeChannelBadgeSvg(name);
    try {
      var raw = decodeURIComponent(uri.replace(/^data:image\/svg\+xml;charset=utf-8,/, ""));
      return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(raw)));
    } catch (_) {
      return uri;
    }
  }

  function fixChannelLogos() {
    var rows = document.querySelectorAll(".live-row, .pc-row, .live-recent-chip");
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var logoBox = row.querySelector(".row-icon, .ic, .rc-logo");
      if (!logoBox || logoBox.__xtLogoChecked) continue;
      var chName = "";
      var nameNode = row.querySelector(".row-name, .pc-name, .rc-name");
      if (nameNode) chName = nameNode.textContent.trim();
      if (!chName) chName = row.textContent.replace(/[★☆●]/g, "").trim();
      var bg = logoBox.style.backgroundImage || "";
      if (!bg || bg === "none") {
        logoBox.__xtLogoChecked = true;
        logoBox.style.backgroundImage = "url(" + makeChannelBadgeBase64(chName) + ")";
        logoBox.style.backgroundSize = "contain";
        logoBox.style.backgroundRepeat = "no-repeat";
        logoBox.style.backgroundPosition = "center";
        continue;
      }
      var m = bg.match(/url\(["']?([^"')]+)["']?\)/i);
      var url = m && m[1];
      if (url && /^https?:/i.test(url)) {
        logoBox.__xtLogoChecked = true;
        (function (box, srcUrl, nm) {
          var probe = new Image();
          probe.onerror = function () {
            box.style.backgroundImage = "url(" + makeChannelBadgeBase64(nm) + ")";
            box.style.backgroundSize = "contain";
            box.style.backgroundRepeat = "no-repeat";
            box.style.backgroundPosition = "center";
          };
          probe.src = srcUrl;
        })(logoBox, url, chName);
      } else {
        logoBox.__xtLogoChecked = true;
      }
    }
  }

  window.addEventListener("keydown", function (event) {
    if (overlay && overlay.classList.contains("is-open")) {
      var modalButtons = Array.prototype.slice.call(overlay.querySelectorAll("button.focusable:not(:disabled)"));
      var activeIndex = modalButtons.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeDialog();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowLeft") {
        if (modalButtons.length) {
          event.preventDefault();
          event.stopImmediatePropagation();
          var delta = (event.key === "ArrowDown" || event.key === "ArrowRight") ? 1 : -1;
          var next = (activeIndex + delta + modalButtons.length) % modalButtons.length;
          modalButtons[next].focus();
        }
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (activeIndex >= 0 && modalButtons[activeIndex]._activate) modalButtons[activeIndex]._activate();
        else if (activeIndex >= 0) modalButtons[activeIndex].click();
        return;
      }
    }
    if (event.altKey || event.metaKey || isTextEntry(event.target)) return;
    if ((event.ctrlKey && String(event.key).toLowerCase() === "d") && playerIsActive()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openDialog();
      return;
    }
    if (!playerIsActive() || event.ctrlKey || event.shiftKey) return;
    var key = String(event.key || "").toLowerCase();
    var video = document.getElementById("player-video");
    if (key === "f") {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleFullscreen();
    } else if (key === "m" && video) {
      event.preventDefault();
      event.stopImmediatePropagation();
      video.muted = !video.muted;
    } else if ((key === "s" || key === "a") && window.X && window.X.playerMode === "live") {
      event.preventDefault();
      event.stopImmediatePropagation();
      var trackBtn = document.getElementById(key === "s" ? "dpb-live-subs" : "dpb-live-audio");
      if (trackBtn) trackBtn.click();
    } else if ((key === " " || key === "k") && video) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (video.paused) video.play().catch(function () {});
      else video.pause();
      window.__xuperUserPaused = video.paused;
    } else if ((key === "j" || key === "l") && video && isFinite(video.duration) && video.duration > 30) {
      event.preventDefault();
      event.stopImmediatePropagation();
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + (key === "l" ? 10 : -10)));
    } else if ((key === "[" || key === "]") && video && isFinite(video.duration) && video.duration > 180) {
      event.preventDefault();
      event.stopImmediatePropagation();
      var rates = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];
      var curIdx = rates.indexOf(video.playbackRate);
      if (curIdx < 0) curIdx = 0;
      var nextIdx = Math.max(0, Math.min(rates.length - 1, curIdx + (key === "]" ? 1 : -1)));
      video.preservesPitch = true;
      video.playbackRate = rates[nextIdx];
      var sb = document.getElementById("dpb-speed");
      if (sb) sb.textContent = "⚡ " + rates[nextIdx] + "×";
    }
  }, true);

  if (overlay) overlay.addEventListener("click", function (event) {
    if (event.target === overlay) closeDialog();
  });

  /* =========================================================================
     COMPLETE 9,800+ TITLE PAGINATED CATALOG BROWSER
     ========================================================================= */
  function mountFullCatalogBrowser() {
    var homeScreen = document.getElementById("screen-home");
    var appRoot = document.getElementById("app");
    if (!homeScreen || !appRoot || document.getElementById("desktop-catalog-fab")) return;

    var svcBase = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
    var fab = document.createElement("button");
    fab.type = "button";
    fab.id = "desktop-catalog-fab";
    fab.className = "desktop-catalog-fab";
    fab.textContent = "📚 Catálogo Completo (9.800+)";
    fab.title = "Explorar todas las películas, series, animes y novelas disponibles";
    homeScreen.appendChild(fab);

    var modal = document.createElement("div");
    modal.id = "desktop-catalog-overlay";
    modal.className = "desktop-catalog-overlay";
    modal.innerHTML =
      '<div class="dcat-shell">' +
        '<div class="dcat-header">' +
          '<div class="dcat-title-wrap">' +
            '<div class="dcat-title">Catálogo Completo</div>' +
            '<div class="dcat-count" id="dcat-count">Cargando biblioteca completa…</div>' +
          '</div>' +
          '<div class="dcat-tabs" id="dcat-tabs">' +
            '<button type="button" class="dcat-tab is-active" data-pt="movies">🎬 Películas</button>' +
            '<button type="button" class="dcat-tab" data-pt="tvshows">📺 Series</button>' +
            '<button type="button" class="dcat-tab" data-pt="animes">⛩ Anime</button>' +
            '<button type="button" class="dcat-tab" data-pt="kids">🧒 Kids</button>' +
            '<button type="button" class="dcat-tab" data-pt="novels">❤ Novelas</button>' +
          '</div>' +
          '<div class="dcat-controls">' +
            '<select id="dcat-sort" class="dcat-select" aria-label="Ordenar">' +
              '<option value="ID">Más recientes</option>' +
              '<option value="views">Más populares</option>' +
              '<option value="rating">Mejor valoradas</option>' +
            '</select>' +
            '<select id="dcat-genre" class="dcat-select" aria-label="Género"><option value="">Todos los géneros</option></select>' +
            '<select id="dcat-year" class="dcat-select" aria-label="Año"><option value="">Todos los años</option></select>' +
            '<select id="dcat-source" class="dcat-select" aria-label="Fuente"><option value="">Todas las fuentes</option><option value="MovieZone">MovieZone</option><option value="Pluto">Pluto</option><option value="Cuevana">Cuevana</option><option value="SoloLatino">SoloLatino</option><option value="PelisPlusHD">PelisPlusHD</option><option value="Animax">Animax</option><option value="TioAnime">TioAnime</option><option value="JKAnime">JKAnime</option><option value="PelisPlus">PelisPlus</option><option value="StreamIMDB">StreamIMDB</option><option value="PelisGratisHD">PelisGratisHD</option><option value="Pelispedia">Pelispedia</option></select>' +
            '<input type="search" id="dcat-search" class="dcat-search" placeholder="Buscar entre 9.800+ títulos…" autocomplete="off">' +
            '<button type="button" id="dcat-close" class="dcat-close" title="Cerrar (Esc)">×</button>' +
          '</div>' +
        '</div>' +
        '<div class="dcat-body" id="dcat-body">' +
          '<div class="dcat-grid" id="dcat-grid"></div>' +
          '<div class="dcat-footer">' +
            '<button type="button" class="dcat-page-btn" id="dcat-prev">‹ Anterior</button>' +
            '<span class="dcat-page-info" id="dcat-page-info">Página 1</span>' +
            '<button type="button" class="dcat-page-btn dcat-more-btn" id="dcat-more">+ Cargar más</button>' +
            '<button type="button" class="dcat-page-btn" id="dcat-next">Siguiente ›</button>' +
          '</div>' +
        '</div>' +
        '<div class="dcat-ep-drawer" id="dcat-ep-drawer">' +
          '<div class="dcat-ep-head">' +
            '<button type="button" class="dcat-page-btn" id="dcat-ep-back">‹ Volver al catálogo</button>' +
            '<div class="dcat-ep-title" id="dcat-ep-title"></div>' +
          '</div>' +
          '<div class="dcat-ep-seasons" id="dcat-ep-seasons"></div>' +
          '<div class="dcat-ep-list" id="dcat-ep-list"></div>' +
        '</div>' +
      '</div>';
    appRoot.appendChild(modal);

    var grid = document.getElementById("dcat-grid");
    var bodyEl = document.getElementById("dcat-body");
    var countEl = document.getElementById("dcat-count");
    var pageInfoEl = document.getElementById("dcat-page-info");
    var sortEl = document.getElementById("dcat-sort");
    var genreEl = document.getElementById("dcat-genre");
    var yearEl = document.getElementById("dcat-year");
    var sourceEl = document.getElementById("dcat-source");
    var searchEl = document.getElementById("dcat-search");
    var prevBtn = document.getElementById("dcat-prev");
    var nextBtn = document.getElementById("dcat-next");
    var moreBtn = document.getElementById("dcat-more");
    var closeBtn = document.getElementById("dcat-close");
    var tabsEl = document.getElementById("dcat-tabs");
    var epDrawer = document.getElementById("dcat-ep-drawer");
    var epBack = document.getElementById("dcat-ep-back");
    var epTitle = document.getElementById("dcat-ep-title");
    var epSeasons = document.getElementById("dcat-ep-seasons");
    var epList = document.getElementById("dcat-ep-list");

    var state = { postType: "movies", orderBy: "ID", page: 1, lastPage: 1, total: 0, query: "", genre: "", year: "", source: "", loading: false };
    var customPlayerActive = false;

    function closeCatalog() {
      epDrawer.classList.remove("is-open");
      modal.classList.remove("is-open");
    }

    function detectActiveHomeSection() {
      var sel = document.querySelector(".home-tabs .tab-item.is-selected .tab-title");
      var txt = (sel && sel.textContent || "").trim().toUpperCase();
      if (txt.indexOf("SERIE") !== -1) return { pt: "tvshows", label: "📚 Ver las 1.188 Series →" };
      if (txt.indexOf("ANIME") !== -1) return { pt: "animes", label: "📚 Ver los 987 Animes →" };
      if (txt.indexOf("KIDS") !== -1 || txt.indexOf("INFANT") !== -1) return { pt: "kids", label: "📚 Ver todo Kids y Animación →" };
      if (txt.indexOf("NOVELA") !== -1) return { pt: "novels", label: "📚 Ver las 47 Novelas →" };
      if (txt.indexOf("PEL") !== -1) return { pt: "movies", label: "📚 Ver las 7.565 Películas →" };
      return { pt: "movies", label: "📚 Catálogo Completo (9.800+)" };
    }

    function syncFabLabel() {
      var sec = detectActiveHomeSection();
      fab.textContent = sec.label;
    }

    function selectCatalogTab(pt) {
      var all = tabsEl.querySelectorAll(".dcat-tab");
      for (var i = 0; i < all.length; i++) {
        all[i].classList.toggle("is-active", all[i].getAttribute("data-pt") === pt);
      }
      state.postType = pt;
      state.query = "";
      state.source = "";
      if (sourceEl) sourceEl.value = "";
      searchEl.value = "";
      epDrawer.classList.remove("is-open");
      loadPage(1, false);
    }

    /* La vista previa de TV en vivo del inicio se detiene mientras se usa el
       Catálogo Completo: comparten conexiones y motor de vídeo. */
    function stopHomeLivePreview() {
      try {
        var previews = document.querySelectorAll("video.live-preview-video");
        for (var i = 0; i < previews.length; i++) {
          var preview = previews[i];
          try { preview.pause(); } catch (_) {}
          try { preview.removeAttribute("src"); preview.load(); } catch (_) {}
          preview.classList.remove("is-active");
        }
      } catch (_) {}
    }

    function openCatalog(forcedPt) {
      stopHomeLivePreview();
      modal.classList.add("is-open");
      var targetPt = (typeof forcedPt === "string" && forcedPt) ? forcedPt : detectActiveHomeSection().pt;
      if (targetPt !== state.postType || !grid.children.length) {
        selectCatalogTab(targetPt);
      }
    }

    syncFabLabel();
    var homeTabsEl = document.getElementById("home-tabs");
    if (homeTabsEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncFabLabel).observe(homeTabsEl, { attributes: true, subtree: true, attributeFilter: ["class"] });
    }

    function stopCustomPlayback() {
      if (!customPlayerActive) return;
      customPlayerActive = false;
      var screenPlayer = document.getElementById("screen-player");
      var video = document.getElementById("player-video");
      var statusEl = document.getElementById("player-status");
      if (video) {
        try { video.pause(); } catch (_) {}
        if (video.__dcatErrHandler) { try { video.removeEventListener("error", video.__dcatErrHandler); } catch (_) {} video.__dcatErrHandler = null; }
        if (window.XuperDesktopMedia) window.XuperDesktopMedia.stop(video);
        video.removeAttribute("src");
      }
      if (statusEl) statusEl.textContent = "";
      if (screenPlayer) screenPlayer.classList.remove("is-active");
      homeScreen.classList.add("is-active");
    }

    function playCatalogItem(contentId, title, poster) {
      stopHomeLivePreview();
      if (/^sl_/.test(String(contentId || "")) && typeof window.__xuperShowEmbed === "function") {
        closeCatalog();
        var _slShowEmbed = window.__xuperShowEmbed;
        var _slShowView = window.__xuperShowEmbedView;
        var _slShowNotice = window.__xuperShowNotice;
        if (typeof _slShowNotice === "function") _slShowNotice(title || "SoloLatino", "Cargando reproductor de SoloLatino…");
        else _slShowEmbed("about:blank", (title || "SoloLatino") + " · cargando…");
        fetch(svcBase + "/resolve?contentId=" + encodeURIComponent(contentId) + "&title=" + encodeURIComponent(title || ""))
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.returnValue && (res.wrapperUrl || res.embedUrl || res.url)) {
              var srv = String(res.server || "").replace(/[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ ]/g, "").trim();
              var _slTitle = (title || "SoloLatino") + (srv ? " · " + srv : "");
              var _slPlayerUrl = res.embedUrl || res.url || res.wrapperUrl;
              if (res.wrapperUrl && typeof _slShowEmbed === "function") _slShowEmbed(res.wrapperUrl, _slTitle);
              else if (typeof _slShowView === "function" && _slPlayerUrl) _slShowView(_slPlayerUrl, _slTitle);
              else _slShowEmbed(res.wrapperUrl || res.embedUrl || res.url, _slTitle);
            } else if (typeof _slShowNotice === "function") {
              _slShowNotice(title || "SoloLatino", "No se pudo reproducir: " + ((res && res.errorText) || "servidor no disponible"));
            } else {
              _slShowEmbed("about:blank", title || "SoloLatino");
            }
          })
          .catch(function (err) {
            if (typeof _slShowNotice === "function") _slShowNotice(title || "SoloLatino", "Error al cargar: " + (err && err.message || err));
          });
        return;
      }
      if (/^pp_/.test(String(contentId || "")) && typeof window.__xuperShowEmbed === "function") {
        closeCatalog();
        var _ppShowEmbed = window.__xuperShowEmbed;
        var _ppShowView = window.__xuperShowEmbedView;
        var _ppShowNotice = window.__xuperShowNotice;
        if (typeof _ppShowNotice === "function") _ppShowNotice(title || "PelisPlusHD", "Cargando reproductor de PelisPlusHD…");
        fetch(svcBase + "/resolve?contentId=" + encodeURIComponent(contentId) + "&title=" + encodeURIComponent(title || ""))
          .then(function (r) { return r.json(); })
          .then(function (res) {
            var playerUrl = res && (res.embedUrl || res.url);
            if (res && res.returnValue && playerUrl) {
              if (typeof _ppShowView === "function") _ppShowView(playerUrl, title || "PelisPlusHD");
              else _ppShowEmbed(playerUrl, title || "PelisPlusHD");
            } else if (typeof _ppShowNotice === "function") {
              _ppShowNotice(title || "PelisPlusHD", "No se pudo reproducir: " + ((res && res.errorText) || "servidor no disponible"));
            }
          })
          .catch(function (err) {
            if (typeof _ppShowNotice === "function") _ppShowNotice(title || "PelisPlusHD", "Error al cargar: " + (err && err.message || err));
          });
        return;
      }
      var screenPlayer = document.getElementById("screen-player");
      var video = document.getElementById("player-video");
      var statusEl = document.getElementById("player-status");
      var titleEl = document.getElementById("vod-infobar-title");
      var posterEl = document.getElementById("vod-infobar-poster");
      if (!screenPlayer || !video) return;

      closeCatalog();
      customPlayerActive = true;
      var screens = document.querySelectorAll(".screen");
      for (var i = 0; i < screens.length; i++) screens[i].classList.remove("is-active");
      screenPlayer.classList.add("is-active");
      if (titleEl) titleEl.textContent = title || "";
      if (posterEl && poster) posterEl.src = poster;
      if (statusEl) {
        statusEl.style.display = "block";
        statusEl.textContent = "Cargando " + (title || "video") + "…";
      }

      var attempt = 0;
      var playTimer = null;
      var retryScheduled = false;
      var altTried = false;
      if (video.__dcatAltTitle !== title) { video.__dcatAltTitle = title; video.__dcatAltChain = 0; }
      function tryAlternativeSource() {
        if (altTried || state.postType !== "movies") return false;
        if (Number(video.__dcatAltChain || 0) >= 2) return false;
        altTried = true;
        video.__dcatAltChain = Number(video.__dcatAltChain || 0) + 1;
        var normalize = function (value) {
          return String(value || "").toLowerCase().replace(/\b(19|20)\d{2}\b/g, "").replace(/[^a-z0-9áéíóúñ]+/g, " ").trim();
        };
        if (statusEl) statusEl.textContent = "Buscando otra fuente para este título…";
        var queryTitle = String(title || "").replace(/\((?:19|20)\d{2}\)|\b(?:19|20)\d{2}\b/g, "").replace(/\s+/g, " ").trim();
        fetch(svcBase + "/catalogPage?postType=movies&page=1&perPage=36&query=" + encodeURIComponent(queryTitle))
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (!customPlayerActive) return;
            var list = (res && res.items) || [];
            var alt = null;
            for (var i = 0; i < list.length; i++) {
              var x = list[i];
              if (!x || !x.id || x.id === contentId || x.externalUrl || /^cwx_/i.test(String(x.id))) continue;
              if (normalize(x.title) !== normalize(title)) continue;
              alt = x;
              break;
            }
            if (!alt) { if (statusEl) statusEl.textContent = "No hay otra fuente disponible para este título."; return; }
            if (statusEl) statusEl.textContent = "Probando otra fuente: " + (alt.title || "");
            playCatalogItem(alt.id, alt.title, alt.poster);
          })
          .catch(function () {});
        return true;
      }
      function scheduleRetry(message) {
        if (retryScheduled || attempt >= 3 || !customPlayerActive) return;
        retryScheduled = true;
        if (message && statusEl) statusEl.textContent = message;
        setTimeout(function () { retryScheduled = false; startAttempt(); }, 500);
      }
      function startAttempt() {
        attempt++;
        if (playTimer) { clearTimeout(playTimer); playTimer = null; }
        if (statusEl) {
          statusEl.style.display = "block";
          statusEl.textContent = (attempt > 1 ? "Reintentando " : "Cargando ") + (title || "video") + "…";
        }
        fetch(svcBase + "/resolve?contentId=" + encodeURIComponent(contentId) + "&title=" + encodeURIComponent(title || "") + (attempt > 1 ? "&retry=" + attempt : "") + (attempt === 2 ? "&player=1" : (attempt >= 3 ? "&player=2" : "")))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!customPlayerActive) return;
          if (!res || !res.returnValue || !(res.proxyPath || res.url)) {
            if (statusEl) statusEl.textContent = "No se pudo reproducir: " + ((res && res.errorText) || "servidor no disponible");
            return;
          }
          var streamUrl = res.proxyPath || res.url;
          if (statusEl) statusEl.textContent = "";
          window.__xuperDesktopPlayback = {
            url: streamUrl,
            title: title || "XuperTV 3.1.96",
            isLive: false,
            isHls: /\.m3u8/i.test(streamUrl) || !!res.isHls,
            updatedAt: Date.now()
          };
          /* Si el motor elegido no puede abrir el título (p. ej. el relay
             FFmpeg falla), se reintenta sin esperar al temporizador y sin
             dejar la pantalla muda: 2º intento modo directo, 3º el completo. */
          if (video.__dcatErrHandler) video.removeEventListener("error", video.__dcatErrHandler);
          video.__dcatErrHandler = function () {
            video.removeEventListener("error", video.__dcatErrHandler);
            video.__dcatErrHandler = null;
            if (!customPlayerActive) return;
            if (attempt < 3) {
              scheduleRetry(attempt === 1
                ? "No abrió con el reproductor elegido; probando el modo directo."
                : "El modo directo no abrió; volviendo al reproductor completo.");
            } else if (!tryAlternativeSource() && statusEl) {
              statusEl.textContent = "No se pudo reproducir este título. Prueba otra fuente.";
            }
          };
          video.addEventListener("error", video.__dcatErrHandler);
          if (window.XuperDesktopMedia) {
            window.XuperDesktopMedia.load(video, streamUrl, {
              isHls: /\.m3u8/i.test(streamUrl) || !!res.isHls,
              isLive: false,
              onError: function (msg) {
                if (statusEl) statusEl.textContent = msg;
                scheduleRetry();
              }
            });
          } else {
            video.src = streamUrl;
            video.load();
            video.play().catch(function () {});
          }
          playTimer = setTimeout(function () {
            if (!customPlayerActive) return;
            var v = document.getElementById("player-video");
            if (!v || v.readyState >= 2 || v.error) return;
            if (attempt < 3) {
              scheduleRetry(attempt === 1
                ? "Está tardando; probando el modo directo."
                : "El modo directo no abrió; volviendo al reproductor completo.");
            } else if (!tryAlternativeSource() && statusEl) {
              statusEl.textContent = "No se pudo abrir el título. Intenta de nuevo.";
            }
          }, attempt >= 3 ? 30000 : 12000);
          // Attach Spanish (.vtt) subtitles automatically when available from MovieZone
          if (Array.isArray(res.subtitles) && res.subtitles.length) {
            var esSub = res.subtitles.find(function (s) { return s && s.url && /^es/i.test(String(s.lang || "")); }) || res.subtitles[0];
            res.subtitles.forEach(function (sub) {
              if (!sub || !sub.url) return;
              var tr = document.createElement("track");
              tr.kind = "subtitles";
              tr.srclang = sub.lang || "es";
              tr.label = /^es/i.test(String(sub.lang || "")) ? "Español" : (sub.lang || "Subtítulos");
              tr.src = sub.url;
              if (sub === esSub) tr.default = true;
              video.appendChild(tr);
            });
            setTimeout(function () {
              try {
                if (video.textTracks && video.textTracks.length) {
                  for (var ti = 0; ti < video.textTracks.length; ti++) {
                    video.textTracks[ti].mode = (ti === 0) ? "showing" : "disabled";
                  }
                }
              } catch (_) {}
            }, 300);
          }
        })
        .catch(function (err) {
          if (statusEl) statusEl.textContent = "Error al cargar: " + (err && err.message || err);
        });
      }
      startAttempt();
    }

    function openEpisodes(item) {
      epTitle.textContent = item.title || "Episodios";
      epSeasons.innerHTML = "";
      epList.innerHTML = '<div class="dcat-loading">Cargando episodios…</div>';
      epDrawer.classList.add("is-open");

      function loadSeason(seasonNum) {
        epList.innerHTML = '<div class="dcat-loading">Cargando temporada ' + seasonNum + '…</div>';
        fetch(svcBase + "/catalogEpisodes?contentId=" + encodeURIComponent(item.id) + "&season=" + encodeURIComponent(seasonNum))
          .then(function (r) { return r.json(); })
          .then(function (data) {
            var seasons = (data && data.seasons) || [1];
            var eps = (data && data.episodes) || [];
            epSeasons.innerHTML = "";
            seasons.forEach(function (sn) {
              var b = document.createElement("button");
              b.type = "button";
              b.className = "dcat-tab" + (Number(sn) === Number(seasonNum) ? " is-active" : "");
              b.textContent = "Temporada " + sn;
              b.addEventListener("click", function () { loadSeason(sn); });
              epSeasons.appendChild(b);
            });
            epList.innerHTML = "";
            if (!eps.length) {
              epList.innerHTML = '<div class="dcat-loading">No se encontraron episodios para esta temporada.</div>';
              return;
            }
            eps.forEach(function (ep) {
              var card = document.createElement("button");
              card.type = "button";
              card.className = "dcat-ep-card";
              card.innerHTML =
                '<span class="dcat-ep-num">T' + seasonNum + ' · E' + ep.number + '</span>' +
                '<span class="dcat-ep-name">' + (ep.title || ("Episodio " + ep.number)).replace(/</g, "&lt;") + '</span>' +
                (ep.duration ? '<span class="dcat-ep-dur">' + ep.duration + '</span>' : '');
              card.addEventListener("click", function () {
                playCatalogItem(ep.id, (item.title || "") + " - T" + seasonNum + "E" + ep.number, item.poster);
              });
              epList.appendChild(card);
            });
          })
          .catch(function () {
            epList.innerHTML = '<div class="dcat-loading">Error cargando episodios.</div>';
          });
      }
      loadSeason(1);
    }

    function renderCards(items, append) {
      if (!append) grid.innerHTML = "";
      if (!items.length && !append) {
        grid.innerHTML = '<div class="dcat-loading">No se encontraron títulos.</div>';
        return;
      }
      var frag = document.createDocumentFragment();
      items.forEach(function (item, idx) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "dcat-card";
        var itemId = String(item.id || "");
        card.setAttribute("data-id", itemId);
        var sourceTag = item.source === "Pelispedia" ? "Pelispedia" : item.source === "PelisGratisHD" ? "PelisGratisHD" : item.source === "StreamIMDB" ? "StreamIMDB" : item.source === "PelisPlus" ? "PelisPlus" : (/^cv_/.test(itemId) || item.source === "cuevana" ? "Cuevana" : (/^pluto_/.test(itemId) || item.source === "pluto" ? "Pluto" : (/^sl_/.test(itemId) || item.source === "sololatino" ? "SoloLatino" : (/^pp_/.test(itemId) || item.source === "pelisplushd" ? "PelisPlusHD" : (/^ax_/.test(itemId) || item.source === "animax" ? "Animax" : (/^au_tio_/.test(itemId) || item.source === "tioanime" ? "TioAnime" : (/^au_jk_/.test(itemId) || item.source === "jkanime" ? "JKAnime" : (/^cwx_/.test(itemId) || item.source === "cuevanaweb" ? "Cuevana" : (/^mz_/.test(itemId) || item.source === "moviezone" ? "MovieZone" : "")))))))));
        var sourceClass = sourceTag === "Cuevana" ? "is-cv" : sourceTag === "SoloLatino" ? "is-sl" : sourceTag === "PelisPlusHD" ? "is-pp" : sourceTag === "Animax" ? "is-ax" : sourceTag === "TioAnime" ? "is-tio" : sourceTag === "JKAnime" ? "is-jk" : sourceTag === "MovieZone" ? "is-mz" : sourceTag === "PelisPlus" ? "is-pp" : sourceTag === "StreamIMDB" ? "is-stream" : sourceTag === "PelisGratisHD" ? "is-pghd" : sourceTag === "Pelispedia" ? "is-peli" : "is-pl";
        card.setAttribute("data-src", sourceTag || "");
        var posterSrc = item.poster || item.landscape || "assets/original/common/bg_placehoder_vertical.png";
        var prio = (!append && idx < 12) ? ' fetchpriority="high" loading="eager"' : ' loading="lazy"';
        card.innerHTML =
          '<div class="dcat-poster-wrap">' +
            '<img class="dcat-poster" decoding="async"' + prio + ' alt="" src="' + posterSrc.replace(/"/g, "&quot;") + '">' +
            (item.score && item.score !== "—" ? '<span class="dcat-badge">★ ' + String(item.score).replace(/</g, "") + '</span>' : '') +
            (item.year && item.year !== "—" ? '<span class="dcat-year">' + String(item.year).replace(/</g, "") + '</span>' : '') +
            (sourceTag ? '<span class="dcat-source ' + sourceClass + '">' + sourceTag + '</span>' : '') +
          '</div>' +
          '<div class="dcat-card-title">' + String(item.title || "").replace(/</g, "&lt;") + '</div>';
        var posterImg = card.querySelector(".dcat-poster");
        if (posterImg) {
          posterImg.addEventListener("load", function () { this.classList.add("is-loaded"); });
          if (posterImg.complete) posterImg.classList.add("is-loaded");
        }
        card.addEventListener("click", function () {
          if (item.externalUrl) {
            if (typeof window.__xuperOpenExternalItem === "function") window.__xuperOpenExternalItem({ externalUrl: item.externalUrl, title: item.title, poster: posterSrc });
            else if (window.xuperDesktopInfo && typeof window.xuperDesktopInfo.openExternalUrl === "function") window.xuperDesktopInfo.openExternalUrl(item.externalUrl);
            return;
          }
          if (item.kind === "serie" || item.type === "teleplay") openEpisodes(item);
          else playCatalogItem(item.id, item.title, posterSrc);
        });
        frag.appendChild(card);
      });
      grid.appendChild(frag);
    }

    function applySourceFilter() {
      var cards = grid.querySelectorAll(".dcat-card");
      var wanted = state.source;
      var shown = 0;
      for (var i = 0; i < cards.length; i++) {
        var ok = !wanted || cards[i].getAttribute("data-src") === wanted;
        cards[i].style.display = ok ? "" : "none";
        if (ok) shown++;
      }
      if (wanted) pageInfoEl.textContent = "Página " + state.page + " de " + state.lastPage + " · " + wanted + ": " + shown;
    }

    function loadPage(pageNum, append) {
      if (state.loading) return;
      state.loading = true;
      if (!append) {
        grid.innerHTML = '<div class="dcat-loading">Cargando títulos…</div>';
        bodyEl.scrollTop = 0;
      } else {
        moreBtn.textContent = "Cargando…";
      }
      var qs = "postType=" + encodeURIComponent(state.postType) +
        "&orderBy=" + encodeURIComponent(state.orderBy) +
        "&genre=" + encodeURIComponent(state.genre) +
        "&year=" + encodeURIComponent(state.year) +
        "&page=" + encodeURIComponent(pageNum) +
        "&perPage=36" +
        (state.query ? "&query=" + encodeURIComponent(state.query) : "");
      fetch(svcBase + "/catalogPage?" + qs)
        .then(function (r) { return r.json(); })
        .then(function (res) {
          state.loading = false;
          moreBtn.textContent = "+ Cargar más";
          if (!res || !res.returnValue) {
            if (!append) grid.innerHTML = '<div class="dcat-loading">No se pudo cargar esta página.</div>';
            return;
          }
          state.page = Number(res.page || pageNum);
          state.lastPage = Number(res.lastPage || state.page);
          state.total = Number(res.total || (res.items || []).length);
          renderCards(res.items || [], append);
          var srcParts = [];
          [["cuevanaCount", "Cuevana"], ["plutoCount", "Pluto"], ["sololatinoCount", "SoloLatino"], ["pelisplusCount", "PelisPlusHD"], ["animaxCount", "Animax"], ["tioanimeCount", "TioAnime"], ["jkanimeCount", "JKAnime"]].forEach(function (pair) {
            if (Number(res[pair[0]])) srcParts.push(res[pair[0]] + " " + pair[1]);
          });
          countEl.textContent = state.total.toLocaleString("es-AR") + " títulos · " + srcParts.length + " fuentes";
          countEl.title = srcParts.join(" · ");
          pageInfoEl.textContent = "Página " + state.page + " de " + state.lastPage;
          applySourceFilter();
          prevBtn.disabled = state.page <= 1;
          nextBtn.disabled = state.page >= state.lastPage;
          moreBtn.style.display = state.page < state.lastPage ? "" : "none";
        })
        .catch(function () {
          state.loading = false;
          moreBtn.textContent = "+ Cargar más";
          if (!append) grid.innerHTML = '<div class="dcat-loading">Error de conexión con el catálogo.</div>';
        });
    }

    fab.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openCatalog();
    });
    closeBtn.addEventListener("click", closeCatalog);
    epBack.addEventListener("click", function () { epDrawer.classList.remove("is-open"); });
    tabsEl.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest(".dcat-tab");
      if (!btn) return;
      var all = tabsEl.querySelectorAll(".dcat-tab");
      for (var i = 0; i < all.length; i++) all[i].classList.remove("is-active");
      btn.classList.add("is-active");
      state.postType = btn.getAttribute("data-pt") || "movies";
      state.query = "";
      state.source = "";
      if (sourceEl) sourceEl.value = "";
      searchEl.value = "";
      epDrawer.classList.remove("is-open");
      loadPage(1, false);
    });
    sortEl.addEventListener("change", function () {
      state.orderBy = sortEl.value || "ID";
      loadPage(1, false);
    });
    genreEl.addEventListener("change", function () {
      state.genre = genreEl.value || "";
      loadPage(1, false);
    });
    yearEl.addEventListener("change", function () {
      state.year = yearEl.value || "";
      loadPage(1, false);
    });
    sourceEl.addEventListener("change", function () {
      state.source = sourceEl.value || "";
      applySourceFilter();
    });
    fetch(svcBase + "/catalogApi?op=catalogNav")
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.returnValue) return;
        (res.genres || []).forEach(function (g) {
          var o = document.createElement("option");
          o.value = g.slug;
          o.textContent = g.name || g.slug;
          genreEl.appendChild(o);
        });
        (res.years || []).forEach(function (y) {
          var o = document.createElement("option");
          o.value = String(y);
          o.textContent = String(y);
          yearEl.appendChild(o);
        });
      })
      .catch(function () {});
    var searchTimer = null;
    searchEl.addEventListener("input", function () {
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.query = String(searchEl.value || "").trim();
        loadPage(1, false);
      }, 420);
    });
    prevBtn.addEventListener("click", function () { if (state.page > 1) loadPage(state.page - 1, false); });
    nextBtn.addEventListener("click", function () { if (state.page < state.lastPage) loadPage(state.page + 1, false); });
    moreBtn.addEventListener("click", function () { if (state.page < state.lastPage) loadPage(state.page + 1, true); });
    bodyEl.addEventListener("scroll", function () {
      if (!state.loading && state.page < state.lastPage && (bodyEl.scrollTop + bodyEl.clientHeight >= bodyEl.scrollHeight - 260)) {
        loadPage(state.page + 1, true);
      }
    });

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (customPlayerActive) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          stopCustomPlayback();
          openCatalog();
          return;
        }
        if (epDrawer.classList.contains("is-open")) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          epDrawer.classList.remove("is-open");
          return;
        }
        if (modal.classList.contains("is-open")) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          closeCatalog();
        }
      }
    }, true);

    var dpbExit = document.getElementById("dpb-exit");
    if (dpbExit) {
      dpbExit.addEventListener("click", function () {
        if (customPlayerActive) {
          stopCustomPlayback();
          openCatalog();
        }
      }, true);
    }
  }

  function mountCustomSourcesManager() {
    var svcBase = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";

    function callSvc(method, payload) {
      var url = svcBase + "/" + method + (payload ? "?q=" + encodeURIComponent(JSON.stringify(payload)) : "");
      return fetch(url).then(function (r) { return r.json(); });
    }

    function enhanceAddonsPanel() {
      // Shortcut button inside "Mi cuenta" to jump straight to "Agregar API / M3U"
      var accActions = document.querySelector("#screen-settings .account-actions");
      if (accActions && !accActions.querySelector(".csrc-quick-btn")) {
        var qBtn = document.createElement("button");
        qBtn.type = "button";
        qBtn.className = "account-action-btn focusable csrc-quick-btn";
        qBtn.innerHTML = '<span>+ Agregar API / M3U</span>';
        qBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (typeof window.openSettingsCategory === "function") {
            window.openSettingsCategory("addons", true);
          }
        });
        accActions.appendChild(qBtn);

        var catBtn = document.createElement("button");
        catBtn.type = "button";
        catBtn.className = "account-action-btn focusable csrc-quick-btn";
        catBtn.innerHTML = "<span>Actualizar catálogo</span>";
        catBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (catBtn.disabled) return;
          catBtn.disabled = true;
          catBtn.innerHTML = "<span>Actualizando catálogo…</span>";
          fetch(svcBase + "/refreshCatalog").then(function (r) { return r.json(); }).then(function () {
            catBtn.innerHTML = "<span>Catálogo actualizado ✓</span>";
            setTimeout(function () { catBtn.innerHTML = "<span>Actualizar catálogo</span>"; catBtn.disabled = false; }, 2600);
          }).catch(function () {
            catBtn.innerHTML = "<span>No se pudo actualizar</span>";
            setTimeout(function () { catBtn.innerHTML = "<span>Actualizar catálogo</span>"; catBtn.disabled = false; }, 2600);
          });
        });
        accActions.appendChild(catBtn);

        var gpuBtn = document.createElement("button");
        gpuBtn.type = "button";
        gpuBtn.className = "account-action-btn focusable gpu-quick-btn";
        gpuBtn.innerHTML = '<span>Gráfica y Rendimiento PC</span>';
        gpuBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (typeof window.openSettingsCategory === "function") {
            window.openSettingsCategory("display", true);
          }
        });
        accActions.appendChild(gpuBtn);
      }

      var panel = document.querySelector("#screen-settings .addons-panel");
      if (!panel || panel.dataset.customSrcMounted === "1") return;
      panel.dataset.customSrcMounted = "1";

      var box = document.createElement("div");
      box.className = "custom-src-box";
      box.innerHTML =
        '<div class="custom-src-heading">Agregar mi propia API, lista M3U o enlace</div>' +
        '<div class="custom-src-sub">Soporta listas M3U / M3U8, enlaces Xtream (get.php), APIs JSON de canales o un enlace directo (.m3u8 / .ts / .mp4). Se guarda con respaldo local y aparece en <b>Categorías de TV</b> sin borrar tus canales.</div>' +
        '<div class="custom-src-row">' +
          '<input id="csrc-name" class="custom-src-input" type="text" placeholder="Nombre (ej: Mi Lista, Deportes, API...)"/>' +
          '<input id="csrc-url" class="custom-src-input is-url" type="text" placeholder="https://... (pegar con Ctrl+V)"/>' +
          '<button id="csrc-add" class="custom-src-btn" type="button">+ Agregar</button>' +
        '</div>' +
        '<div id="csrc-status" class="custom-src-status"></div>' +
        '<div id="csrc-list" class="custom-src-list"></div>';

      var actionBtn = panel.querySelector(".account-action-btn");
      if (actionBtn) panel.insertBefore(box, actionBtn);
      else panel.appendChild(box);

      var nameEl = box.querySelector("#csrc-name");
      var urlEl = box.querySelector("#csrc-url");
      var addBtn = box.querySelector("#csrc-add");
      var statusEl = box.querySelector("#csrc-status");
      var listEl = box.querySelector("#csrc-list");

      function guardInputKeys(inp) {
        inp.addEventListener("keydown", function (ev) {
          var k = ev.keyCode || ev.which;
          if (k === 13) { ev.preventDefault(); ev.stopPropagation(); addBtn.click(); return; }
          if (k !== 27) ev.stopPropagation();
        });
        inp.addEventListener("click", function (ev) { ev.stopPropagation(); inp.focus(); });
      }
      guardInputKeys(nameEl);
      guardInputKeys(urlEl);

      function renderList(sources) {
        listEl.innerHTML = "";
        if (!Array.isArray(sources) || !sources.length) {
          listEl.innerHTML = '<div class="custom-src-sub">Todavía no agregaste fuentes propias.</div>';
          return;
        }
        sources.forEach(function (src) {
          var item = document.createElement("div");
          item.className = "custom-src-item";
          var info = document.createElement("div");
          info.className = "custom-src-item-info";
          var nm = document.createElement("div");
          nm.className = "custom-src-item-name";
          nm.textContent = "★ " + (src.name || "Mi Lista") + (src.count ? " (" + src.count + " canales)" : "");
          var ur = document.createElement("div");
          ur.className = "custom-src-item-url";
          ur.textContent = src.url || "";
          info.appendChild(nm);
          info.appendChild(ur);
          var del = document.createElement("button");
          del.type = "button";
          del.className = "custom-src-del";
          del.textContent = "Quitar";
          del.addEventListener("click", function (ev) {
            ev.stopPropagation();
            del.disabled = true;
            callSvc("customSourcesRemove", { id: src.id }).then(function (res) {
              if (window.__xuper && window.__xuper.resetLiveCats) window.__xuper.resetLiveCats();
              statusEl.className = "custom-src-status ok";
              statusEl.textContent = "Fuente eliminada.";
              renderList(res && res.sources ? res.sources : []);
            }).catch(function () { del.disabled = false; });
          });
          item.appendChild(info);
          item.appendChild(del);
          listEl.appendChild(item);
        });
      }

      addBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var n = (nameEl.value || "").trim();
        var u = (urlEl.value || "").trim();
        if (!u) {
          statusEl.className = "custom-src-status err";
          statusEl.textContent = "Pegá una URL (M3U, M3U8, API JSON o enlace de stream).";
          urlEl.focus();
          return;
        }
        addBtn.disabled = true;
        statusEl.className = "custom-src-status";
        statusEl.textContent = "Descargando y validando canales...";
        callSvc("customSourcesAdd", { name: n || "Mi Lista", url: u }).then(function (res) {
          addBtn.disabled = false;
          if (!res || !res.returnValue) {
            statusEl.className = "custom-src-status err";
            statusEl.textContent = (res && res.errorText) || "No se pudo cargar esa URL.";
            return;
          }
          nameEl.value = "";
          urlEl.value = "";
          if (window.__xuper && window.__xuper.resetLiveCats) window.__xuper.resetLiveCats();
          statusEl.className = "custom-src-status ok";
          statusEl.textContent = "✓ Agregado: " + res.count + " canales listos en Categorías de TV (★ " + (res.source && res.source.name || "Mi Lista") + ").";
          renderList(res.sources || []);
        }).catch(function (err) {
          addBtn.disabled = false;
          statusEl.className = "custom-src-status err";
          statusEl.textContent = "Error al conectar: " + (err && err.message || err);
        });
      });

      callSvc("customSourcesList").then(function (res) {
        renderList(res && res.sources ? res.sources : []);
      }).catch(function () { renderList([]); });
    }

    enhanceAddonsPanel();
    if (typeof MutationObserver !== "undefined") {
      var settingsEl = document.getElementById("screen-settings");
      if (settingsEl) {
        new MutationObserver(function () { enhanceAddonsPanel(); }).observe(settingsEl, { childList: true, subtree: true });
      }
    }
  }

  function mountVideoProfileManager() {
    var api = window.xuperDesktopInfo;
    if (!api || typeof api.getVideoProfile !== "function") return;

    var PROFILES = [
      {
        id: "auto",
        name: "Automático (Equilibrado)",
        desc: "D3D11 + MediaFoundation sin forzar GPUs bloqueadas. Recomendado para PCs de gama media."
      },
      {
        id: "nvidia",
        name: "NVIDIA / Gama Alta (NVDEC)",
        desc: "Aceleración completa por hardware para tarjetas NVIDIA (GT/GTX/RTX) y videos 1080p/4K/HEVC."
      },
      {
        id: "amd_intel",
        name: "AMD Radeon / Intel Integrada",
        desc: "D3D11 estable sin DirectComposition NV12. Evita pantallas negras o verdes en gráficas AMD e Intel."
      },
      {
        id: "opengl",
        name: "OpenGL Compatibilidad",
        desc: "Motor OpenGL para PCs o drivers de video antiguos donde Direct3D 11 da pantalla negra."
      },
      {
        id: "low_end",
        name: "PC Básica / Sin Gráfica (Ligero)",
        desc: "Decodificación por software y sin animaciones/sombras pesadas. Máxima compatibilidad en PCs humildes."
      }
    ];

    // Apply low_end lightweight CSS class immediately on boot if active
    api.getVideoProfile().then(function (st) {
      if (st && st.active === "low_end") document.body.classList.add("perf-low-end");
    }).catch(function () {});

    function findDisplayPanel() {
      var panels = document.querySelectorAll("#screen-settings .settings-panel");
      for (var i = 0; i < panels.length; i++) {
        var t = panels[i].querySelector(".sp-title");
        if (t && /pantalla|compatibilidad/i.test(t.textContent || "")) return panels[i];
      }
      return null;
    }

    function enhanceDisplayPanel() {
      var panel = findDisplayPanel();
      if (!panel || panel.dataset.gpuProfMounted === "1") return;
      panel.dataset.gpuProfMounted = "1";

      var box = document.createElement("div");
      box.className = "gpu-prof-box";
      box.innerHTML =
        '<div class="gpu-prof-title">Gráfica y Rendimiento de Video (PC)</div>' +
        '<div class="gpu-prof-sub">Elegí el perfil que mejor se adapte a tu PC (NVIDIA, AMD, Intel o sin tarjeta gráfica). Si algún video sale en negro o con tirones, cambiá de perfil y reiniciá la app.</div>' +
        '<div class="gpu-prof-grid"></div>' +
        '<div class="gpu-prof-footer">' +
          '<div class="gpu-prof-status">Cargando perfil actual...</div>' +
          '<button type="button" class="gpu-prof-relaunch">Reiniciar ahora para aplicar</button>' +
        '</div>';

      panel.appendChild(box);
      var grid = box.querySelector(".gpu-prof-grid");
      var statusEl = box.querySelector(".gpu-prof-status");
      var relaunchBtn = box.querySelector(".gpu-prof-relaunch");

      relaunchBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        api.relaunchApp().catch(function () {});
      });

      function renderState(st) {
        var active = (st && st.active) || "nvidia";
        var saved = (st && st.saved) || active;
        grid.innerHTML = "";
        PROFILES.forEach(function (p) {
          var card = document.createElement("button");
          card.type = "button";
          card.className = "gpu-prof-card" + (p.id === saved ? " is-selected" : "");
          var badge = p.id === active ? '<span class="gpu-prof-badge">ACTIVO</span>' : (p.id === saved ? '<span class="gpu-prof-badge">ELEGIDO</span>' : "");
          card.innerHTML =
            '<div class="gpu-prof-card-head"><span class="gpu-prof-card-name">' + p.name + '</span>' + badge + '</div>' +
            '<div class="gpu-prof-card-desc">' + p.desc + '</div>';
          card.addEventListener("click", function (ev) {
            ev.stopPropagation();
            api.setVideoProfile({ profile: p.id }).then(function (res) {
              document.body.classList.toggle("perf-low-end", p.id === "low_end");
              renderState(res);
              if (res && res.needsRestart) {
                statusEl.textContent = "Perfil guardado: " + p.name + ". Reiniciá la app para activar el motor de video.";
                relaunchBtn.classList.add("is-visible");
              } else {
                statusEl.textContent = "Perfil activo: " + p.name + ".";
                relaunchBtn.classList.remove("is-visible");
              }
            }).catch(function () {});
          });
          grid.appendChild(card);
        });
        var activeObj = PROFILES.find(function (x) { return x.id === active; }) || PROFILES[0];
        if (saved !== active) {
          var savedObj = PROFILES.find(function (x) { return x.id === saved; }) || activeObj;
          statusEl.textContent = "Activo: " + activeObj.name + " · Elegido al reiniciar: " + savedObj.name;
          relaunchBtn.classList.add("is-visible");
        } else {
          statusEl.textContent = "Perfil activo actualmente: " + activeObj.name;
          relaunchBtn.classList.remove("is-visible");
        }
      }

      api.getVideoProfile().then(renderState).catch(function () {});
    }

    enhanceDisplayPanel();
    if (typeof MutationObserver !== "undefined") {
      var settingsEl = document.getElementById("screen-settings");
      if (settingsEl) {
        new MutationObserver(function () { enhanceDisplayPanel(); }).observe(settingsEl, { childList: true, subtree: true });
      }
    }
  }

  function guardDetailHover() {
    var grids = document.querySelectorAll(".detail-grid");
    for (var i = 0; i < grids.length; i++) {
      var grid = grids[i];
      if (grid.__xpNoHoverGuard) continue;
      grid.__xpNoHoverGuard = true;
      /* Al pasar el ratón la app enfocaba cada tarjeta, desplazaba la fila
         para mantener el foco y disparaba la vista previa. Se corta solo el
         hover; el clic y la navegación por teclado siguen funcionando. */
      var guardFn = function (ev) { ev.stopPropagation(); };
      grid.__xpGuardFn = guardFn;
      grid.addEventListener("mouseover", guardFn, true);
    }
  }

  function initDesktopEnhancements() {
    mountDesktopPlayerBar();
    mountFullCatalogBrowser();
    mountCustomSourcesManager();
    mountVideoProfileManager();
    fixChannelLogos();
    guardDetailHover();
    if (typeof MutationObserver !== "undefined") {
      var detailEl = document.getElementById("screen-detail");
      if (detailEl) {
        try { new MutationObserver(guardDetailHover).observe(detailEl, { childList: true, subtree: true }); } catch (_) {}
      }
      var logoTimer = null;
      var obs = new MutationObserver(function () {
        var ch = document.getElementById("player-channels");
        if (playerIsActive() && !(ch && ch.classList.contains("is-open"))) return;
        if (logoTimer) return;
        logoTimer = setTimeout(function () { logoTimer = null; fixChannelLogos(); }, 300);
      });
      var chDrawerEl = document.getElementById("player-channels");
      var homeEl = document.getElementById("screen-home");
      if (chDrawerEl) obs.observe(chDrawerEl, { childList: true, subtree: true });
      if (homeEl) obs.observe(homeEl, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDesktopEnhancements, { once: true });
  else initDesktopEnhancements();
})();
