(function () {
  "use strict";
  /* Chromium elimina el SourceBuffer al desmontar el MSE, pero mpegts puede
     seguir leyendo `.buffered` y lanzar InvalidStateError en bucle hasta
     congelar el renderer. Devolver un rango vacío en ese caso corta el bucle. */
  try {
    var sbProto = window.SourceBuffer && window.SourceBuffer.prototype;
    var sbBuffered = sbProto && Object.getOwnPropertyDescriptor(sbProto, "buffered");
    if (sbBuffered && sbBuffered.get && !sbProto.__xuperBufferedGuard) {
      Object.defineProperty(sbProto, "buffered", {
        configurable: true,
        get: function () {
          try {
            return sbBuffered.get.call(this);
          } catch (e) {
            return { length: 0, start: function () { return 0; }, end: function () { return 0; } };
          }
        }
      });
      sbProto.__xuperBufferedGuard = true;
    }
  } catch (_) {}
  var engines = typeof WeakMap === "function" ? new WeakMap() : null;
  function remember(video, engine) {
    if (engines) engines.set(video, engine);
    video.__xuperMediaEngine = engine;
    if (engine && engine.kind === "hls") {
      window.__xuperHls = engine.instance;
      window.__xuperMediaActiveVideo = video;
    } else if (window.__xuperMediaActiveVideo === video) {
      window.__xuperHls = null;
      window.__xuperMediaActiveVideo = null;
    }
  }
  function current(video) {
    return (engines && engines.get(video)) || video.__xuperMediaEngine || null;
  }
  function sourceFor(video, url) {
    if (!/^blob:/i.test(String(url || ""))) return url;
    return video.__xuperSourceUrl || "";
  }
  function setStatus(message) {
    var el = document.getElementById("player-status");
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-active", !!message);
  }
  function emitLevels(hls) {
    try {
      var levels = (hls && Array.isArray(hls.levels) ? hls.levels : []).map(function (lv, idx) {
        return {
          index: idx,
          width: Number(lv.width || 0),
          height: Number(lv.height || 0),
          bitrate: Number(lv.bitrate || 0),
          isVideo: Number(lv.height || 0) > 0 || Number(lv.width || 0) > 0
        };
      });
      window.dispatchEvent(new CustomEvent("xuper-hls-levels", {
        detail: { levels: levels, current: hls ? hls.currentLevel : -1 }
      }));
    } catch (_) {}
  }
  function pickHighestVideoLevel(hls) {
    if (!hls || !Array.isArray(hls.levels) || !hls.levels.length) return -1;
    var bestIdx1080 = -1, bestScore1080 = -1;
    var bestIdxAny = -1, bestScoreAny = -1;
    for (var i = 0; i < hls.levels.length; i++) {
      var lv = hls.levels[i];
      var h = Number(lv && lv.height || 0);
      var w = Number(lv && lv.width || 0);
      var br = Number(lv && lv.bitrate || 0);
      if (h === 0 && w === 0) continue;
      var score = (h * 1000000) + (w * 1000) + Math.round(br / 1000);
      if (h <= 1088 && score > bestScore1080) {
        bestScore1080 = score;
        bestIdx1080 = i;
      }
      if (score > bestScoreAny) {
        bestScoreAny = score;
        bestIdxAny = i;
      }
    }
    return bestIdx1080 >= 0 ? bestIdx1080 : bestIdxAny;
  }
  function clearMediaWatchdog(video) {
    if (!video || !video.__xuperLiveWatchdog) return;
    var w = video.__xuperLiveWatchdog;
    video.__xuperLiveWatchdog = null;
    try { clearInterval(w.timer); } catch (_) {}
  }
  function startLiveWatchdog(video, loadSeq, opts) {
    clearMediaWatchdog(video);
    var w = {
      timer: null,
      createdAt: Date.now(),
      lastT: Number(video.currentTime) || 0,
      lastAt: Date.now(),
      lastDec: Number(video.webkitDecodedFrameCount || 0),
      lastDecAt: Date.now(),
      lastActAt: 0,
      recoveries: 0
    };
    video.__xuperLiveWatchdog = w;
    w.timer = setInterval(function () {
      if (video.__xuperLoadSeq !== loadSeq || video.__xuperLiveWatchdog !== w) {
        clearMediaWatchdog(video);
        return;
      }
      var eng = current(video);
      if (!eng || !eng.instance) return;
      var now = Date.now();
      var t = Number(video.currentTime) || 0;
      var dec = Number(video.webkitDecodedFrameCount || 0);
      try {
        if (video.paused || video.ended || now - w.createdAt < 7000) {
          w.lastT = t; w.lastAt = now; w.lastDec = dec; w.lastDecAt = now;
          return;
        }
        if (Math.abs(t - w.lastT) > 0.05) { w.lastT = t; w.lastAt = now; }
        if (dec !== w.lastDec) { w.lastDec = dec; w.lastDecAt = now; }
        var timeStalled = now - w.lastAt >= 4500;
        var framesStalled = Number(video.videoWidth) > 0 && now - w.lastDecAt >= 6500;
        if ((!timeStalled && !framesStalled) || now - w.lastActAt < 4000) return;
        w.lastActAt = now;
        var jumped = false;
        try {
          if (video.buffered && video.buffered.length) {
            for (var i = 0; i < video.buffered.length; i++) {
              var bs = video.buffered.start(i);
              if (bs > t + 0.25) {
                video.currentTime = bs + 0.06;
                jumped = true;
                break;
              }
            }
          }
        } catch (_) {}
        if (jumped) {
          w.lastT = Number(video.currentTime) || 0;
          w.lastAt = Date.now();
          play(video);
          return;
        }
        if (eng.kind === "hls") {
          var h = eng.instance;
          w.recoveries++;
          if (w.recoveries >= 3 && opts && typeof opts.reload === "function") {
            w.recoveries = 0;
            opts.reload();
            return;
          }
          var livePos = Number(h && h.liveSyncPosition);
          if (isFinite(livePos) && livePos > t + 0.5) {
            try {
              video.currentTime = livePos + 0.05;
              w.lastT = Number(video.currentTime) || 0;
              w.lastAt = Date.now();
              play(video);
            } catch (_) {}
            try { if (h && typeof h.startLoad === "function") h.startLoad(); } catch (_) {}
            return;
          }
          try { if (h && typeof h.startLoad === "function") h.startLoad(); } catch (_) {}
          try { if (h && typeof h.recoverMediaError === "function") h.recoverMediaError(); } catch (_) {}
          return;
        }
        if (eng.kind === "mpegts") {
          try { if (eng.instance && typeof eng.instance.seekToLiveEdge === "function") eng.instance.seekToLiveEdge(); } catch (_) {}
        }
      } catch (_) {}
    }, 1000);
  }
  function stop(video) {
    if (!video || video.__xuperStopping) return;
    try {
      if (video.__xuperAudioOnlyTimer) {
        clearTimeout(video.__xuperAudioOnlyTimer);
        video.__xuperAudioOnlyTimer = null;
      }
    } catch (_) {}
    clearMediaWatchdog(video);
    var engine = current(video);
    remember(video, null);
    if (engine) {
      video.__xuperStopping = true;
      try {
        try { if (engine.kind === "hls") engine.instance.destroy(); } catch (e) {}
        if (engine.kind === "mpegts") {
          var inst = engine.instance;
          /* Cada llamada va por separado: si pause() falla con el MediaSource
             ya cerrado, destroy() debe ejecutarse igualmente para detener el
             bucle de appendBuffer/SourceBuffer removed. */
          try { inst.pause(); } catch (e) {}
          try { inst.unload(); } catch (e) {}
          try { inst.detachMediaElement(); } catch (e) {}
          try { inst.destroy(); } catch (e) {}
        }
        try {
          video.__xtInternalReset = true;
          video.removeAttribute("src");
          video.load();
        } catch (e) {} finally {
          video.__xtInternalReset = false;
        }
      } finally {
        video.__xuperStopping = false;
      }
    }
    emitLevels(null);
  }
  function play(video) {
    try {
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function readPlayerPrefs() {
    try {
      var p = JSON.parse(window.localStorage.getItem("xuper_player_prefs_v1") || "null") || {};
      var codec = String(p.codec || "auto").toLowerCase();
      return {
        player: Number(p.player) === 2 ? 2 : 1,
        codec: codec === "h264" ? "h264" : (codec === "original" ? "original" : "auto")
      };
    } catch (e) {
      return { player: 1, codec: "auto" };
    }
  }
  function wantsTranscode() {
    var p = readPlayerPrefs();
    return p.codec === "h264" || (p.codec !== "original" && p.player === 2);
  }
  function needsGateway(url) {
    var s = String(url || "");
    return /^(?:rtsp|rtsps|rtmp|rtmps|ftp|sftp|smb|file):/i.test(s) || /^\\\\/.test(s) || /\.mpd(?:$|[?#])/i.test(s);
  }
  function liveSid(video) {
    if (!video.__xuperLiveSid) video.__xuperLiveSid = Math.random().toString(16).slice(2, 10);
    return video.__xuperLiveSid;
  }
  function resolveMovieRelay(video, url, options) {
    if (video.__xuperRelayPending === url) return;
    video.__xuperRelayPending = url;
    var svcBase = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
    /* Si el servicio no responde, se reproduce directo en vez de quedarse
       esperando indefinidamente. */
    var settled = false;
    var timeout = setTimeout(function () {
      if (settled) return;
      settled = true;
      video.__xuperRelayPending = "";
      load(video, url, Object.assign({}, options, { skipRelay: true }));
    }, 15000);
    fetch(svcBase + "/resolveMovie?q=" + encodeURIComponent(JSON.stringify({ url: url, video: "h264" })))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (video.__xuperRelayPending !== url) return;
        video.__xuperRelayPending = "";
        var value = data && (data.proxyPath ? data : data.value);
        var next = value && value.proxyPath;
        if (!next) {
          load(video, url, Object.assign({}, options, { skipRelay: true }));
          return;
        }
        if (window.__xuperSetRelayState) window.__xuperSetRelayState(next, 0);
        load(video, next, Object.assign({}, options, { skipRelay: true, sourceUrl: url }));
      })
      .catch(function () {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (video.__xuperRelayPending !== url) return;
        video.__xuperRelayPending = "";
        load(video, url, Object.assign({}, options, { skipRelay: true }));
      });
  }
  function tryDirectVod(video, url, options) {
    /* Intento directo sin FFmpeg para contenedores nativos. Si el vídeo falla,
       se queda sin audio o sin imagen, se pasa al relay automáticamente. */
    var guard = { url: url, seq: 0, done: false, poll: null, timer: null, settle: null };
    function cleanup() {
      try { video.removeEventListener("error", onError); } catch (_) {}
      if (guard.timer) { clearTimeout(guard.timer); guard.timer = null; }
      if (guard.poll) { clearInterval(guard.poll); guard.poll = null; }
      if (guard.settle) { clearTimeout(guard.settle); guard.settle = null; }
    }
    function fallback() {
      if (guard.done) return;
      if (video.__xuperDirectGuard !== guard) return;
      if (video.__xuperLoadSeq !== guard.seq) { cleanup(); return; }
      guard.done = true;
      cleanup();
      video.__xuperDirectGuard = null;
      resolveMovieRelay(video, url, options);
    }
    function onError() {
      if (video.__xuperLoadSeq !== guard.seq) { cleanup(); return; }
      fallback();
    }
    function check() {
      if (guard.done) return;
      if (video.__xuperLoadSeq !== guard.seq) { cleanup(); return; }
      var rs = Number(video.readyState) || 0;
      var t = Number(video.currentTime) || 0;
      if (rs >= 2 && t > 0.5 && Number(video.videoWidth) === 0) { fallback(); return; }
      var aud = Number(video.webkitAudioDecodedByteCount);
      if (rs >= 2 && t > 0.5 && !video.paused && !video.muted && Number(video.volume) > 0 && isFinite(aud) && aud === 0) fallback();
    }
    video.addEventListener("error", onError);
    video.__xuperDirectGuard = guard;
    load(video, url, Object.assign({}, options, { skipRelay: true, directVod: true }));
    guard.seq = video.__xuperLoadSeq;
    guard.timer = setTimeout(function () {
      guard.timer = null;
      check();
      if (guard.done) return;
      guard.poll = setInterval(check, 1000);
      guard.settle = setTimeout(function () {
        if (!guard.done && video.__xuperLoadSeq === guard.seq) {
          var rs = Number(video.readyState) || 0;
          if (rs < 2) fallback();
        }
        if (guard.poll) { clearInterval(guard.poll); guard.poll = null; }
      }, 12000);
    }, 4500);
  }
  function scheduleAudioOnlyNotice(video, seq) {
    /* Emisoras que solo traen pista de audio: tras 9 s avisar en vez de dejar
       el mensaje "Conectando con el vídeo..." de forma indefinida. */
    try {
      if (video.__xuperAudioOnlyTimer) clearTimeout(video.__xuperAudioOnlyTimer);
    } catch (_) {}
    video.__xuperAudioOnlyTimer = setTimeout(function () {
      video.__xuperAudioOnlyTimer = null;
      if (!video || video.__xuperLoadSeq !== seq) return;
      try {
        if (!current(video) || video.paused || video.readyState < 2) return;
        if (Number(video.videoWidth) > 0) return;
        var aud = Number(video.webkitAudioDecodedByteCount || 0);
        var vid = Number(video.webkitVideoDecodedByteCount || 0);
        if (aud > 0 && vid === 0) setStatus("Este canal solo emite audio (sin vídeo).");
      } catch (_) {}
    }, 9000);
  }
  function load(video, url, options) {
    options = options || {};
    if (!video || !url) return;
    url = sourceFor(video, url);
    if (!url) return;
    var loadSeq = video.__xuperLoadSeq = (video.__xuperLoadSeq || 0) + 1;
    clearMediaWatchdog(video);
    if (!options._watchdogReload) video.__xuperWatchdogReloads = 0;
    var liveWatchdogOpts = null;
    if (options.isLive && !/(?:^|\s)live-preview-video(?:\s|$)/.test(String(video.className || ""))) {
      liveWatchdogOpts = {
        reload: function () {
          if (video.__xuperLoadSeq !== loadSeq) return;
          var attempt = (video.__xuperWatchdogReloads || 0) + 1;
          if (attempt > 4) return;
          video.__xuperWatchdogReloads = attempt;
          load(video, url, Object.assign({}, options, { _watchdogReload: true }));
        }
      };
    }
    if (!/^blob:/i.test(String(url))) video.__xuperSourceUrl = url;
    /* Un canal nuevo reinicia el intento de vuelta al modo directo; la propia
       vuelta (misma URL) no, para no entrar en un bucle entre motores. */
    if (!/\/liveTs\?/i.test(String(url)) && video.__xuperLastDirectUrl !== url) {
      video.__xuperLastDirectUrl = url;
      video.__xuperDirectFallbackTried = false;
      video.__xuperLiveRetries = 0;
    }
    video.__xuperLiveTsUrl = /\/liveTs\?/i.test(url) ? url : "";
    var gateway = needsGateway(url) || needsGateway(options.sourceUrl);
    /* La vista previa de la pantalla de inicio no debe transcodificar cada
       canal enfocado: usa HLS directo (una sola instancia, sin FFmpeg). */
    if (!gateway && /(?:^|\s)live-preview-video(?:\s|$)/.test(String(video.className || ""))) options.forceDirect = true;
    var isLocalStream = /^https?:\/\/127\.0\.0\.1(?::\d+)?(?:\/|$)/i.test(url);
    if (isLocalStream) {
      try { if (video.crossOrigin !== "anonymous") video.crossOrigin = "anonymous"; } catch (_) {}
    }
    if ((options.isLive || gateway) && !options.forceDirect && (wantsTranscode() || gateway) && !/\/liveTs\?/i.test(url)) {
      var svcBase = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
      var onError = options.onError;
      var original = String(options.sourceUrl || "");
      var src = url;
      var directUrl = url;
      var alt = "";
      if (gateway) {
        if (/^[a-z][a-z0-9+.-]*:\/\//i.test(original) || /^\\\\/.test(original)) src = original;
      } else if (options.xtream && /^https?:\/\//i.test(original)) {
        var tsSource = /\.m3u8(?:$|[?#])/i.test(original) ? original.replace(/\.m3u8/i, ".ts") : original;
        if (tsSource !== url) {
          src = tsSource;
          alt = url;
        }
      }
      url = svcBase + "/liveTs?src=" + encodeURIComponent(src) + (alt ? "&alt=" + encodeURIComponent(alt) : "") + "&sid=" + liveSid(video);
      video.__xuperLiveTsUrl = url;
      options = { isHls: false, isLive: true, forceTs: true, mime: "video/mp2t", onError: onError, sourceUrl: original, xtream: options.xtream, directFallbackUrl: directUrl };
    }
    if (!options.isLive && !options.isHls && !options.skipRelay && wantsTranscode() && /^https?:\/\//i.test(url) && !/\.m3u8(?:$|[?#])/i.test(url) && !/^https?:\/\/127\.0\.0\.1(?::\d+)?(?:\/|$)/i.test(url)) {
      /* MP4/WebM suelen reproducirse nativamente en Chromium: se intenta
         directo primero y solo se usa el relay si el formato o el audio no
         son compatibles. */
      if (!options.forceRelay && readPlayerPrefs().codec === "auto" && /\.(?:mp4|m4v|webm)(?:$|[?#])/i.test(url)) {
        tryDirectVod(video, url, options);
        return;
      }
      resolveMovieRelay(video, url, options);
      return;
    }
    stop(video);
    scheduleAudioOnlyNotice(video, loadSeq);
    video.preload = "auto";
    video.__xtInternalReset = true;
    try {
      video.removeAttribute("src");
      while (video.firstChild) video.removeChild(video.firstChild);
    } finally {
      video.__xtInternalReset = false;
    }
    var isHls = !options.forceTs && (!!options.isHls || /\.m3u8(?:$|[?#])/i.test(url) || /mpegurl/i.test(options.mime || ""));
    if (isHls && (!window.Hls || !window.Hls.isSupported())) {
      if (typeof options.onError === "function") {
        options.onError("No se pudo iniciar HLS.js en este equipo.");
      }
      return;
    }
    if (isHls && window.Hls && window.Hls.isSupported()) {
      var hls = new window.Hls({
        enableWorker: true,
        lowLatencyMode: false,
        capLevelToPlayerSize: false,
        abrEwmaDefaultEstimate: 6000000,
        startFragPrefetch: true,
        startLevel: -1,
        /* La lista en vivo del proveedor solo trae ~6 segmentos (30 s):
           3 segmentos de retraso (15 s) deja margen para que el mas viejo
           no desaparezca antes de descargarlo. */
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 8,
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        backBufferLength: 30,
        frontBufferFlushThreshold: 90,
        maxBufferHole: 1.5,
        nudgeOffset: 0.15,
        nudgeMaxRetry: 12,
        highBufferWatchdogPeriod: 2,
        maxStarvationDelay: 4,
        maxFragLookUpTolerance: 0.25,
        manifestLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: 6,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: 6,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 8,
        fragLoadingRetryDelay: 500
      });
      var netRetries = 0;
      var mediaRetries = 0;
      remember(video, { kind: "hls", instance: hls });
      hls.on(window.Hls.Events.ERROR, function (event, data) {
        if (!data) return;
        // Auto-unstuck non-fatal bufferStalledError ONLY when there is a real forward PTS gap
        if (!data.fatal && data.details === "bufferStalledError" && !video.paused) {
          try {
            var cur = video.currentTime || 0;
            if (video.buffered && video.buffered.length) {
              for (var bi = 0; bi < video.buffered.length; bi++) {
                var bs = video.buffered.start(bi);
                if (bs > cur + 0.1 && bs - cur < 10.0) {
                  video.currentTime = bs + 0.05;
                  play(video);
                  return;
                }
              }
            }
          } catch (_) {}
          return;
        }
        if (!data.fatal) return;
        var httpCode = Number((data.response && data.response.code) || 0);
        if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR && netRetries < 8 && !(data.details === "manifestLoadError" && httpCode >= 400)) {
          netRetries++;
          try { hls.startLoad(); return; } catch (e) {}
        }
        if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 5) {
          mediaRetries++;
          try { hls.recoverMediaError(); return; } catch (e) {}
        }
        if (typeof options.onError === "function") {
          options.onError("Error HLS: " + (data.details || data.type || "fatal") + (httpCode ? " (" + httpCode + ")" : ""));
        }
      });
      hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
        /* Never force hls.currentLevel during MANIFEST_PARSED (it flushes live buffers
           and can wedge single-track channels like ESPN Premium on "Cargando vídeo...").
           Instead, gently prefer the highest video level via nextLevel only when multiple
           video renditions exist, or avoid selecting an audio-only variant. */
        var videoLevels = (hls.levels || []).filter(function (lv) {
          return Number(lv && lv.height || 0) > 0 || Number(lv && lv.width || 0) > 0;
        });
        var best = pickHighestVideoLevel(hls);
        if (best >= 0) {
          if (videoLevels.length > 1) {
            try { hls.nextLevel = best; } catch (_) {}
          } else if (hls.levels && hls.levels.length > 1) {
            // Single video level + audio-only track: cap ABR to start on the video track without flushing
            try { hls.loadLevel = best; } catch (_) {}
          }
        }
        emitLevels(hls);
        play(video);
      });
      hls.on(window.Hls.Events.LEVEL_SWITCHED, function () {
        emitLevels(hls);
      });
      /* mpegts/HLS llaman internamente a video.removeAttribute("src") o
         video.load() al engancharse; el interceptor no debe confundirlo con
         un cierre de reproducción y destruir el motor recién creado. */
      video.__xuperMediaAttachGuard = true;
      try {
        hls.attachMedia(video);
        hls.loadSource(url);
      } finally {
        video.__xuperMediaAttachGuard = false;
      }
      if (liveWatchdogOpts) startLiveWatchdog(video, loadSeq, liveWatchdogOpts);
      video.classList.add("is-active");
      return;
    }
    var isTransportStream = /\.(?:ts|m2ts)(?:$|[?#])/i.test(url) || /\/liveTs\?/i.test(url) || /video\/mp2t/i.test(options.mime || "");
    if (isTransportStream && window.mpegts && window.mpegts.isSupported()) {
      var alreadyTranscoded = /\/liveTs\?/i.test(url);
      var fallbackToLiveTranscode = function () {
        if (alreadyTranscoded) return false;
        var svcBase = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
        var tcUrl = svcBase + "/liveTs?src=" + encodeURIComponent(url);
        load(video, tcUrl, { isHls: false, isLive: true, mime: "video/mp2t", onError: options.onError });
        return true;
      };
      var tsIsLive = !!options.isLive || /\/liveTs\?/i.test(url);
      var tsPlayer = window.mpegts.createPlayer({
        type: "mpegts",
        isLive: tsIsLive,
        url: url
      }, {
        /* El worker de mpegts hace sus XHR fuera de la ventana y no recibe el
           token local de desktop-local-auth; /liveTs respondía 403 y el canal
           se quedaba reintentando. Sin worker la petición sale con el token. */
        enableWorker: !alreadyTranscoded,
        enableStashBuffer: true,
        stashInitialSize: tsIsLive ? 512 : 1024,
        lazyLoad: !tsIsLive,
        liveBufferLatencyChasing: false,
        liveBufferLatencyMaxLatency: 12,
        liveBufferLatencyMinRemain: 3.0
      });
      remember(video, { kind: "mpegts", instance: tsPlayer });
      var liveRetries = Number(video.__xuperLiveRetries) || 0;
      var retryScheduled = false;
      tsPlayer.on(window.mpegts.Events.ERROR, function (type, detail, info) {
        if (video.__xuperLoadSeq !== loadSeq) return;
        if (!alreadyTranscoded && /MediaError|Decode|Codec|Format/i.test(String(type) + " " + String(detail))) {
          if (fallbackToLiveTranscode()) return;
        }
        if (alreadyTranscoded && /NetworkError|MediaError/i.test(String(type))) {
          var status = Number((info && (info.code || info.status)) || 0);
          /* Detener mpegts de forma síncrona: si se deja para setTimeout,
             mpegts sigue reintentando appendBuffer sobre un SourceBuffer
             eliminado y llena el log/renderer en pocos segundos. */
          stop(video);
          if (liveRetries < 2 && !retryScheduled) {
            liveRetries++;video.__xuperLiveRetries=liveRetries;
            retryScheduled = true;
            setStatus(status === 502
              ? "El proveedor rechazó la conexión (posible límite de conexiones). Reintentando…"
              : "Se cortó la señal del canal. Reintentando…");
            setTimeout(function () {
              retryScheduled = false;
              if (video.__xuperLoadSeq !== loadSeq) return;
              load(video, url, {
                isLive: true,
                forceTs: true,
                mime: "video/mp2t",
                onError: options.onError,
                sourceUrl: options.sourceUrl,
                xtream: options.xtream,
                directFallbackUrl: options.directFallbackUrl
              });
            }, 3500 + liveRetries * 2500);
            return;
          }
          /* El modo completo (FFmpeg) no logró abrir: se prueba una vez el
             modo directo HLS, que suele funcionar aunque el relay falle. */
          if (options.directFallbackUrl && !video.__xuperDirectFallbackTried) {
            video.__xuperDirectFallbackTried = true;
            setStatus("El modo completo no abrió; probando el modo directo.");
            setTimeout(function () {
              if (video.__xuperLoadSeq !== loadSeq) return;
              load(video, options.directFallbackUrl, { isLive: true, isHls: true, forceDirect: true, skipRelay: true, onError: options.onError, sourceUrl: options.sourceUrl });
            }, 700);
            return;
          }
          setStatus("No se pudo abrir el canal. Intenta de nuevo en unos segundos.");
        }
        if (typeof options.onError === "function") {
          options.onError("Error MPEG-TS: " + String(detail || type || "reproducción"));
        }
      });
      if (!alreadyTranscoded) {
        var onDecodeErr = function () {
          if (video.error && video.error.code === 3 && current(video) && current(video).instance === tsPlayer) {
            video.removeEventListener("error", onDecodeErr);
            fallbackToLiveTranscode();
          }
        };
        video.addEventListener("error", onDecodeErr);
      } else {
        /* /liveTs puede fallar al arrancar (FFmpeg aún sin datos, 502 o
           «Empty src attribute»): reintentar antes de dejarlo congelado. */
        var onTsVideoErr = function () {
          if (video.__xuperLoadSeq !== loadSeq) return;
          if (!video.error || (video.error.code !== 3 && video.error.code !== 4)) return;
          video.removeEventListener("error", onTsVideoErr);
          if (liveRetries >= 2 || retryScheduled) {
            if (options.directFallbackUrl && !video.__xuperDirectFallbackTried) {
              video.__xuperDirectFallbackTried = true;
              setStatus("El modo completo no abrió; probando el modo directo.");
              setTimeout(function () {
                if (video.__xuperLoadSeq !== loadSeq) return;
                load(video, options.directFallbackUrl, { isLive: true, isHls: true, forceDirect: true, skipRelay: true, onError: options.onError, sourceUrl: options.sourceUrl });
              }, 700);
            }
            return;
          }
          liveRetries++;video.__xuperLiveRetries=liveRetries;
          retryScheduled = true;
          setStatus("Reintentando señal…");
          setTimeout(function () {
            retryScheduled = false;
            if (video.__xuperLoadSeq !== loadSeq) return;
            load(video, url, {
              isLive: true,
              forceTs: true,
              mime: "video/mp2t",
              onError: options.onError,
              sourceUrl: options.sourceUrl,
              xtream: options.xtream,
              directFallbackUrl: options.directFallbackUrl
            });
          }, 2500);
        };
        video.addEventListener("error", onTsVideoErr);
      }
      /* mpegts.attachMediaElement() hace src="", removeAttribute("src") y
         load() sobre el vídeo. Sin este guard el interceptor llamaba a stop()
         y destruía el Player recién creado a mitad de attachMediaElement:
         el motor quedaba huérfano y llenaba el log con appendBuffer sobre un
         SourceBuffer ya eliminado. */
      video.__xuperMediaAttachGuard = true;
      try {
        tsPlayer.attachMediaElement(video);
        tsPlayer.load();
        video.classList.add("is-active");
        var p = tsPlayer.play();
        if (p && p.catch) p.catch(function () {});
      } finally {
        video.__xuperMediaAttachGuard = false;
      }
      if (tsIsLive && liveWatchdogOpts) startLiveWatchdog(video, loadSeq, liveWatchdogOpts);
      return;
    }
    video.src = url;
    video.load();
    video.classList.add("is-active");
    play(video);
    if (liveWatchdogOpts) startLiveWatchdog(video, loadSeq, liveWatchdogOpts);
  }
  window.XuperDesktopMedia = { load: load, stop: stop, current: current, pickHighestVideoLevel: pickHighestVideoLevel };
})();
