(function () {
  "use strict";
  /* Catálogo Xtream para PC (Fase 2):
     - Botón propio en la barra superior de inicio.
     - Superpuesto con pestañas Películas / Series, categorías, búsqueda,
       rejilla paginada y ficha lateral (temporadas y capítulos).
     - Los catálogos se piden al servicio local (xtreamApi) y se cachean.
     - Reproduce con window.__xuper.playVod, que abre el reproductor normal. */
  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  var PAGE = 60;

  var state = {
    open: false,
    accounts: [],
    accountIndex: 0,
    tab: "movie",
    catalog: null,
    categoryId: "",
    query: "",
    items: [],
    rendered: 0,
    visible: 0,
    selectedIndex: -1,
    detail: null,
    requestSeq: 0
  };
  var root = null;
  var parts = {};
  var focusEl = null;
  var catalogs = {};
  var details = {};
  var keyBound = false;
  var pendingDetailFocus = false;
  var suspendedVideos = [];
  var suspendGuard = null;
  var playback = null;
  var probeCache = {};
  var audioOverlay = null;
  var audioOpen = false;
  var audioRows = [];
  var audioFocus = 0;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function normalizeText(value) {
    var text = String(value || "").toLowerCase();
    try {
      return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    } catch (e) {
      return text;
    }
  }

  function svc(payload, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", SERVICE + "/xtreamApi?q=" + encodeURIComponent(JSON.stringify(payload)), true);
    xhr.timeout = 180000;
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

  function svcAt(method, payload, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", SERVICE + "/" + method + "?q=" + encodeURIComponent(JSON.stringify(payload || {})), true);
    xhr.timeout = 60000;
    xhr.onload = function () {
      var data = null;
      try { data = JSON.parse(xhr.responseText || "{}"); } catch (e) {}
      if (!data) return cb(new Error("Respuesta inválida del servicio " + method));
      if (data.returnValue === false) return cb(new Error(data.errorText || "El servicio rechazó la petición"));
      cb(null, data);
    };
    xhr.onerror = function () { cb(new Error("No se pudo conectar con el servicio local")); };
    xhr.ontimeout = function () { cb(new Error("El servicio local tardó demasiado")); };
    xhr.send();
  }

  function readAccounts() {
    var out = [];
    try {
      var list = JSON.parse(window.localStorage.getItem("xuper_m3u_addons") || "[]");
      if (!Array.isArray(list)) return out;
      for (var i = 0; i < list.length; i++) {
        var addon = list[i];
        if (!addon || !addon.xtream || !addon.xtream.server) continue;
        out.push({
          id: String(addon.id || addon.xtream.server + i),
          name: String(addon.name || ("Xtream " + (addon.xtream.user || ""))),
          server: String(addon.xtream.server || ""),
          port: String(addon.xtream.port || ""),
          user: String(addon.xtream.user || ""),
          pass: String(addon.xtream.pass || addon.xtream.password || ""),
          country: String(addon.xtream.country || ""),
          userAgent: String(addon.xtream.userAgent || ""),
          referrer: String(addon.xtream.referrer || ""),
          origin: String(addon.xtream.origin || "")
        });
      }
    } catch (e) {}
    return out;
  }

  function currentAccount() {
    return state.accounts[state.accountIndex] || null;
  }

  function accountPayload(account) {
    return {
      server: account.server,
      port: account.port,
      user: account.user,
      pass: account.pass,
      country: account.country,
      userAgent: account.userAgent,
      referrer: account.referrer,
      origin: account.origin
    };
  }

  /* ------------------------------------------------------------------ */
  /* Construcción de la interfaz                                        */
  /* ------------------------------------------------------------------ */

  function build() {
    if (root) return;
    root = el("div", "xt-overlay");
    root.id = "xt-overlay";

    var head = el("div", "xt-head");
    var brand = el("div", "xt-brand");
    brand.appendChild(el("span", "xt-brand-name", "XTREAM"));
    parts.accountLabel = el("span", "xt-account-label", "");
    brand.appendChild(parts.accountLabel);
    head.appendChild(brand);

    parts.tabs = el("div", "xt-tabs");
    head.appendChild(parts.tabs);

    var searchWrap = el("div", "xt-search-wrap");
    parts.search = el("input", "xt-search");
    parts.search.type = "search";
    parts.search.placeholder = "Buscar título…";
    parts.search.spellcheck = false;
    searchWrap.appendChild(parts.search);
    head.appendChild(searchWrap);

    var close = el("button", "xt-close xt-focus", "✕");
    close._activate = closeOverlay;
    head.appendChild(close);
    parts.close = close;
    root.appendChild(head);

    parts.accounts = el("div", "xt-accounts");
    root.appendChild(parts.accounts);

    parts.cats = el("div", "xt-cats");
    root.appendChild(parts.cats);

    var body = el("div", "xt-body");
    var gridWrap = el("div", "xt-grid-wrap");
    parts.grid = el("div", "xt-grid");
    parts.empty = el("div", "xt-empty");
    gridWrap.appendChild(parts.grid);
    gridWrap.appendChild(parts.empty);
    body.appendChild(gridWrap);

    parts.detail = el("aside", "xt-detail");
    body.appendChild(parts.detail);
    root.appendChild(body);

    parts.status = el("div", "xt-status");
    root.appendChild(parts.status);

    parts.search.addEventListener("input", function () {
      state.query = parts.search.value || "";
      applyFilter(true);
    });

    root.addEventListener("click", function (event) {
      var target = event.target;
      while (target && target !== root && !(target.classList && target.classList.contains("xt-focus"))) {
        target = target.parentNode;
      }
      if (!target || target === root) return;
      event.preventDefault();
      event.stopPropagation();
      setFocus(target);
      if (typeof target._activate === "function") target._activate();
    });

    var app = document.getElementById("app") || document.body;
    app.appendChild(root);
  }

  function setStatus(text, kind) {
    if (!parts.status) return;
    parts.status.textContent = text || "";
    parts.status.className = "xt-status" + (kind ? " is-" + kind : "");
  }

  function renderAccounts() {
    if (!parts.accounts) return;
    parts.accounts.innerHTML = "";
    if (state.accounts.length <= 1) {
      parts.accounts.style.display = "none";
      return;
    }
    parts.accounts.style.display = "flex";
    state.accounts.forEach(function (account, index) {
      var chip = el("div", "xt-account xt-focus" + (index === state.accountIndex ? " is-active" : ""), account.name);
      chip._activate = function () {
        if (index === state.accountIndex) return;
        state.accountIndex = index;
        state.catalog = null;
        state.categoryId = "";
        state.query = "";
        state.selectedIndex = -1;
        if (parts.search) parts.search.value = "";
        renderAccounts();
        loadCatalog();
        setFocus(chip);
      };
      chip.addEventListener("mouseenter", function () { setFocus(chip); });
      parts.accounts.appendChild(chip);
    });
  }

  function renderTabs() {
    if (!parts.tabs) return;
    parts.tabs.innerHTML = "";
    [["movie", "Películas"], ["series", "Series"]].forEach(function (pair) {
      var tab = el("button", "xt-tab xt-focus" + (state.tab === pair[0] ? " is-active" : ""), pair[1]);
      tab._activate = function () {
        if (state.tab === pair[0]) return;
        state.tab = pair[0];
        state.categoryId = "";
        state.query = "";
        state.selectedIndex = -1;
        if (parts.search) parts.search.value = "";
        renderTabs();
        loadCatalog();
        setFocus(tab);
      };
      tab.addEventListener("mouseenter", function () { setFocus(tab); });
      parts.tabs.appendChild(tab);
    });
  }

  function renderCategories() {
    if (!parts.cats) return;
    parts.cats.innerHTML = "";
    if (!state.catalog) return;
    var chips = [{ id: "", name: "Todas" }].concat((state.catalog.categories || []).filter(function (category) {
      return category && category.name;
    }));
    chips.forEach(function (category) {
      var active = String(category.id) === String(state.categoryId);
      var chip = el("div", "xt-cat xt-focus" + (active ? " is-active" : ""), category.name);
      chip._activate = function () {
        state.categoryId = String(category.id);
        renderCategories();
        applyFilter(true);
        setFocus(parts.cats.querySelector(".xt-cat.is-active") || chip);
      };
      chip.addEventListener("mouseenter", function () { setFocus(chip); });
      parts.cats.appendChild(chip);
    });
  }

  function loadCatalog(force) {
    var account = currentAccount();
    if (!account) {
      showNoAccounts();
      return;
    }
    var key = account.id + ":" + state.tab;
    state.requestSeq++;
    var seq = state.requestSeq;
    if (!force && catalogs[key]) {
      state.catalog = catalogs[key];
      renderCategories();
      applyFilter(true);
      setStatus(catalogSummary());
      return;
    }
    state.catalog = null;
    if (parts.grid) parts.grid.innerHTML = "";
    if (parts.empty) parts.empty.style.display = "none";
    if (parts.detail) { parts.detail.classList.remove("is-open"); parts.detail.innerHTML = ""; }
    setStatus("Cargando catálogo de " + account.name + "…");
    var payload = accountPayload(account);
    payload.op = state.tab === "movie" ? "vod" : "series";
    svc(payload, function (err, data) {
      if (seq !== state.requestSeq || !state.open) return;
      if (err) {
        setStatus(err.message, "error");
        if (parts.empty) {
          parts.empty.style.display = "block";
          parts.empty.textContent = "No se pudo cargar el catálogo: " + err.message;
        }
        return;
      }
      catalogs[key] = data;
      state.catalog = data;
      renderCategories();
      applyFilter(true);
      setStatus(catalogSummary());
    });
  }

  function catalogSummary() {
    var total = (state.catalog && state.catalog.items || []).length;
    var cats = (state.catalog && state.catalog.categories || []).length;
    return total + (state.tab === "movie" ? " películas" : " series") + " · " + cats + " categorías";
  }

  function applyFilter(reset) {
    if (!state.catalog) return;
    var query = normalizeText(state.query).trim();
    var category = String(state.categoryId || "");
    state.items = (state.catalog.items || []).filter(function (item) {
      if (category && String(item.categoryId) !== category) return false;
      if (query && normalizeText(item.name).indexOf(query) < 0) return false;
      return true;
    });
    if (reset) resetGrid();
  }

  function resetGrid() {
    if (!parts.grid) return;
    parts.grid.innerHTML = "";
    state.rendered = 0;
    state.visible = Math.min(PAGE, state.items.length);
    appendCards();
    if (parts.empty) {
      parts.empty.style.display = state.items.length ? "none" : "block";
      if (!state.items.length) parts.empty.textContent = "No hay resultados para este filtro.";
    }
  }

  function appendCards() {
    var target = Math.min(state.visible, state.items.length);
    for (var i = state.rendered; i < target; i++) {
      parts.grid.appendChild(makeCard(state.items[i], i));
    }
    state.rendered = target;
  }

  function loadMore() {
    if (state.visible >= state.items.length) return;
    state.visible = Math.min(state.visible + PAGE, state.items.length);
    appendCards();
  }

  function makeCard(item, index) {
    var card = el("div", "xt-card xt-focus");
    card.dataset.index = String(index);
    var poster = el("div", "xt-poster-wrap");
    var img = el("img", "xt-poster");
    img.loading = "lazy";
    img.alt = item.name || "";
    if (item.poster) {
      img.src = item.poster;
      img.onerror = function () { img.style.display = "none"; };
    } else {
      img.style.display = "none";
    }
    poster.appendChild(img);
    poster.appendChild(el("div", "xt-poster-fallback", String(item.name || "?").slice(0, 1)));
    card.appendChild(poster);
    card.appendChild(el("div", "xt-card-name", item.name || ""));
    var meta = [item.releaseDate, item.rating].filter(Boolean).join(" · ");
    if (meta) card.appendChild(el("div", "xt-card-meta", meta));
    card._activate = function () {
      pendingDetailFocus = true;
      selectItem(index);
    };
    card.addEventListener("mouseenter", function () { setFocus(card); });
    return card;
  }

  function selectItem(index) {
    var item = state.items[index];
    if (!item) return;
    state.selectedIndex = index;
    var cards = parts.grid.querySelectorAll(".xt-card");
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle("is-selected", Number(cards[i].dataset.index) === index);
    }
    showDetailShell(item);
    var account = currentAccount();
    if (!account) return;
    var key = account.id + ":" + state.tab + ":" + item.id;
    if (details[key]) {
      fillDetail(item, details[key]);
      return;
    }
    var payload = accountPayload(account);
    payload.op = state.tab === "movie" ? "vodInfo" : "seriesInfo";
    payload.id = item.id;
    svc(payload, function (err, data) {
      if (state.selectedIndex !== index || !state.open) return;
      if (err) {
        /* Algunos paneles fallan de forma intermitente: un reintento antes
           de mostrar la ficha básica. */
        return svc(payload, function (err2, data2) {
          if (state.selectedIndex !== index || !state.open) return;
          if (err2) return fillDetailFallback(item, err2);
          details[key] = data2;
          fillDetail(item, data2);
        });
      }
      details[key] = data;
      fillDetail(item, data);
    });
  }

  function fillDetailFallback(item, err) {
    if (!parts.detail) return;
    parts.detail.innerHTML = "";
    var back = el("button", "xt-detail-back xt-focus", "‹ Volver");
    back._activate = closeDetail;
    parts.detail.appendChild(back);
    var posterUrl = item.poster || "";
    if (posterUrl) {
      var img = el("img", "xt-detail-poster");
      img.src = posterUrl;
      img.onerror = function () { img.style.display = "none"; };
      parts.detail.appendChild(img);
    }
    parts.detail.appendChild(el("div", "xt-detail-title", item.name || ""));
    var meta = [item.category, item.releaseDate, item.rating].filter(Boolean).join(" · ");
    if (meta) parts.detail.appendChild(el("div", "xt-detail-meta", meta));
    parts.detail.appendChild(el("div", "xt-detail-error", "No se pudo cargar la ficha: " + (err && err.message ? err.message : "error del servidor")));
    parts.detail.appendChild(el("div", "xt-detail-cast", "El servidor no ofrece más datos para este título."));
    if (state.tab === "movie" && item.streamUrl) {
      var play = el("button", "xt-btn xt-focus", "▶ Reproducir");
      play._activate = function () {
        playXtream({
          kind: "película",
          id: item.id,
          title: item.name,
          poster: posterUrl,
          url: item.streamUrl,
          rating: item.rating,
          year: item.releaseDate
        });
      };
      parts.detail.appendChild(play);
      if (pendingDetailFocus) {
        pendingDetailFocus = false;
        setFocus(play);
      }
    } else if (pendingDetailFocus) {
      pendingDetailFocus = false;
      setFocus(back);
    }
  }

  function showDetailShell(item) {
    if (!parts.detail) return;
    parts.detail.innerHTML = "";
    parts.detail.classList.add("is-open");
    var back = el("button", "xt-detail-back xt-focus", "‹ Volver");
    back._activate = closeDetail;
    parts.detail.appendChild(back);
    if (item.poster) {
      var img = el("img", "xt-detail-poster");
      img.src = item.poster;
      img.onerror = function () { img.style.display = "none"; };
      parts.detail.appendChild(img);
    }
    parts.detail.appendChild(el("div", "xt-detail-title", item.name || ""));
    parts.detail.appendChild(el("div", "xt-detail-loading", "Cargando ficha…"));
  }

  function detailMeta(data) {
    return [data.releaseDate, data.genre, data.duration, data.rating].filter(Boolean).join(" · ");
  }

  function fillDetail(item, data) {
    if (!parts.detail) return;
    parts.detail.innerHTML = "";
    var back = el("button", "xt-detail-back xt-focus", "‹ Volver");
    back._activate = closeDetail;
    parts.detail.appendChild(back);
    var posterUrl = data.poster || item.poster || "";
    if (posterUrl) {
      var img = el("img", "xt-detail-poster");
      img.src = posterUrl;
      img.onerror = function () { img.style.display = "none"; };
      parts.detail.appendChild(img);
    }
    parts.detail.appendChild(el("div", "xt-detail-title", data.name || item.name || ""));
    var meta = detailMeta(data);
    if (meta) parts.detail.appendChild(el("div", "xt-detail-meta", meta));
    if (data.plot) parts.detail.appendChild(el("div", "xt-detail-plot", data.plot));
    if (data.cast) parts.detail.appendChild(el("div", "xt-detail-cast", "Reparto: " + data.cast));
    if (data.director) parts.detail.appendChild(el("div", "xt-detail-cast", "Dirección: " + data.director));

    var firstFocus = null;
    if (state.tab === "movie") {
      var play = el("button", "xt-btn xt-focus", data.streamUrl ? "▶ Reproducir" : "Sin fuente disponible");
      if (data.streamUrl) {
        play._activate = function () {
          playXtream({
            kind: "película",
            id: data.id || item.id,
            title: data.name || item.name,
            poster: posterUrl,
            url: data.streamUrl,
            duration: data.duration,
            rating: data.rating,
            year: data.releaseDate
          });
        };
      } else {
        play.classList.remove("xt-focus");
        play.disabled = true;
      }
      parts.detail.appendChild(play);
      firstFocus = play;
    } else {
      var seasons = data.seasons || [];
      if (!seasons.length) parts.detail.appendChild(el("div", "xt-detail-loading", "La serie no tiene capítulos disponibles."));
      seasons.forEach(function (season) {
        parts.detail.appendChild(el("div", "xt-season-title", "Temporada " + season.season));
        (season.episodes || []).forEach(function (episode) {
          var label = "E" + (episode.episodeNumber || "?") + " · " + (episode.title || "Episodio");
          var button = el("button", "xt-ep xt-focus", label);
          if (episode.streamUrl) {
            button._activate = function () {
              playXtream({
                kind: "serie",
                id: episode.id,
                title: (data.name || item.name) + " · " + (episode.title || ""),
                poster: posterUrl,
                url: episode.streamUrl,
                duration: episode.duration
              });
            };
          } else {
            button.classList.remove("xt-focus");
            button.disabled = true;
          }
          parts.detail.appendChild(button);
          if (!firstFocus) firstFocus = button;
        });
      });
    }
    if (pendingDetailFocus && firstFocus) {
      pendingDetailFocus = false;
      setFocus(firstFocus);
    }
  }

  function closeDetail() {
    if (!parts.detail) return;
    parts.detail.classList.remove("is-open");
    parts.detail.innerHTML = "";
    pendingDetailFocus = false;
    var cards = parts.grid.querySelectorAll(".xt-card");
    for (var i = 0; i < cards.length; i++) {
      if (Number(cards[i].dataset.index) === state.selectedIndex) { setFocus(cards[i]); return; }
    }
  }

  function isSpanishTrack(track) {
    if (!track) return false;
    var text = [track.lang, track.title, track.detail].join(" ").toLowerCase();
    return /(^|[^a-z])(es|spa|esp|espanol|español|castellano|latino|lat|es-lat|es-es)([^a-z]|$)/.test(text) ||
      /spanish|castilian/.test(text);
  }

  function pickAudioTrack(tracks) {
    if (!tracks || !tracks.length) return 0;
    for (var i = 0; i < tracks.length; i++) {
      if (isSpanishTrack(tracks[i])) return i;
    }
    return 0;
  }

  function trackLabel(track, index) {
    if (!track) return "Pista " + (index + 1);
    var bits = [];
    if (track.lang) bits.push(track.lang.toUpperCase());
    if (track.title) bits.push(track.title);
    if (track.codec) bits.push(track.codec);
    var label = bits.join(" · ") || ("Pista " + (index + 1));
    return label.length > 60 ? label.slice(0, 57) + "…" : label;
  }

  function buildRelayUrl(base, audioIndex, start) {
    var url = base + (base.indexOf("?") >= 0 ? "&" : "?") + "aac=1";
    if (audioIndex > 0) url += "&a=" + audioIndex;
    if (start > 0) url += "&start=" + Math.floor(start);
    return url;
  }

  function ensureAudioButton() {
    if (document.getElementById("xt-audio-btn")) return;
    var bar = document.getElementById("xp-player-switch");
    if (!bar) return;
    var button = el("button", "xp-switch-btn xt-audio-btn focusable", "Audio");
    button.id = "xt-audio-btn";
    button.type = "button";
    button.style.display = "none";
    button._activate = openAudioOverlay;
    button.addEventListener("click", function (event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      openAudioOverlay();
    });
    bar.appendChild(button);
  }

  function updateAudioButton() {
    ensureAudioButton();
    var button = document.getElementById("xt-audio-btn");
    if (!button) return;
    var visible = !!(playback && playback.tracks && playback.tracks.length > 1 && window.X && window.X.screen === "player");
    button.style.display = visible ? "" : "none";
    if (visible) {
      button.textContent = "Audio: " + trackLabel(playback.tracks[playback.audioIndex], playback.audioIndex);
      button.setAttribute("aria-label", "Cambiar pista de audio");
    }
  }

  function buildAudioOverlay() {
    if (audioOverlay) return;
    audioOverlay = el("div", "xt-audio-overlay");
    var panel = el("div", "xt-audio-panel");
    panel.appendChild(el("div", "xt-audio-title", "Pista de audio"));
    panel.appendChild(el("div", "xt-audio-sub", "Elige el idioma. Español o castellano se elige por defecto si existe."));
    var list = el("div", "xt-audio-list");
    list.id = "xt-audio-list";
    panel.appendChild(list);
    panel.appendChild(el("div", "xt-audio-foot", "OK Seleccionar · Back Cerrar"));
    audioOverlay.appendChild(panel);
    (document.getElementById("app") || document.body).appendChild(audioOverlay);
  }

  function paintAudio() {
    for (var i = 0; i < audioRows.length; i++) {
      audioRows[i].classList.toggle("is-focused", i === audioFocus);
      audioRows[i].classList.toggle("is-current", !!(playback && i === playback.audioIndex));
    }
    if (audioRows[audioFocus]) {
      try { audioRows[audioFocus].scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
  }

  function openAudioOverlay() {
    if (!playback || !playback.tracks || playback.tracks.length < 2) return;
    buildAudioOverlay();
    audioOpen = true;
    audioFocus = playback.audioIndex || 0;
    audioRows = [];
    var list = document.getElementById("xt-audio-list");
    list.innerHTML = "";
    playback.tracks.forEach(function (track, index) {
      var row = el("div", "xt-audio-row", trackLabel(track, index));
      if (isSpanishTrack(track)) row.appendChild(el("span", "xt-audio-tag", "ES"));
      row.addEventListener("mouseenter", function () { audioFocus = index; paintAudio(); });
      row.addEventListener("click", function () { audioFocus = index; paintAudio(); selectAudio(index); });
      list.appendChild(row);
      audioRows.push(row);
    });
    audioOverlay.classList.add("is-open");
    paintAudio();
  }

  function closeAudioOverlay() {
    audioOpen = false;
    if (audioOverlay) audioOverlay.classList.remove("is-open");
  }

  function selectAudio(index) {
    if (!playback || !playback.tracks[index]) return;
    playback.audioIndex = index;
    var video = document.getElementById("player-video");
    var time = video && isFinite(video.currentTime) ? video.currentTime : 0;
    playback.item.streamUrl = buildRelayUrl(playback.relayBase, index, time);
    closeAudioOverlay();
    updateAudioButton();
    if (window.__xuper && window.__xuper.playVod) window.__xuper.playVod(playback.item);
  }

  function handleAudioKey(event) {
    var code = event.keyCode || event.which;
    var key = event.key || "";
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    if (code === 461 || code === 27 || code === 8 || key === "Back" || key === "GoBack" || key === "Escape") {
      return closeAudioOverlay();
    }
    if (code === 38 || code === 37) {
      audioFocus = Math.max(0, audioFocus - 1);
      return paintAudio();
    }
    if (code === 40 || code === 39) {
      audioFocus = Math.min(audioRows.length - 1, audioFocus + 1);
      return paintAudio();
    }
    if (code === 13 || code === 32) selectAudio(audioFocus);
  }

  function playXtream(info) {
    if (!info || !info.url) {
      setStatus("Ese título no tiene URL de reproducción.", "error");
      return;
    }
    var item = {
      id: "xt_" + (info.kind === "serie" ? "ep_" : "vod_") + info.id,
      title: info.title || "",
      kind: info.kind || "película",
      poster: info.poster || "",
      streamUrl: info.url,
      duration: info.duration || "",
      score: info.rating || "",
      year: info.year || ""
    };
    function start(url) {
      item.streamUrl = url;
      closeOverlay(true);
      if (window.__xuper && window.__xuper.playVod) window.__xuper.playVod(item);
    }
    if (!/^https?:\/\//i.test(info.url)) return start(info.url);
    /* El audio de muchos VOD Xtream (AC-3, E-AC-3, DTS) no lo decodifica
       Chromium. Se pasa por el relay local, que copia el vídeo y convierte
       el audio a AAC. */
    var account = currentAccount() || {};
    var headers = {};
    if (account.userAgent) headers["User-Agent"] = account.userAgent;
    if (account.referrer) headers["Referer"] = account.referrer;
    if (account.origin) headers["Origin"] = account.origin;
    setStatus("Preparando audio compatible…");
    svcAt("relayUrl", { url: info.url, headers: headers }, function (err, data) {
      if (err || !data || !data.url) return start(info.url);
      var relayBase = data.url;
      function playWith(tracks, chosen) {
        playback = { item: item, relayBase: relayBase, tracks: tracks, audioIndex: chosen };
        updateAudioButton();
        start(buildRelayUrl(relayBase, chosen, 0));
      }
      if (probeCache[info.url]) {
        return playWith(probeCache[info.url].tracks, pickAudioTrack(probeCache[info.url].tracks));
      }
      setStatus("Detectando pistas de audio…");
      svcAt("probeMedia", { url: info.url, headers: headers }, function (probeErr, probe) {
        var tracks = (!probeErr && probe && probe.tracks) || [];
        probeCache[info.url] = { tracks: tracks };
        playWith(tracks, pickAudioTrack(tracks));
      });
    });
  }

  function showNoAccounts() {
    if (!parts.grid) return;
    parts.grid.innerHTML = "";
    if (parts.empty) {
      parts.empty.style.display = "block";
      parts.empty.textContent = "No hay cuentas Xtream instaladas. Añádelas en Ajustes → Agregar y actualizaciones → IPTV Xtream.";
    }
    setStatus("Sin cuentas Xtream", "error");
    var open = parts.close;
    if (open) setFocus(open);
  }

  /* ------------------------------------------------------------------ */
  /* Foco propio dentro de la capa                                      */
  /* ------------------------------------------------------------------ */

  function focusables() {
    if (!root) return [];
    var list = root.querySelectorAll(".xt-focus");
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      if (node.disabled) continue;
      if (node.offsetWidth < 2 || node.offsetHeight < 2) continue;
      if (node.closest(".xt-detail") && !parts.detail.classList.contains("is-open")) continue;
      out.push(node);
    }
    return out;
  }

  function setFocus(node) {
    if (!node) return;
    if (focusEl && focusEl !== node) focusEl.classList.remove("xt-focused");
    focusEl = node;
    node.classList.add("xt-focused");
    try { node.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
    if (node.classList.contains("xt-card")) {
      var index = Number(node.dataset.index);
      if (isFinite(index) && index >= state.rendered - 8) loadMore();
    }
  }

  function moveFocus(direction) {
    var list = focusables();
    if (!list.length) return;
    if (!focusEl || list.indexOf(focusEl) < 0) {
      setFocus(list[0]);
      return;
    }
    var current = focusEl.getBoundingClientRect();
    var cx = current.left + current.width / 2;
    var cy = current.top + current.height / 2;
    var best = null;
    var bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      if (node === focusEl) continue;
      var r = node.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - cx;
      var dy = (r.top + r.height / 2) - cy;
      var primary = 0;
      var secondary = 0;
      if (direction === "left") {
        if (dx > -4) continue;
        primary = -dx; secondary = Math.abs(dy);
      } else if (direction === "right") {
        if (dx < 4) continue;
        primary = dx; secondary = Math.abs(dy);
      } else if (direction === "up") {
        if (dy > -4) continue;
        primary = -dy; secondary = Math.abs(dx);
      } else {
        if (dy < 4) continue;
        primary = dy; secondary = Math.abs(dx);
      }
      var score = primary + secondary * 2;
      if (score < bestScore) { bestScore = score; best = node; }
    }
    if (best) setFocus(best);
  }

  function activateFocused() {
    if (!focusEl) return;
    if (typeof focusEl._activate === "function") focusEl._activate();
    else focusEl.click();
  }

  function onKeyDown(event) {
    if (audioOpen) {
      handleAudioKey(event);
      return;
    }
    if (!state.open) return;
    var code = event.keyCode || event.which;
    var key = event.key || "";
    var isBack = code === 461 || code === 27 || code === 8 || key === "Back" || key === "GoBack" || key === "Escape";
    var isInput = document.activeElement && document.activeElement.tagName === "INPUT";
    if (isBack) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      if (parts.detail && parts.detail.classList.contains("is-open")) closeDetail();
      else closeOverlay();
      return;
    }
    if (isInput) {
      if (code === 40 || code === 13) {
        event.preventDefault();
        event.stopPropagation();
        var first = parts.grid && parts.grid.querySelector(".xt-card");
        if (first) setFocus(first);
        else if (parts.tabs) setFocus(parts.tabs.querySelector(".xt-tab"));
      }
      return;
    }
    var direction = code === 37 ? "left" : code === 38 ? "up" : code === 39 ? "right" : code === 40 ? "down" : "";
    if (direction) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      moveFocus(direction);
      return;
    }
    if (code === 13 || code === 32) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      activateFocused();
    }
  }

  function bindKeys() {
    if (keyBound) return;
    keyBound = true;
    window.addEventListener("keydown", onKeyDown, true);
  }

  /* ------------------------------------------------------------------ */
  /* Abrir / cerrar                                                     */
  /* ------------------------------------------------------------------ */

  /* Mientras el catálogo está abierto no debe seguir sonando la TV en vivo.
     Se pausa y silencia lo que estuviera reproduciéndose; al cerrar se
     restaura. Un pequeño vigilante evita que el reproductor en vivo se
     reanude solo durante la pausa. */
  function suspendPlayback() {
    releasePlayback(false);
    var videos = document.querySelectorAll("video");
    for (var i = 0; i < videos.length; i++) {
      var video = videos[i];
      if (!video || video.paused || video.ended) continue;
      suspendedVideos.push({ video: video, muted: video.muted });
      try { video.pause(); } catch (e) {}
      video.muted = true;
    }
    if (suspendedVideos.length && !suspendGuard) {
      suspendGuard = setInterval(function () {
        if (!state.open) return;
        for (var j = 0; j < suspendedVideos.length; j++) {
          var node = suspendedVideos[j].video;
          if (node && !node.paused) {
            try { node.pause(); } catch (e) {}
          }
        }
      }, 500);
    }
  }

  function releasePlayback(shouldResume) {
    if (suspendGuard) {
      clearInterval(suspendGuard);
      suspendGuard = null;
    }
    var pending = suspendedVideos;
    suspendedVideos = [];
    for (var i = 0; i < pending.length; i++) {
      var entry = pending[i];
      var video = entry.video;
      if (!video) continue;
      video.muted = entry.muted;
      if (!shouldResume) continue;
      try {
        var promise = video.play();
        if (promise && promise.catch) promise.catch(function () {});
      } catch (e) {}
    }
  }

  function openOverlay() {
    build();
    var wasOpen = state.open;
    state.open = true;
    state.selectedIndex = -1;
    pendingDetailFocus = false;
    if (parts.detail) {
      parts.detail.classList.remove("is-open");
      parts.detail.innerHTML = "";
    }
    state.accounts = readAccounts();
    if (state.accountIndex >= state.accounts.length) state.accountIndex = 0;
    root.classList.add("is-open");
    if (!wasOpen) suspendPlayback();
    bindKeys();
    renderAccounts();
    renderTabs();
    if (!state.accounts.length) {
      showNoAccounts();
      return;
    }
    parts.accountLabel.textContent = currentAccount() ? " · " + currentAccount().name : "";
    loadCatalog();
    var first = focusables()[0];
    if (first) setFocus(first);
  }

  function closeOverlay(skipResume) {
    if (!root) return;
    state.open = false;
    state.requestSeq++;
    root.classList.remove("is-open");
    releasePlayback(!skipResume);
    if (focusEl) focusEl.classList.remove("xt-focused");
    focusEl = null;
    var entry = document.getElementById("xt-entry");
    if (entry && window.__xuper && window.__xuper.focus) window.__xuper.focus(entry);
  }

  /* ------------------------------------------------------------------ */
  /* Botón de entrada en la barra superior                              */
  /* ------------------------------------------------------------------ */

  function installEntry() {
    if (document.getElementById("xt-entry")) return true;
    var notify = document.getElementById("home-notify");
    if (!notify || !notify.querySelector(".notify-item")) return false;
    var personal = notify.querySelector(".notify-item.personal");
    var catalogAll = notify.querySelector(".notify-item.catalogall");
    var divider = notify.querySelector(".notify-divider");
    var button = el("div", "notify-item focusable xtream");
    button.id = "xt-entry";
    button.setAttribute("aria-label", "Catálogo Xtream");
    var normal = el("div", "n-normal");
    normal.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="8" width="26" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 13.5l7 3.5-7 3.5z" fill="currentColor"/><path d="M9 4.5l3 3.5M23 4.5l-3 3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    button.appendChild(normal);
    button._activate = openOverlay;
    /* Se coloca antes de «Opciones» para que Opciones quede al final. */
    notify.insertBefore(button, personal || divider || null);
    if (personal) {
      var personalMove = personal._onMove;
      personal._onMove = function (direction) {
        if (direction === "left") {
          window.__xuper.focus(button);
          return true;
        }
        return personalMove ? personalMove(direction) : false;
      };
    }
    button._onMove = function (direction) {
      if (direction === "left") {
        if (catalogAll) {
          window.__xuper.focus(catalogAll);
          return true;
        }
      }
      if (direction === "right") {
        if (personal) {
          window.__xuper.focus(personal);
          return true;
        }
      }
      if (direction === "down") {
        var first = document.querySelector(".home-page.is-current .focusable");
        if (first) {
          window.__xuper.focus(first);
          return true;
        }
      }
      return true;
    };
    button.addEventListener("click", openOverlay);
    return true;
  }

  var attempts = 0;
  (function retryEntry() {
    if (installEntry() || attempts++ > 60) return;
    setTimeout(retryEntry, 250);
  })();
  /* La barra superior se reconstruye al iniciar el catálogo: si desaparece
     nuestro botón, se vuelve a insertar. */
  (function watchNotify() {
    var notify = document.getElementById("home-notify");
    if (!notify || !window.MutationObserver) return;
    var scheduled = false;
    new window.MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        installEntry();
      }, 80);
    }).observe(notify, { childList: true });
  })();

  /* Reproductor embed para títulos externos (DoramasYT/Mega).
     Se abre desde us() en app.js y mantiene la app en primer plano. */
  var embedOverlay = null;
  var embedFrame = null;
  var embedTitle = null;
  var embedMessage = null;

  function buildEmbed() {
    if (embedOverlay) return;
    embedOverlay = el("div", "dp-embed-overlay");
    var head = el("div", "dp-embed-head");
    embedTitle = el("div", "dp-embed-title", "");
    var close = el("button", "dp-embed-close focusable", "✕ Cerrar");
    close._activate = closeEmbed;
    close.addEventListener("click", closeEmbed);
    head.appendChild(embedTitle);
    head.appendChild(close);
    embedFrame = el("iframe", "dp-embed-frame");
    embedFrame.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture");
    embedFrame.setAttribute("allowfullscreen", "true");
    embedMessage = el("div", "dp-embed-message");
    embedOverlay.appendChild(head);
    embedOverlay.appendChild(embedMessage);
    embedOverlay.appendChild(embedFrame);
    (document.getElementById("app") || document.body).appendChild(embedOverlay);
    window.addEventListener("keydown", function (event) {
      if (!embedOverlay.classList.contains("is-open")) return;
      var code = event.keyCode || event.which;
      if (code !== 461 && code !== 27 && code !== 8) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      closeEmbed();
    }, true);
  }

  /* Vista embebida (WebContentsView) con la sesión persistente de SoloLatino. */
  var embedViewActive = false;
  function embedBounds() {
    if (!embedFrame) return { x: 0, y: 0, width: 0, height: 0 };
    var r = embedFrame.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  }
  function closeEmbedViewNow() {
    if (!embedViewActive) return;
    embedViewActive = false;
    try {
      var api = window.xuperDesktopInfo;
      if (api && typeof api.closeEmbedView === "function") api.closeEmbedView();
    } catch (_) {}
  }
  function syncEmbedBounds() {
    if (!embedViewActive) return;
    try {
      var api = window.xuperDesktopInfo;
      if (api && typeof api.setEmbedBounds === "function") api.setEmbedBounds({ bounds: embedBounds() });
    } catch (_) {}
  }
  window.addEventListener("resize", function () {
    if (embedViewActive) requestAnimationFrame(syncEmbedBounds);
  });
  function showEmbedView(url, title) {
    buildEmbed();
    var api = window.xuperDesktopInfo;
    if (!api || typeof api.openEmbedView !== "function") {
      showNotice(title || "Reproducción externa", "No se pudo abrir el reproductor integrado.");
      return;
    }
    embedTitle.textContent = title || "Reproducción externa";
    embedMessage.style.display = "none";
    embedFrame.style.display = "";
    embedFrame.src = "about:blank";
    embedOverlay.classList.add("is-open");
    embedViewActive = true;
    requestAnimationFrame(function () {
      if (!embedViewActive) return;
      var b = embedBounds();
      api.openEmbedView({ url: url || "", title: title || "", bounds: b }).then(function (res) {
        if (!res || !res.ok) {
          embedViewActive = false;
          try { window.xuperDesktopInfo.openExternalUrl(url); } catch (_) {}
          showNotice(title || "Reproducción externa", "Se abrió en el navegador: " + ((res && res.error) || "error"));
        }
      }).catch(function (err) {
        embedViewActive = false;
        try { window.xuperDesktopInfo.openExternalUrl(url); } catch (_) {}
        showNotice(title || "Reproducción externa", "Se abrió en el navegador: " + (err && err.message || err));
      });
    });
  }

  function showEmbed(url, title) {
    buildEmbed();
    closeEmbedViewNow();
    embedTitle.textContent = title || "Reproducción externa";
    embedMessage.style.display = "none";
    embedFrame.style.display = "";
    embedFrame.src = url || "about:blank";
    embedOverlay.classList.add("is-open");
  }

  function showNotice(title, message) {
    buildEmbed();
    closeEmbedViewNow();
    embedTitle.textContent = title || "Sin reproducción";
    embedFrame.src = "about:blank";
    embedFrame.style.display = "none";
    embedMessage.style.display = "flex";
    embedMessage.textContent = message || "";
    embedOverlay.classList.add("is-open");
  }

  function closeEmbed() {
    if (!embedOverlay) return;
    closeEmbedViewNow();
    embedOverlay.classList.remove("is-open");
    embedFrame.src = "about:blank";
  }
  window.__xuperShowEmbed = showEmbed;
  window.__xuperShowEmbedView = showEmbedView;
  window.__xuperShowNotice = showNotice;
  window.__xuperCloseEmbed = closeEmbed;

  function openExternalItem(item) {
    if (!item || !item.externalUrl) return;
    if (/doramasyt\.com\/(?:ver|dorama)\//i.test(item.externalUrl)) {
      showEmbed("about:blank", (item.title || "Dorama") + " · cargando…");
      svcAt("animeSources", { op: "doramaResolve", url: item.externalUrl }, function (err, data) {
        if (err || !data || !data.embedUrl) {
          showNotice(item.title || "Dorama", "Este título no tiene episodios disponibles en el sitio de origen.");
          return;
        }
        showEmbed(data.embedUrl, (item.title || "Dorama") + " · " + data.server);
      });
      return;
    }
    if (/streamimdb\.ru/i.test(item.externalUrl)) {
      showEmbedView(item.externalUrl, item.title || "StreamIMDB");
      return;
    }
    if (/pelisgratishd\.(?:zip|cv|click)/i.test(item.externalUrl)) {
      showEmbedView(item.externalUrl, item.title || "PelisGratisHD");
      return;
    }
    if (/pelispedia\.mov/i.test(item.externalUrl)) {
      showEmbedView(item.externalUrl, item.title || "Pelispedia");
      return;
    }
    if (window.xuperDesktopInfo) window.xuperDesktopInfo.openExternalUrl(item.externalUrl);
  }
  window.__xuperOpenExternalItem = openExternalItem;

  ensureAudioButton();
  setInterval(function () {
    if (!playback) return;
    if (window.X && window.X.playerItem && window.X.playerItem !== playback.item) {
      playback = null;
      if (audioOpen) closeAudioOverlay();
      updateAudioButton();
      return;
    }
    updateAudioButton();
  }, 1000);

  window.__xuperXtream = {
    open: openOverlay,
    close: closeOverlay,
    get: function () {
      return {
        open: state.open,
        tab: state.tab,
        account: currentAccount() ? currentAccount().name : null,
        items: state.items.length,
        rendered: state.rendered,
        detail: state.selectedIndex,
        audio: playback ? {
          tracks: playback.tracks.length,
          index: playback.audioIndex,
          label: trackLabel(playback.tracks[playback.audioIndex], playback.audioIndex),
          url: playback.item.streamUrl
        } : null
      };
    }
  };
})();
