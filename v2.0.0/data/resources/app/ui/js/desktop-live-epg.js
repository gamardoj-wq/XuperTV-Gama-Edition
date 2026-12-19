(function () {
  "use strict";
  /* Fase 3: EPG y catch-up para la TV en vivo Xtream.
     - Mientras se recorre la lista de canales del reproductor, muestra
       «Ahora / Después» del canal enfocado usando get_short_epg (con caché).
     - Marca los canales con archivo y abre un selector de programas pasados
       con la tecla C. Al elegir uno se genera la URL de timeshift y se
       reproduce en el reproductor normal. */
  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  var EPG_TTL = 5 * 60 * 1000;
  var epgCache = {};
  var pollTimer = null;
  var fetchTimer = null;
  var currentRow = null;
  var currentKey = "";
  var overlay = null;
  var overlayOpen = false;
  var overlayChannel = null;
  var overlayPrograms = [];
  var overlayRows = [];
  var overlayFocus = 0;
  var overlayTitle = null;
  var overlaySub = null;
  var overlayList = null;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function svc(payload, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", SERVICE + "/xtreamApi?q=" + encodeURIComponent(JSON.stringify(payload)), true);
    xhr.timeout = 60000;
    xhr.onload = function () {
      var data = null;
      try { data = JSON.parse(xhr.responseText || "{}"); } catch (e) {}
      if (!data) return cb(new Error("Respuesta inválida del servicio Xtream"));
      if (data.returnValue === false) return cb(new Error(data.errorText || "El servidor Xtream rechazó la petición"));
      cb(null, data);
    };
    xhr.onerror = function () { cb(new Error("No se pudo conectar con el servicio local")); };
    xhr.ontimeout = function () { cb(new Error("El servidor Xtream tardó demasiado")); };
    xhr.send();
  }

  function channels() {
    return (window.__xuper && window.__xuper.channels) || [];
  }

  function channelListOpen() {
    var list = document.getElementById("player-channels");
    return !!(list && list.classList.contains("is-active"));
  }

  function focusedRow() {
    var focused = window.X && window.X.focus;
    return focused && focused.classList && focused.classList.contains("pc-row") ? focused : null;
  }

  function channelOf(row) {
    var index = row && row._channel;
    return typeof index === "number" ? channels()[index] : null;
  }

  function epgKey(channel) {
    return String(channel.channelCode || channel.xtreamId || channel.id || channel.name || "");
  }

  function readShortEpg(channel, cb) {
    var key = epgKey(channel);
    var cached = epgCache[key];
    if (cached && Date.now() - cached.at < EPG_TTL) return cb(null, cached.items);
    var payload = {};
    for (var k in channel.xtream) if (Object.prototype.hasOwnProperty.call(channel.xtream, k)) payload[k] = channel.xtream[k];
    payload.op = "shortEpg";
    payload.id = channel.xtreamId;
    payload.limit = 4;
    svc(payload, function (err, data) {
      if (err) return cb(err);
      var items = Array.isArray(data) ? data : [];
      epgCache[key] = { at: Date.now(), items: items };
      cb(null, items);
    });
  }

  function applyRowEpg(row, channel, items) {
    var epg = row.querySelector(".epg");
    if (!epg) return;
    var text = "";
    if (items && items[0]) text = "Ahora: " + items[0].title;
    else if (channel.now) text = "Ahora: " + channel.now;
    if (items && items[1]) text += (text ? " · " : "") + "Después: " + items[1].title;
    else if (channel.next) text += (text ? " · " : "") + "Después: " + channel.next;
    if (!text) return;
    epg.textContent = text;
    row.__xpEpgText = text;
  }

  function decorateRow(row, channel) {
    if (!row || !channel) return;
    if (channel.tvArchive && !row.querySelector(".xp-catchup-hint")) {
      row.appendChild(el("span", "xp-catchup-hint", "C · Catch-up"));
    }
    if (channel.xtream && channel.xtreamId) {
      if (fetchTimer) clearTimeout(fetchTimer);
      fetchTimer = setTimeout(function () {
        fetchTimer = null;
        readShortEpg(channel, function (err, items) {
          if (err || !row.isConnected || !row.classList.contains("is-focused")) return;
          applyRowEpg(row, channel, items);
        });
      }, 450);
    } else {
      applyRowEpg(row, channel, null);
    }
  }

  function poll() {
    if (overlayOpen) return;
    if (!window.X || window.X.screen !== "player" || window.X.playerMode !== "live" || !channelListOpen()) {
      currentRow = null;
      currentKey = "";
      return;
    }
    var row = focusedRow();
    if (!row) {
      currentRow = null;
      currentKey = "";
      return;
    }
    var channel = channelOf(row);
    if (!channel) return;
    var key = epgKey(channel);
    if (row === currentRow && key === currentKey) {
      if (row.__xpEpgText) {
        var epg = row.querySelector(".epg");
        if (epg && epg.textContent !== row.__xpEpgText) epg.textContent = row.__xpEpgText;
      }
      return;
    }
    currentRow = row;
    currentKey = key;
    decorateRow(row, channel);
  }

  /* ------------------------------------------------------------------ */
  /* Selector de catch-up                                               */
  /* ------------------------------------------------------------------ */

  function parseTime(value) {
    var text = String(value || "").trim();
    if (!text) return 0;
    var date = new Date(text.indexOf("T") >= 0 ? text : text.replace(" ", "T"));
    return isNaN(date.getTime()) ? 0 : Math.floor(date.getTime() / 1000);
  }

  function normalizePrograms(items) {
    var now = Math.floor(Date.now() / 1000);
    var out = [];
    (items || []).forEach(function (item) {
      var start = Number(item.startTimestamp) || parseTime(item.start);
      var stop = Number(item.endTimestamp) || parseTime(item.end);
      if (!start || start >= now) return;
      out.push({
        title: item.title || "Programa",
        description: item.description || "",
        start: start,
        stop: stop || start + 3600,
        startText: String(item.start || ""),
        stopText: String(item.end || item.stop || "")
      });
    });
    out.sort(function (a, b) { return b.start - a.start; });
    return out.slice(0, 200);
  }

  function formatTime(timestamp) {
    if (!timestamp) return "--:--";
    var date = new Date(timestamp * 1000);
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function formatDay(timestamp) {
    if (!timestamp) return "";
    var date = new Date(timestamp * 1000);
    var today = new Date();
    if (date.toDateString() === today.toDateString()) return "Hoy";
    var yesterday = new Date(today.getTime() - 86400000);
    if (date.toDateString() === yesterday.toDateString()) return "Ayer";
    return date.getDate() + "/" + (date.getMonth() + 1);
  }

  function buildOverlay() {
    if (overlay) return;
    overlay = el("div", "xt-catch-overlay");
    var panel = el("div", "xt-catch-panel");
    var head = el("div", "xt-catch-head");
    overlayTitle = el("div", "xt-catch-title", "Catch-up");
    overlaySub = el("div", "xt-catch-sub", "");
    head.appendChild(overlayTitle);
    head.appendChild(overlaySub);
    panel.appendChild(head);
    overlayList = el("div", "xt-catch-list");
    panel.appendChild(overlayList);
    panel.appendChild(el("div", "xt-catch-foot", "OK Reproducir · Back Cerrar"));
    overlay.appendChild(panel);
    (document.getElementById("app") || document.body).appendChild(overlay);
  }

  function paintPrograms() {
    for (var i = 0; i < overlayRows.length; i++) {
      overlayRows[i].classList.toggle("is-focused", i === overlayFocus);
    }
    var row = overlayRows[overlayFocus];
    if (row) {
      try { row.scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
  }

  function renderPrograms() {
    if (!overlayList) return;
    overlayList.innerHTML = "";
    overlayRows = [];
    overlayFocus = 0;
    if (!overlayPrograms.length) {
      overlayList.appendChild(el("div", "xt-catch-empty", "No hay programas pasados disponibles para este canal."));
      return;
    }
    overlayPrograms.forEach(function (program, index) {
      var row = el("div", "xt-catch-row");
      row.appendChild(el("span", "xt-catch-day", formatDay(program.start)));
      row.appendChild(el("span", "xt-catch-time", formatTime(program.start) + "–" + formatTime(program.stop)));
      row.appendChild(el("span", "xt-catch-name", program.title));
      row.addEventListener("mouseenter", function () { overlayFocus = index; paintPrograms(); });
      row.addEventListener("click", function () {
        overlayFocus = index;
        paintPrograms();
        playProgram(program);
      });
      overlayList.appendChild(row);
      overlayRows.push(row);
    });
    paintPrograms();
    overlaySub.textContent = overlayPrograms.length + " programas disponibles · " + (overlayChannel.name || "");
  }

  function openCatchup(channel) {
    if (!channel || !channel.xtream || !channel.xtreamId) return;
    buildOverlay();
    overlayOpen = true;
    overlayChannel = channel;
    overlayPrograms = [];
    overlayRows = [];
    overlayFocus = 0;
    overlay.classList.add("is-open");
    overlayTitle.textContent = "Catch-up · " + (channel.name || ("Canal " + channel.xtreamId));
    overlaySub.textContent = "Cargando guía de programas…";
    overlayList.innerHTML = "";
    var payload = {};
    for (var k in channel.xtream) if (Object.prototype.hasOwnProperty.call(channel.xtream, k)) payload[k] = channel.xtream[k];
    payload.op = "fullEpg";
    payload.id = channel.xtreamId;
    svc(payload, function (err, data) {
      if (!overlayOpen || overlayChannel !== channel) return;
      if (err) {
        overlaySub.textContent = "No se pudo cargar la guía: " + err.message;
        return;
      }
      overlayPrograms = normalizePrograms(data);
      renderPrograms();
    });
  }

  function closeCatchup() {
    overlayOpen = false;
    if (overlay) overlay.classList.remove("is-open");
    if (currentRow && window.__xuper && window.__xuper.focus) window.__xuper.focus(currentRow);
  }

  /* El panel escribe la hora de inicio en su propio reloj: si el EPG trae el
     texto original, se usa tal cual (convertido al formato de Xtream) para no
     desviar el programa por diferencias de zona horaria. */
  function catchupStartText(text) {
    var match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(text || ""));
    return match ? match[1] + "-" + match[2] + "-" + match[3] + ":" + match[4] + "-" + match[5] : "";
  }

  function probeStream(url, waitMs, cb) {
    var xhr = new XMLHttpRequest();
    var finished = false;
    function finish(bytes) {
      if (finished) return;
      finished = true;
      try { xhr.abort(); } catch (e) {}
      cb(bytes);
    }
    xhr.open("GET", url, true);
    xhr.responseType = "arraybuffer";
    xhr.timeout = waitMs;
    xhr.onprogress = function () {
      if (xhr.response && xhr.response.byteLength > 200000) finish(xhr.response.byteLength);
    };
    xhr.onload = function () { finish(xhr.response ? xhr.response.byteLength : 0); };
    xhr.onerror = xhr.ontimeout = function () { finish(0); };
    xhr.send();
  }

  function playProgram(program) {
    if (!overlayChannel || !program) return;
    if (!program.start || !program.stop) {
      overlaySub.textContent = "Este programa no tiene horario utilizable.";
      return;
    }
    var channel = overlayChannel;
    var duration = Math.max(1, Math.round((program.stop - program.start) / 60));
    var startValue = catchupStartText(program.startText) || program.start;
    var candidates = [
      { scheme: "legacy", extension: "ts" },
      { scheme: "rest", extension: "ts" },
      { scheme: "rest", extension: "m3u8" }
    ];
    (function tryCandidate(index) {
      if (index >= candidates.length) {
        overlaySub.textContent = "No se pudo abrir el catch-up con este proveedor.";
        return;
      }
      var candidate = candidates[index];
      overlaySub.textContent = "Probando catch-up (" + candidate.scheme + "/" + candidate.extension + ")…";
      svc({
        op: "url",
        type: "catchup",
        account: channel.xtream,
        id: channel.xtreamId,
        start: startValue,
        stop: program.stop,
        duration: duration,
        scheme: candidate.scheme,
        extension: candidate.extension
      }, function (err, data) {
        if (err || !data || !data.url) return tryCandidate(index + 1);
        var playUrl = SERVICE + "/liveTs?src=" + encodeURIComponent(data.url);
        probeStream(playUrl, 12000, function (bytes) {
          if (bytes <= 2000) return tryCandidate(index + 1);
          closeCatchup();
          if (window.__xuper && window.__xuper.playVod) {
            window.__xuper.playVod({
              id: "xt_catch_" + channel.xtreamId + "_" + program.start,
              title: (channel.name || "Canal") + " · " + program.title,
              kind: "catch-up",
              poster: channel.logo || "",
              streamUrl: playUrl
            });
          }
        });
      });
    })(0);
  }

  function handleOverlayKey(event) {
    var code = event.keyCode || event.which;
    var key = event.key || "";
    var isBack = code === 461 || code === 27 || code === 8 || key === "Back" || key === "GoBack" || key === "Escape";
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    if (isBack) return closeCatchup();
    var direction = code === 38 || code === 37 ? -1 : code === 40 || code === 39 ? 1 : 0;
    if (direction) {
      overlayFocus = Math.max(0, Math.min(overlayRows.length - 1, overlayFocus + direction));
      paintPrograms();
      return;
    }
    if (code === 13 || code === 32) playProgram(overlayPrograms[overlayFocus]);
  }

  function onKeyDown(event) {
    if (overlayOpen) {
      handleOverlayKey(event);
      return;
    }
    var code = event.keyCode || event.which;
    if (code !== 67) return;
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (!channelListOpen() || !focusedRow()) return;
    var channel = channelOf(focusedRow());
    if (!channel || !channel.xtream || !channel.tvArchive) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    openCatchup(channel);
  }

  var hintTimer = null;
  function showToast(message, duration) {
    var toast = document.getElementById("xp-player-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
      hintTimer = null;
    }, duration || 5200);
  }

  function isPlexChannel() {
    var channel = window.__xuper && window.__xuper.channels && window.__xuper.channels[window.X.channel];
    var text = String(channel && (channel.streamUrl || channel.channelCode || channel.group) || "");
    return /plex/i.test(text) || /plex/i.test(String(window.X.playerItem && window.X.playerItem.title || ""));
  }

  function bindPlexHint() {
    var video = document.getElementById("player-video");
    if (!video || video.__xpPlexHint) return;
    video.__xpPlexHint = true;
    video.addEventListener("error", function () {
      if (!video.error || video.error.code !== 4 || !isPlexChannel()) return;
      showToast("Plex TV está limitando las peticiones (HTTP 429). Espera unos minutos o usa tu propio token de Plex en Ajustes.");
    });
  }

  window.addEventListener("keydown", onKeyDown, true);
  pollTimer = setInterval(poll, 500);
  setInterval(bindPlexHint, 2000);
  bindPlexHint();
  window.__xuperLiveEpg = {
    openCatchup: openCatchup,
    close: closeCatchup,
    decorate: decorateRow,
    get: function () {
      return { open: overlayOpen, channel: overlayChannel ? overlayChannel.name : null, programs: overlayPrograms.length, focus: overlayFocus };
    }
  };
})();
