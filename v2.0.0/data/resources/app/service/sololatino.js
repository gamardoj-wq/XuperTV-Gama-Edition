"use strict";
/*
 * SoloLatino (sololatino.net) como fuente del catálogo de XuPer TV.
 *
 * - El sitio está protegido por Cloudflare y rechaza peticiones desde Node,
 *   por eso las páginas se cargan en un BrowserWindow oculto de Electron con
 *   una partición persistente ("persist:sololatino"). Todo el trabajo de red
 *   se serializa en una cola para reutilizar una sola ventana.
 * - browse(): películas, series, anime y doramas (los doramas se exponen en
 *   el catálogo de Novelas).
 * - episodes(): devuelve temporadas completas y sus episodios.
 * - resolve(): obtiene la URL del reproductor llamando a /api/player-url
 *   desde la propia página (con la firma X-SL-Render) y la envuelve en una
 *   página local para evitar el bloqueo anti-embed del reproductor.
 * - Deduplicación: mantiene un índice persistente de títulos de LaMovie,
 *   Cuevana y Pluto VOD en <userData>/sololatino-dedupe.json (TTL 24 h) y
 *   filtra solo los títulos nuevos que aporta SoloLatino.
 */
var fs = require("fs");
var path = require("path");
var https = require("https");
var urlmod = require("url");

var BASE = "https://sololatino.net";
var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var DEDUPE_FILE = path.join(DATA_DIR, "sololatino-dedupe.json");
var USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var CACHE_TTL = 10 * 60 * 1000;
var INDEX_TTL = 24 * 60 * 60 * 1000;
var INDEX_MAX_WAIT = 3000;
var PAGE_TIMEOUT = 45000;
var LIST_CONCURRENCY = 8;

var LIST_PATHS = { movies: "/peliculas", tvshows: "/series", animes: "/animes", novels: "/doramas" };
var PREFIX_BY_PT = { movies: "movie", tvshows: "series", animes: "anime", novels: "novel" };
var SORT_BY_ORDER = { ID: "updated", views: "popular", rating: "rating", updated: "updated", popular: "popular", az: "az" };

var cache = {};
var win = null;
var queue = [];
var busy = false;
var timers = [];

var indexKeys = null;
var indexStateAt = 0;
var indexBuilding = false;
var indexReady = false;
var indexWaiters = [];
var buildQueue = [];
var buildActive = 0;
var buildPending = 0;
var buildErrors = 0;

function getCache(key) {
  var c = cache[key];
  return c && Date.now() - c.at < CACHE_TTL ? c.val : null;
}
function setCache(key, val) {
  var n = 0;
  for (var k in cache) if (Object.prototype.hasOwnProperty.call(cache, k)) n++;
  if (n > 150) cache = {};
  cache[key] = { at: Date.now(), val: val };
}
function log(msg) {
  try { console.log("[sololatino] " + msg); } catch (_) {}
  try { fs.appendFileSync(path.join(DATA_DIR, "sololatino-debug.log"), new Date().toISOString() + " " + msg + "\n"); } catch (_) {}
}

/* ------------------------------------------------------------------ */
/* Normalización de títulos para deduplicar                            */
/* ------------------------------------------------------------------ */
function normKey(value) {
  var s = String(value || "");
  if (!s) return "";
  try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (_) {}
  s = s.toLowerCase().replace(/&/g, " y ");
  s = s.replace(/\(\s*(?:19|20)\d{2}\s*\)/g, " ");
  s = s.replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/\s+(?:19|20)\d{2}$/, "");
  return s;
}
function titleKeys(title, alias) {
  var keys = [];
  var k1 = normKey(title);
  if (k1) keys.push(k1);
  if (alias) {
    var k2 = normKey(alias);
    if (k2 && k2 !== k1) keys.push(k2);
  }
  return keys;
}
function normBadge(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function prefixFor(kind, badge, pt) {
  if (kind === "pelicula") return "movie";
  var b = normBadge(badge);
  if (b.indexOf("anime") === 0) return "anime";
  if (b.indexOf("dorama") === 0) return "novel";
  if (b.indexOf("serie") === 0) return "series";
  return PREFIX_BY_PT[pt] || "series";
}
function isSeriesPrefix(prefix) {
  return prefix === "series" || prefix === "anime" || prefix === "novel";
}

/* ------------------------------------------------------------------ */
/* Ventana oculta de Electron                                           */
/* ------------------------------------------------------------------ */
function ensureWindow() {
  if (win && !win.isDestroyed()) return win;
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.BrowserWindow) {
    throw new Error("SoloLatino requiere la app de escritorio (Electron)");
  }
  var sess = null;
  try { sess = electron.session.fromPartition("persist:sololatino"); } catch (_) {}
  if (sess) {
    try { sess.setUserAgent(USER_AGENT); } catch (_) {}
    try {
      sess.webRequest.onBeforeSendHeaders(function (details, callback) {
        try {
          details.requestHeaders["Accept-Language"] = "es-419,es;q=0.9,en;q=0.6";
          delete details.requestHeaders["X-Requested-With"];
        } catch (_) {}
        callback({ requestHeaders: details.requestHeaders });
      });
    } catch (_) {}
  }
  win = new electron.BrowserWindow({
    show: false,
    width: 1280,
    height: 900,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      partition: "persist:sololatino",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
      spellcheck: false
    }
  });
  try { win.setMenuBarVisibility(false); } catch (_) {}
  try { win.webContents.setUserAgent(USER_AGENT); } catch (_) {}
  try {
    win.webContents.setWindowOpenHandler(function () { return { action: "deny" }; });
  } catch (_) {}
  try {
    win.webContents.on("will-navigate", function (ev, target) {
      try {
        var h = urlmod.parse(String(target || "")).hostname || "";
        if (!/(^|\.)sololatino\.net$/i.test(h) && h !== "localhost" && h !== "127.0.0.1") {
          ev.preventDefault();
        }
      } catch (_) {}
    });
  } catch (_) {}
  win.on("closed", function () { win = null; });
  return win;
}

function enqueue(task, cb) {
  queue.push({ task: task, cb: cb });
  pumpQueue();
}
function pumpQueue() {
  if (busy || !queue.length) return;
  busy = true;
  var job = queue.shift();
  var called = false;
  function done(err, val) {
    if (called) return;
    called = true;
    busy = false;
    try { job.cb(err, val); } catch (e) { log("callback: " + (e && e.message || e)); }
    setTimeout(pumpQueue, 25);
  }
  try { job.task(done); } catch (e) { done(e); }
}

function runPage(url, extractExpr, opts, cb) {
  if (typeof extractExpr === "function") extractExpr = "(" + extractExpr.toString() + ")()";
  if (typeof opts === "function") { cb = opts; opts = {}; }
  opts = opts || {};
  var timeoutMs = opts.timeoutMs || PAGE_TIMEOUT;
  var waitExpr = opts.wait || "document.readyState === 'complete' && !!document.body && document.body.innerText.length > 900 && !/just a moment|one moment|un momento|attention required|checking your browser|checking if the site connection|verify you are human|verifying you are human|verificando que eres humano|enable javascript and cookies|activar javascript|cloudflare/i.test(document.title || '')";
  enqueue(function (done) {
    var w;
    try { w = ensureWindow(); } catch (e) { return done(e); }
    if (opts.reuse && opts.expectedUrl && w.webContents.getURL() === opts.expectedUrl) {
      // La página ya está cargada en la ventana; se extrae directamente.
      w.webContents.executeJavaScript(extractExpr, true).then(function (val) {
        done(null, val);
      }).catch(function (e) { done(e); });
      return;
    }
    var finished = false;
    var startedAt = Date.now();
    var pollTimer = null;
    var timer = setTimeout(function () {
      finish(new Error("SoloLatino: tiempo de espera agotado"));
    }, timeoutMs);
    function finish(err, val) {
      if (finished) return;
      finished = true;
      if (err) log("runPage error " + url + ": " + (err && err.message || err));
      clearTimeout(timer);
      if (pollTimer) clearTimeout(pollTimer);
      try { w.webContents.removeListener("did-finish-load", onLoad); } catch (_) {}
      try { w.webContents.removeListener("did-fail-load", onFail); } catch (_) {}
      done(err, val);
    }
    function onFail(ev, code, desc, failedUrl, isMainFrame) {
      if (isMainFrame === false) return;
      if (code === -3) return;
      finish(new Error("SoloLatino: error de carga (" + code + ")"));
    }
    function onLoad() { schedulePoll(180); }
    function schedulePoll(ms) {
      if (finished) return;
      if (pollTimer) clearTimeout(pollTimer);
      pollTimer = setTimeout(poll, ms);
    }
    function poll() {
      if (finished) return;
      if (!w || w.isDestroyed()) return finish(new Error("SoloLatino: ventana cerrada"));
      w.webContents.executeJavaScript("(() => { try { return (" + waitExpr + "); } catch (e) { return false; } })()", true).then(function (ok) {
        if (finished) return;
        if (!ok) {
          if (Date.now() - startedAt > timeoutMs - 400) return;
          return schedulePoll(650);
        }
        return w.webContents.executeJavaScript(extractExpr, true).then(function (val) {
          if (finished) return;
          if (opts.validate && !opts.validate(val)) {
            schedulePoll(750);
            return;
          }
          finish(null, val);
        }).catch(function () {
          schedulePoll(450);
        });
      }).catch(function () {
        schedulePoll(550);
      });
    }
    w.webContents.on("did-finish-load", onLoad);
    w.webContents.on("did-fail-load", onFail);
    try {
      var p = w.loadURL(url, { userAgent: USER_AGENT });
      if (p && p.catch) p.catch(function () { schedulePoll(450); });
    } catch (e) {
      finish(e);
    }
  }, cb);
}

/* ------------------------------------------------------------------ */
/* Funciones que se ejecutan dentro de la página de SoloLatino         */
/* ------------------------------------------------------------------ */
function pageExtractList() {
  function txt(el) { return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  var anchors = Array.prototype.slice.call(document.querySelectorAll('a[href*="/pelicula/"], a[href*="/serie/"]'));
  var seen = {};
  var list = [];
  for (var i = 0; i < anchors.length; i++) {
    var a = anchors[i];
    if (!a.querySelector(".card__poster-wrap")) continue;
    var href = a.href || a.getAttribute("href") || "";
    var m = /\/(pelicula|serie)\/([^\/?#]+)/.exec(href);
    if (!m) continue;
    var slug = m[2];
    var key = m[1] + ":" + slug;
    if (seen[key]) continue;
    seen[key] = 1;
    var titleEl = a.querySelector(".card__title");
    var img = a.querySelector("img.card__poster, img");
    var rawTitle = txt(titleEl) || (img && img.alt) || "";
    var year = txt(a.querySelector(".card__year"));
    var ym = /\(\s*((?:19|20)\d{2})\s*\)\s*$/.exec(rawTitle);
    if (ym) {
      if (!year) year = ym[1];
      rawTitle = rawTitle.replace(/\s*\(\s*(?:19|20)\d{2}\s*\)\s*$/, "").trim();
    }
    var rating = txt(a.querySelector(".card__rating")).replace(/[^\d.]/g, "");
    var badge = txt(a.querySelector(".card__badge"));
    var poster = img ? String(img.getAttribute("src") || img.src || "") : "";
    if (/\/images\/no-poster\.jpg/i.test(poster)) poster = "";
    list.push({
      hrefKind: m[1],
      slug: slug,
      title: rawTitle,
      badge: badge,
      poster: poster,
      year: year,
      rating: rating,
      href: href
    });
  }
  var maxPage = 1;
  var links = document.querySelectorAll('a[href*="page="]');
  for (var j = 0; j < links.length; j++) {
    var mm = /[?&]page=(\d+)/.exec(links[j].getAttribute("href") || "");
    if (mm) maxPage = Math.max(maxPage, parseInt(mm[1], 10) || 1);
  }
  var bodyText = document.body ? String(document.body.innerText || "") : "";
  var challengeText = String(document.title || "") + " " + bodyText.slice(0, 900);
  return {
    items: list,
    maxPage: maxPage,
    title: document.title || "",
    url: location.href || "",
    count: list.length,
    bodyLen: bodyText.length,
    challenge: /just a moment|one moment|attention required|checking if the site connection|verify you are human|verifying you are human|verificando que eres humano|enable javascript and cookies|activar javascript|cf-chl|challenge-platform|ray id/i.test(challengeText)
  };
}

function pageValidBasic(v) {
  return !!(v && !v.challenge && (v.bodyLen || 0) > 900);
}

function pageExtractEpisodes() {
  function txt(el) { return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  var seasons = [];
  function addSeason(n) {
    n = parseInt(n, 10);
    if (!isNaN(n) && n > 0 && seasons.indexOf(n) === -1) seasons.push(n);
  }
  var sel = document.getElementById("season-select");
  if (sel) {
    for (var i = 0; i < sel.options.length; i++) {
      addSeason(sel.options[i].value || sel.options[i].textContent);
    }
  }
  var panels = document.querySelectorAll("[data-season-panel]");
  var eps = [];
  var seen = {};
  function addPanel(panel, fallbackSeason) {
    var sn = parseInt(panel.getAttribute("data-season-panel"), 10);
    if (isNaN(sn) || sn <= 0) sn = fallbackSeason;
    if (!isNaN(sn) && sn > 0) addSeason(sn);
    var anchors = panel.querySelectorAll('a.ep-item, a[href*="/temporada/"]');
    for (var j = 0; j < anchors.length; j++) {
      var a = anchors[j];
      var href = a.getAttribute("href") || a.href || "";
      var m = /temporada-(\d+)\/episodio-(\d+)/.exec(href);
      if (!m) continue;
      var s = parseInt(m[1], 10);
      var num = parseInt(m[2], 10);
      if (!(s > 0) || !(num > 0)) continue;
      var k = s + ":" + num;
      if (seen[k]) continue;
      seen[k] = 1;
      var titleEl = a.querySelector("p.text-sm.font-semibold, .font-semibold");
      var title = txt(titleEl);
      var img = a.querySelector("img.ep-thumb, img");
      var pic = img ? String(img.getAttribute("src") || img.src || "") : "";
      if (/\/images\/no-poster\.jpg/i.test(pic)) pic = "";
      eps.push({
        season: s,
        number: num,
        title: title || ("Episodio " + num),
        picture: pic
      });
    }
  }
  for (var p = 0; p < panels.length; p++) addPanel(panels[p], 1);
  if (!eps.length) {
    var loose = document.querySelectorAll('a[href*="/temporada/"][href*="/episodio/"]');
    for (var l = 0; l < loose.length; l++) addPanel(loose[l].parentNode || document.body, 1);
  }
  seasons.sort(function (x, y) { return x - y; });
  eps.sort(function (x, y) { return x.season - y.season || x.number - y.number; });
  var bodyText = document.body ? String(document.body.innerText || "") : "";
  var challengeText = String(document.title || "") + " " + bodyText.slice(0, 900);
  return {
    seasons: seasons,
    episodes: eps,
    title: document.title || "",
    url: location.href || "",
    bodyLen: bodyText.length,
    challenge: /just a moment|one moment|attention required|checking if the site connection|verify you are human|verifying you are human|verificando que eres humano|enable javascript and cookies|activar javascript|cf-chl|challenge-platform|ray id/i.test(challengeText)
  };
}

function pageResolvePlayer(skipToks) {
  function txt(el) { return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  var skip = {};
  if (skipToks && skipToks.length) {
    for (var k = 0; k < skipToks.length; k++) skip[String(skipToks[k])] = 1;
  }
  var btns = Array.prototype.slice.call(document.querySelectorAll("[data-server-btn]"));
  var list = [];
  var seen = {};
  for (var i = 0; i < btns.length; i++) {
    var b = btns[i];
    var tok = b.getAttribute("data-player-token") || "";
    if (!tok || seen[tok] || skip[tok]) continue;
    seen[tok] = 1;
    var grp = b.closest ? b.closest("[data-lang-group]") : null;
    var label = txt(b);
    list.push({
      tok: tok,
      label: label,
      lang: grp ? String(grp.getAttribute("data-lang-group") || "") : "",
      active: /\bactive\b/.test(String(b.className || "")),
      principal: /principal/i.test(label)
    });
  }
  list.sort(function (a, b) {
    return ((b.active ? 1 : 0) - (a.active ? 1 : 0)) ||
      ((b.principal ? 1 : 0) - (a.principal ? 1 : 0)) ||
      ((a.lang === "mx" ? 0 : 1) - (b.lang === "mx" ? 0 : 1));
  });
  if (!list.length) {
    return Promise.resolve({ ok: false, error: "sin botones de servidor", title: document.title || "", url: location.href || "", remaining: 0 });
  }
  var errors = [];
  function attempt(idx) {
    if (idx >= list.length) {
      return Promise.resolve({ ok: false, error: errors.join(" | ") || "sin servidor disponible", serverCount: list.length, title: document.title || "", remaining: 0 });
    }
    var s = list[idx];
    var remaining = list.length - idx - 1;
    function next(msg) {
      if (msg) errors.push(s.label + ": " + msg);
      return attempt(idx + 1);
    }
    var minute = Math.floor(Date.now() / 60000);
    var enc = new TextEncoder().encode(s.tok + ":" + minute + ":sololatino_render_shield_2026");
    return crypto.subtle.digest("SHA-256", enc).then(function (dig) {
      var bytes = new Uint8Array(dig);
      var hex = "";
      for (var h = 0; h < bytes.length; h++) hex += bytes[h].toString(16).padStart(2, "0");
      hex = hex.slice(0, 16);
      return fetch("/api/player-url", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json", "X-SL-Render": hex },
        credentials: "same-origin",
        body: JSON.stringify({ t: s.tok })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 200 && j && j.url) {
            return { ok: true, type: j.type || "iframe", url: String(j.url), label: s.label, lang: s.lang, tok: s.tok, remaining: remaining, serverCount: list.length, title: document.title || "" };
          }
          return next("HTTP " + r.status + (j && j.error ? " " + j.error : ""));
        });
      }, function (e) { return next(String(e && e.message || e)); });
    }, function (e) { return next(String(e && e.message || e)); });
  }
  return attempt(0);
}

/* ------------------------------------------------------------------ */
/* Listados (browse)                                                    */
/* ------------------------------------------------------------------ */
function buildListUrl(pt, page, query, sort) {
  if (query) {
    var u = BASE + "/buscar?q=" + encodeURIComponent(query);
    if (page > 1) u += "&page=" + page;
    return u;
  }
  var p = LIST_PATHS[pt];
  if (!p) return "";
  var s = SORT_BY_ORDER[sort] || "updated";
  return BASE + p + "?page=" + page + "&sort=" + encodeURIComponent(s);
}

function browse(opts, cb) {
  opts = opts || {};
  var pt = String(opts.postType || "").toLowerCase();
  if (!LIST_PATHS[pt]) return cb(null, { items: [], page: 1, lastPage: 1, total: 0, postType: opts.postType });
  var page = Math.max(1, parseInt(opts.page, 10) || 1);
  var query = String(opts.query || "").trim();
  var orderBy = String(opts.orderBy || "ID");
  var url = buildListUrl(pt, page, query, orderBy);
  var cacheKey = "browse:" + pt + ":" + page + ":" + (query ? "q=" + query : "") + ":" + orderBy;
  function finish(raw) {
    var expected = PREFIX_BY_PT[pt];
    var items = [];
    var seenId = {};
    (raw && Array.isArray(raw.items) ? raw.items : []).forEach(function (card) {
      if (!card || !card.slug || !card.title) return;
      var prefix = prefixFor(card.hrefKind, card.badge, pt);
      if (prefix !== expected) return;
      var id = "sl_" + prefix + "_" + card.slug;
      if (seenId[id]) return;
      seenId[id] = 1;
      var isSeries = isSeriesPrefix(prefix);
      items.push({
        id: id,
        title: card.title,
        name: card.title,
        category: isSeries ? "serie" : "pelicula",
        kind: isSeries ? "serie" : "pel\u00edcula",
        type: isSeries ? "teleplay" : "movie",
        score: card.rating || "",
        year: card.year || "",
        duration: "",
        genres: [],
        director: "",
        actors: "",
        synopsis: "",
        poster: card.poster || "",
        landscape: "",
        backdrop: "",
        alias: "",
        streamUrl: "",
        source: "sololatino",
        portal: false
      });
    });
    var lastPage = Math.max(1, parseInt(raw && raw.maxPage, 10) || 1);
    if (items.length && lastPage < page) lastPage = page;
    var out = {
      items: items,
      page: page,
      lastPage: lastPage,
      total: items.length,
      sololatinoCount: items.length,
      postType: opts.postType
    };
    if (items.length) setCache(cacheKey, out);
    else if (raw && raw.items && raw.items.length) {
      // La página tenía tarjetas pero ninguna pasó el filtro de tipo: no cachear para no envenenar reintentos.
    } else setCache(cacheKey, out);
    cb(null, out);
  }
  var cached = getCache(cacheKey);
  if (cached) return cb(null, cached);
  runPage(url, pageExtractList, { timeoutMs: PAGE_TIMEOUT, validate: pageValidBasic }, function (err, raw) {
    if (err) { log("browse error " + pt + " p" + page + ": " + (err && err.message || err)); return cb(err); }
    try { finish(raw); } catch (e) { cb(e); }
  });
}

/* ------------------------------------------------------------------ */
/* Episodios                                                            */
/* ------------------------------------------------------------------ */
function shapeEpisodes(slug, parsed, season) {
  var all = parsed && Array.isArray(parsed.all) ? parsed.all : [];
  var seasons = parsed && Array.isArray(parsed.seasons) ? parsed.seasons.slice() : [];
  if (!seasons.length) seasons = [season];
  var eps = [];
  all.forEach(function (ep) {
    if (ep.season !== season) return;
    eps.push({
      id: "sl_ep_" + slug + "_t" + ep.season + "e" + ep.number,
      title: ep.title || ("Episodio " + ep.number),
      number: ep.number,
      season: ep.season,
      duration: ep.duration || "",
      picture: ep.picture || ""
    });
  });
  return { seasons: seasons, episodes: eps, season: season };
}

function episodes(contentId, seasonNum, cb) {
  var m = /^sl_(?:series|anime|novel)_([a-z0-9-]+)$/i.exec(String(contentId || ""));
  if (!m) return cb(new Error("Serie SoloLatino no v\u00e1lida"));
  var slug = m[1].toLowerCase();
  var season = Math.max(1, parseInt(seasonNum, 10) || 1);
  var cacheKey = "eps:" + slug;
  var cached = getCache(cacheKey);
  if (cached) return cb(null, shapeEpisodes(slug, cached, season));
  runPage(BASE + "/serie/" + slug, pageExtractEpisodes, { timeoutMs: PAGE_TIMEOUT, validate: pageValidBasic }, function (err, raw) {
    if (err) return cb(err);
    try {
      var parsed = {
        seasons: raw && Array.isArray(raw.seasons) ? raw.seasons : [],
        all: raw && Array.isArray(raw.episodes) ? raw.episodes : []
      };
      setCache(cacheKey, parsed);
      cb(null, shapeEpisodes(slug, parsed, season));
    } catch (e) { cb(e); }
  });
}

/* ------------------------------------------------------------------ */
/* Resolución del reproductor                                           */
/* ------------------------------------------------------------------ */
var EMBED_HOSTS = ["pelisserieshoy.com", "embed69.org", "voe.sx", "voe.st", "streamtape.com", "streamtape.net", "tapecontent.net", "filemoon.sx", "filemoon.to", "doodstream.com", "dood.la", "dood.wtf", "mixdrop.co", "mixdrop.to", "mp4upload.com", "vimeo.com", "ok.ru", "youtube.com", "youtu.be", "streamwish.to", "streamwish.com", "vidara.to", "vidara.so", "wishembed.pro", "streamhide.to", "filelions.to"];
function isAllowedEmbedHost(h) {
  h = String(h || "").toLowerCase();
  for (var i = 0; i < EMBED_HOSTS.length; i++) {
    var d = EMBED_HOSTS[i];
    if (h === d || (h.length > d.length && h.slice(-(d.length + 1)) === "." + d)) return true;
  }
  return false;
}
function isAllowedEmbed(u) {
  try {
    var p = new URL(String(u || ""));
    if (p.protocol !== "https:" && p.protocol !== "http:") return false;
    return isAllowedEmbedHost(p.hostname);
  } catch (_) { return false; }
}

/*
 * El reproductor externo comprueba la sesión/Cloudflare de la ventana oculta
 * (cookies y UA). Antes de mostrar un embed en la ventana principal se copian
 * sus cookies y se ajustan UA/Referer para los dominios de reproductores.
 */
var embedHooksInstalled = false;
function installEmbedSessionHooks() {
  if (embedHooksInstalled) return;
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.session || !electron.session.defaultSession) return;
  embedHooksInstalled = true;
  try {
    var patterns = [];
    for (var i = 0; i < EMBED_HOSTS.length; i++) {
      patterns.push("*://" + EMBED_HOSTS[i] + "/*");
      patterns.push("*://*." + EMBED_HOSTS[i] + "/*");
    }
    electron.session.defaultSession.webRequest.onBeforeSendHeaders({ urls: patterns }, function (details, callback) {
      try {
        var h = urlmod.parse(String(details.url || "")).hostname || "";
        if (isAllowedEmbedHost(h)) {
          details.requestHeaders["User-Agent"] = USER_AGENT;
          details.requestHeaders["Accept-Language"] = "es-419,es;q=0.9,en;q=0.6";
          var ref = String(details.requestHeaders["Referer"] || details.requestHeaders["referer"] || "");
          if (!ref || /localhost|127\.0\.0\.1/i.test(ref)) {
            details.requestHeaders["Referer"] = "https://sololatino.net/";
          }
        }
      } catch (_) {}
      callback({ requestHeaders: details.requestHeaders });
    });
    electron.session.defaultSession.webRequest.onHeadersReceived({ urls: patterns }, function (details, callback) {
      try {
        var h = urlmod.parse(String(details.url || "")).hostname || "";
        if (isAllowedEmbedHost(h) && details.responseHeaders) {
          var keys = Object.keys(details.responseHeaders);
          for (var k = 0; k < keys.length; k++) {
            var lk = keys[k].toLowerCase();
            if (lk === "content-security-policy" || lk === "x-frame-options" || lk === "content-security-policy-report-only") {
              delete details.responseHeaders[keys[k]];
            }
          }
        }
      } catch (_) {}
      callback({ responseHeaders: details.responseHeaders });
    });
  } catch (_) {}
}
function syncEmbedCookies(cb) {
  installEmbedSessionHooks();
  markEmbedGuard();
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.session) { if (cb) cb(); return; }
  var src = null, dst = null;
  try {
    src = electron.session.fromPartition("persist:sololatino");
    dst = electron.session.defaultSession;
  } catch (_) {}
  if (!src || !dst || !src.cookies || !dst.cookies) { if (cb) cb(); return; }
  src.cookies.get({}).then(function (list) {
    var tasks = [];
    (list || []).forEach(function (c) {
      if (!c || !c.name) return;
      var dom = String(c.domain || "").replace(/^\./, "").toLowerCase();
      if (!isAllowedEmbedHost(dom)) return;
      var det = {
        url: (c.secure ? "https://" : "http://") + dom + (c.path || "/"),
        name: c.name,
        value: c.value,
        path: c.path || "/",
        secure: !!c.secure,
        httpOnly: !!c.httpOnly
      };
      if (c.domain && c.domain.charAt(0) === ".") det.domain = c.domain;
      if (c.sameSite) det.sameSite = c.sameSite;
      if (c.expirationDate) det.expirationDate = c.expirationDate;
      else if (!c.session && c.expires) det.expirationDate = c.expires;
      try { tasks.push(dst.cookies.set(det).catch(function () {})); } catch (_) {}
    });
    Promise.all(tasks).then(function () { if (cb) cb(); }, function () { if (cb) cb(); });
  }, function () { if (cb) cb(); });
}

/*
 * Bloqueo de pupups/capas trampa en los reproductores embebidos: algunos
 * embeds (p. ej. Vidhide/morencius) sustituyen window.open, inyectan capas
 * transparentes a pantalla completa que secuestran el clic y dialogos de
 * publicidad. El guard hace inerte window.open y, en los hosts de ese tipo,
 * elimina periodicamente esas capas ajenas al reproductor para que el clic
 * llegue al boton real de JWPlayer.
 */
var embedGuardTimer = null;
var embedGuardAt = 0;
var EXTRA_GUARD_HOSTS = /^(?:[a-z0-9-]+\.)*(?:morencius\.com|hanerix\.com|allisonargueworker\.com)$/i;
function __xuperEmbedGuard() {
  try {
    var TRAP_HOST = /^(?:[a-z0-9-]+\.)*(?:morencius\.com|hanerix\.com|allisonargueworker\.com)$/i;
    if (!window.__xuperPopupGuard) {
      window.__xuperPopupGuard = true;
      var fake = { closed: false, focus: function () {}, blur: function () {}, close: function () {}, postMessage: function () {}, location: { href: "", replace: function () {}, assign: function () {} } };
      try { window.open = function () { return fake; }; } catch (_) {}
    }
    if (!TRAP_HOST.test(String(location.hostname || ""))) return;
    if (window.__xuperTrapGuard) return;
    window.__xuperTrapGuard = true;
    function isTrap(el) {
      try {
        if (!el || el.nodeType !== 1) return false;
        if (el === document.documentElement || el === document.body || el === document.head) return false;
        if (el.closest && (el.closest(".jwplayer") || el.closest("#adbd"))) return false;
        var cs = getComputedStyle(el);
        var z = parseInt(cs.zIndex, 10) || 0;
        var r = el.getBoundingClientRect();
        var big = r.width >= innerWidth * 0.55 && r.height >= innerHeight * 0.5;
        var tag = el.tagName;
        if (el.classList && el.classList.contains("di")) return true;
        if (el.parentElement === document.documentElement) return true;
        if (el.parentElement === document.body && (tag === "DIV" || tag === "IFRAME") && !el.querySelector(".jwplayer") && (z > 100000 || (big && (cs.position === "fixed" || cs.position === "absolute")))) return true;
        if (tag === "IFRAME" && el.hasAttribute("sandbox") && el.getAttribute("srcdoc")) return true;
        return false;
      } catch (_) { return false; }
    }
    function clean() {
      try {
        var roots = [document.documentElement, document.body];
        for (var i = 0; i < roots.length; i++) {
          if (!roots[i]) continue;
          var kids = Array.prototype.slice.call(roots[i].children || []);
          for (var j = 0; j < kids.length; j++) {
            var el = kids[j];
            if (el === document.head || el === document.body) continue;
            if (isTrap(el)) {
              try { el.remove(); } catch (_) { try { el.style.display = "none"; el.style.pointerEvents = "none"; } catch (__) {} }
            }
          }
        }
      } catch (_) {}
    }
    try { new MutationObserver(clean).observe(document.documentElement, { childList: true, subtree: true }); } catch (_) {}
    try { setInterval(clean, 400); } catch (_) {}
    clean();
  } catch (_) {}
}
var EMBED_GUARD_CODE = "(" + __xuperEmbedGuard.toString() + ")();";
function ensureEmbedGuardTimer() {
  if (embedGuardTimer) return;
  embedGuardTimer = setInterval(function () {
    try {
      if (Date.now() - embedGuardAt > 15 * 60 * 1000) {
        clearInterval(embedGuardTimer);
        embedGuardTimer = null;
        return;
      }
      var electron = null;
      try { electron = require("electron"); } catch (_) {}
      if (!electron) return;
      var pw = findMainAppWindow(electron);
      if (!pw || pw.isDestroyed()) return;
      var wc = pw.webContents;
      var frames = [];
      try { frames = (wc.mainFrame && wc.mainFrame.framesInSubtree) || []; } catch (_) { frames = []; }
      for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        if (!f) continue;
        var u = "";
        try { u = String(f.url || ""); } catch (_) { continue; }
        if (!/^https?:\/\//i.test(u)) continue;
        var h = "";
        try { h = new URL(u).hostname.toLowerCase(); } catch (_) { continue; }
        if (/^localhost$|^127\.0\.0\.1$/.test(h)) continue;
        if (!isAllowedEmbedHost(h) && !EXTRA_GUARD_HOSTS.test(h)) continue;
        try {
          var pr = f.executeJavaScript(EMBED_GUARD_CODE, false);
          if (pr && pr.catch) pr.catch(function () {});
        } catch (_) {}
      }
    } catch (_) {}
  }, 1200);
  try { if (embedGuardTimer.unref) embedGuardTimer.unref(); } catch (_) {}
}
function markEmbedGuard() {
  embedGuardAt = Date.now();
  ensureEmbedGuardTimer();
}

/*
 * Vista embebida (WebContentsView) para reproducir en la ventana principal.
 * El reproductor SoloLatino sólo permite iframes desde sololatino.net
 * (CSP frame-ancestors), así que se carga como documento de nivel superior
 * en una vista hija de la ventana con la misma partición persist:sololatino.
 */
var embedView = null;
var embedParentWin = null;
var embedLastBounds = null;

function findMainAppWindow(electron) {
  try {
    var wins = electron.BrowserWindow.getAllWindows();
    var i, w, u;
    for (i = 0; i < wins.length; i++) {
      w = wins[i];
      if (!w || w.isDestroyed() || w === win) continue;
      u = "";
      try { u = w.webContents.getURL() || ""; } catch (_) {}
      if (/\/ui\/index\.html/i.test(u)) return w;
    }
    for (i = 0; i < wins.length; i++) {
      w = wins[i];
      if (w && !w.isDestroyed() && w !== win) return w;
    }
  } catch (_) {}
  return null;
}

function normalizeEmbedBounds(b, parentWindow) {
  b = b || {};
  var x = Number(b.x) || 0, y = Number(b.y) || 0;
  var width = Number(b.width) || 0, height = Number(b.height) || 0;
  var zoom = 1;
  try { zoom = parentWindow.webContents.getZoomFactor() || 1; } catch (_) {}
  x = Math.round(x * zoom); y = Math.round(y * zoom);
  width = Math.round(width * zoom); height = Math.round(height * zoom);
  var cw = 0, ch = 0;
  try { var cb = parentWindow.getContentBounds(); cw = cb.width; ch = cb.height; } catch (_) {}
  if (!cw || !ch) { try { var cs = parentWindow.getContentSize(); cw = cs[0]; ch = cs[1]; } catch (_) {} }
  if (x < 0) x = 0;
  if (y < 0) y = 0;
  if (width < 1) width = 1;
  if (height < 1) height = 1;
  if (cw > 0 && x + width > cw) width = Math.max(1, cw - x);
  if (ch > 0 && y + height > ch) height = Math.max(1, ch - y);
  return { x: x, y: y, width: width, height: height };
}

function closeEmbedView() {
  if (embedView) {
    var v = embedView;
    embedView = null;
    try {
      if (embedParentWin && !embedParentWin.isDestroyed() && embedParentWin.contentView && embedParentWin.contentView.removeChildView) {
        embedParentWin.contentView.removeChildView(v);
      }
    } catch (_) {}
    try { v.webContents.stop(); } catch (_) {}
    try { v.webContents.close(); } catch (_) {}
    try { if (!v.webContents.isDestroyed()) v.webContents.destroy(); } catch (_) {}
  }
  embedParentWin = null;
  embedLastBounds = null;
  return { ok: true };
}

function openEmbedView(payload) {
  payload = payload || {};
  var url = String(payload.url || "");
  if (!isAllowedEmbed(url)) return { ok: false, error: "URL de reproductor no permitida" };
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.WebContentsView) return { ok: false, error: "WebContentsView no disponible" };
  var pw = findMainAppWindow(electron);
  if (!pw) return { ok: false, error: "Ventana principal no disponible" };
  closeEmbedView();
  var bounds = normalizeEmbedBounds(payload.bounds, pw);
  var view = null;
  try {
    view = new electron.WebContentsView({
      webPreferences: {
        partition: "persist:sololatino",
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
        spellcheck: false,
        autoplayPolicy: "no-user-gesture-required"
      }
    });
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  try { view.setBounds(bounds); } catch (_) {}
  try { if (view.setBackgroundColor) view.setBackgroundColor("#000000"); } catch (_) {}
  try { pw.contentView.addChildView(view); } catch (e) {
    try { view.webContents.close(); } catch (_) {}
    return { ok: false, error: String(e && e.message || e) };
  }
  try { view.setVisible(true); } catch (_) {}
  embedView = view;
  embedParentWin = pw;
  embedLastBounds = bounds;
  try { view.webContents.setWindowOpenHandler(function () { return { action: "deny" }; }); } catch (_) {}
  try {
    view.webContents.on("before-input-event", function (ev, input) {
      if (!input || input.type !== "keyDown") return;
      var k = String(input.key || "");
      var code = Number(input.keyCode) || 0;
      if (k === "Escape" || k === "BrowserBack" || code === 27 || code === 461 || code === 8) {
        try { ev.preventDefault(); } catch (_) {}
        try {
          if (embedParentWin && !embedParentWin.isDestroyed()) {
            embedParentWin.webContents.executeJavaScript("window.__xuperCloseEmbed && window.__xuperCloseEmbed()").catch(function () {});
          }
        } catch (_) {}
      }
    });
  } catch (_) {}
  try {
    view.webContents.on("did-finish-load", function () {
      try { view.webContents.focus(); } catch (_) {}
    });
  } catch (_) {}
  try {
    var lp = view.webContents.loadURL(url, { userAgent: USER_AGENT, httpReferrer: "https://sololatino.net/" });
    if (lp && lp.catch) lp.catch(function (e) { log("embed view loadURL error: " + (e && e.message || e)); });
  } catch (e) {
    closeEmbedView();
    return { ok: false, error: String(e && e.message || e) };
  }
  try {
    pw.once("closed", function () { if (embedParentWin === pw) closeEmbedView(); });
  } catch (_) {}
  return { ok: true };
}

function setEmbedBounds(payload) {
  if (!embedView || !embedParentWin || embedParentWin.isDestroyed()) return { ok: false };
  var bounds = normalizeEmbedBounds((payload && payload.bounds) || payload, embedParentWin);
  embedLastBounds = bounds;
  try { embedView.setBounds(bounds); } catch (_) {}
  return { ok: true };
}

function registerEmbedIpc() {
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.ipcMain) return;
  try {
    electron.ipcMain.handle("xuper:embed:open", function (ev, payload) { return openEmbedView(payload); });
    electron.ipcMain.handle("xuper:embed:bounds", function (ev, payload) { return setEmbedBounds(payload); });
    electron.ipcMain.handle("xuper:embed:close", function () { return closeEmbedView(); });
  } catch (_) {}
}
registerEmbedIpc();
function escapeAttr(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function buildEmbedHtml(embedUrl) {
  var src = escapeAttr(embedUrl);
  return "<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"referrer\" content=\"origin\"><title>SoloLatino \u00b7 Reproductor</title>" +
    "<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden}" +
    "iframe{position:fixed;left:0;top:0;width:100%;height:100%;border:0;background:#000}</style></head>" +
    "<body><iframe src=\"" + src + "\" allow=\"autoplay; fullscreen; encrypted-media; picture-in-picture\" " +
    "allowfullscreen referrerpolicy=\"origin\"></iframe></body></html>";
}

/*
 * Salud de hosts de reproductores: si el primer servidor de SoloLatino está
 * bloqueado/caído para esta sesión (p. ej. Cloudflare 1006), se prueba el
 * siguiente botón de servidor de la página antes de devolver el embed.
 */
var embedHostHealth = {};
var EMBED_HEALTH_TTL = 5 * 60 * 1000;
function probeEmbedUrl(url, cb) {
  var host = "";
  try { host = new URL(String(url || "")).hostname.toLowerCase(); } catch (_) { return cb(true); }
  var now = Date.now();
  var cached = embedHostHealth[host];
  if (cached && (now - cached.at) < EMBED_HEALTH_TTL) return cb(!!cached.ok);
  if (!isAllowedEmbed(url)) return cb(true);
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.net || !electron.session) return cb(true);
  var done = false;
  var timer = null;
  function finish(ok) {
    if (done) return;
    done = true;
    if (timer) { try { clearTimeout(timer); } catch (_) {} }
    embedHostHealth[host] = { ok: !!ok, at: Date.now() };
    log("probe " + host + " -> " + (ok ? "ok" : "fail"));
    cb(!!ok);
  }
  try {
    var sess = electron.session.fromPartition("persist:sololatino");
    var req = electron.net.request({ method: "GET", url: url, session: sess, useSessionCookies: true });
    req.setHeader("User-Agent", USER_AGENT);
    req.setHeader("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
    req.setHeader("Accept-Language", "es-419,es;q=0.9,en;q=0.6");
    req.setHeader("Referer", "https://sololatino.net/");
    req.on("response", function (res) {
      var code = Number(res.statusCode) || 0;
      var ok = code >= 200 && code < 400;
      try { res.on("data", function () {}); res.on("end", function () {}); } catch (_) {}
      finish(ok);
      try { res.destroy(); } catch (_) {}
    });
    req.on("error", function () { finish(false); });
    timer = setTimeout(function () {
      try { req.abort(); } catch (_) {}
      finish(false);
    }, 8000);
    req.end();
  } catch (_) { finish(true); }
}

function resolve(contentId, cb) {
  var cid = String(contentId || "");
  var url = "";
  var mMovie = /^sl_movie_([a-z0-9-]+)$/i.exec(cid);
  var mEp = /^sl_ep_([a-z0-9-]+)_t(\d+)e(\d+)$/i.exec(cid);
  if (mMovie) {
    url = BASE + "/pelicula/" + mMovie[1];
  } else if (mEp) {
    url = BASE + "/serie/" + mEp[1] + "/temporada-" + parseInt(mEp[2], 10) + "/episodio-" + parseInt(mEp[3], 10);
  } else {
    return cb(new Error("Contenido SoloLatino no reconocido"));
  }
  var tried = [];
  function attempt() {
    var expr = "(" + pageResolvePlayer.toString() + ")(" + JSON.stringify(tried) + ")";
    var opts = { timeoutMs: PAGE_TIMEOUT };
    if (tried.length) { opts.reuse = true; opts.expectedUrl = url; }
    runPage(url, expr, opts, function (err, data) {
      if (err) return cb(err);
      if (!data || !data.ok || !data.url) {
        if (tried.length) return cb(new Error("SoloLatino: sin servidor de video disponible"));
        return cb(new Error("SoloLatino: " + ((data && data.error) || "sin servidor de video")));
      }
      var real = String(data.url || "");
      if (!/^https?:\/\//i.test(real)) return cb(new Error("SoloLatino: URL de reproductor inv\u00e1lida"));
      var port = Number(process.env.XUPER_SERVICE_PORT) || 8915;
      var wrapper = "http://localhost:" + port + "/sololatino/embed?url=" + encodeURIComponent(real);
      var allowed = isAllowedEmbed(real);
      var out = {
        url: real,
        embedUrl: real,
        wrapperUrl: allowed ? wrapper : "",
        isEmbed: true,
        embedType: "iframe",
        type: data.type || "iframe",
        server: data.label || "SoloLatino"
      };
      if (!allowed) return cb(null, out);
      probeEmbedUrl(real, function (healthy) {
        if (!healthy && Number(data.remaining) > 0 && data.tok) {
          tried.push(data.tok);
          return attempt();
        }
        syncEmbedCookies(function () { cb(null, out); });
      });
    });
  }
  attempt();
}

/* ------------------------------------------------------------------ */
/* Índice de deduplicación (LaMovie + Cuevana + Pluto VOD)              */
/* ------------------------------------------------------------------ */
function fetchJson(url, cb) {
  var redirects = 0;
  function go(target) {
    var req = https.get(target, {
      headers: {
        "User-Agent": USER_AGENT,
        "Accept": "application/json,text/plain,*/*",
        "Accept-Language": "es-ES,es;q=0.9"
      }
    }, function (res) {
      var code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location && redirects < 3) {
        redirects++;
        res.resume();
        return go(urlmod.resolve(target, res.headers.location));
      }
      if (code !== 200) {
        res.resume();
        return cb(new Error("HTTP " + code));
      }
      var chunks = [];
      res.on("data", function (d) { chunks.push(d); });
      res.on("end", function () {
        try { cb(null, JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
        catch (e) { cb(new Error("JSON inv\u00e1lido")); }
      });
    });
    req.on("error", cb);
    req.setTimeout(15000, function () {
      try { req.destroy(); } catch (_) {}
      cb(new Error("tiempo agotado"));
    });
  }
  go(url);
}

function addIndexTitle(title, alias) {
  if (!indexKeys) indexKeys = {};
  var keys = titleKeys(title, alias);
  for (var i = 0; i < keys.length; i++) indexKeys[keys[i]] = 1;
}
function addIndexPosts(posts) {
  if (!Array.isArray(posts)) return;
  for (var i = 0; i < posts.length; i++) {
    var p = posts[i];
    if (!p) continue;
    addIndexTitle(p.title || p.name || "", p.original_title || p.alias || "");
  }
}

function fetchListingPage(apiBase, pt, page, cb) {
  var url = apiBase + "/listing/" + pt + "?page=" + page + "&orderBy=ID&order=desc&postType=" + pt + "&postsPerPage=30";
  fetchJson(url, function (err, data) {
    if (err) return cb(err);
    var box = data && data.data || {};
    var posts = Array.isArray(box.posts) ? box.posts : [];
    var last = Number(box.pagination && box.pagination.last_page) || 1;
    if (last > 800) last = 800;
    if (last < 1) last = 1;
    cb(null, { posts: posts, lastPage: last });
  });
}

function persistDedupe() {
  try {
    var payload = JSON.stringify({ at: indexStateAt, keys: indexKeys || {} });
    fs.writeFile(DEDUPE_FILE, payload, "utf8", function (err) {
      if (err) log("no se pudo guardar \u00edndice de deduplicaci\u00f3n: " + err.message);
    });
  } catch (e) { log("no se pudo guardar \u00edndice: " + (e && e.message || e)); }
}

function flushIndexWaiters() {
  var list = indexWaiters.slice();
  indexWaiters = [];
  for (var i = 0; i < list.length; i++) {
    try { list[i](); } catch (_) {}
  }
}

function enqueueBuild(task) {
  buildPending++;
  buildQueue.push(task);
}
function pumpBuild() {
  while (buildActive < LIST_CONCURRENCY && buildQueue.length) {
    var t = buildQueue.shift();
    buildActive++;
    (function (task) {
      fetchListingPage(task.base, task.pt, task.page, function (err, res) {
        buildActive--;
        buildPending--;
        if (err) {
          buildErrors++;
        } else if (res) {
          addIndexPosts(res.posts);
          if (task.page === 1 && res.lastPage > 1) {
            for (var p = 2; p <= res.lastPage; p++) {
              enqueueBuild({ base: task.base, pt: task.pt, page: p });
            }
          }
        }
        if (buildPending <= 0 && buildActive <= 0) finishBuild();
        else pumpBuild();
      });
    })(t);
  }
  if (buildPending <= 0 && buildActive <= 0 && !indexReady) finishBuild();
}
function finishBuild() {
  if (indexReady) return;
  indexReady = true;
  indexBuilding = false;
  indexStateAt = buildErrors > 40 ? 0 : Date.now();
  persistDedupe();
  log("índice de deduplicación listo: " + Object.keys(indexKeys || {}).length + " claves" + (buildErrors ? " (" + buildErrors + " errores)" : ""));
  flushIndexWaiters();
}
function startBuild() {
  indexBuilding = true;
  indexKeys = {};
  buildQueue = [];
  buildActive = 0;
  buildPending = 0;
  buildErrors = 0;
  var seeds = [
    ["https://lamovie.org/wp-api/v1", "movies"],
    ["https://lamovie.org/wp-api/v1", "tvshows"],
    ["https://lamovie.org/wp-api/v1", "animes"],
    ["https://lamovie.org/wp-api/v1", "novels"],
    ["https://cuevanas3.pro/wp-api/v1", "movies"],
    ["https://cuevanas3.pro/wp-api/v1", "tvshows"],
    ["https://cuevanas3.pro/wp-api/v1", "animes"]
  ];
  for (var i = 0; i < seeds.length; i++) enqueueBuild({ base: seeds[i][0], pt: seeds[i][1], page: 1 });
  try {
    var pluto = require("./pluto-vod");
    if (pluto && typeof pluto.getCatalog === "function") {
      pluto.getCatalog("movies", function (e, list) { if (!e && Array.isArray(list)) list.forEach(function (x) { if (x) addIndexTitle(x.title, x.alias || ""); }); });
      pluto.getCatalog("shows", function (e, list) { if (!e && Array.isArray(list)) list.forEach(function (x) { if (x) addIndexTitle(x.title, x.alias || ""); }); });
    }
  } catch (_) {}
  pumpBuild();
}
function ensureIndex() {
  if (indexBuilding || indexReady) return;
  var state = null;
  try {
    if (fs.existsSync(DEDUPE_FILE)) {
      state = JSON.parse(fs.readFileSync(DEDUPE_FILE, "utf8"));
    }
  } catch (e) { state = null; }
  if (state && state.at && Date.now() - state.at < INDEX_TTL && state.keys && Object.keys(state.keys).length > 200) {
    indexKeys = state.keys;
    indexReady = true;
    indexStateAt = state.at;
    return;
  }
  startBuild();
}

function applyFilter(items) {
  var list = Array.isArray(items) ? items : [];
  var otherKeys = {};
  var i;
  for (i = 0; i < list.length; i++) {
    var it = list[i];
    if (!it) continue;
    if (it.source === "sololatino" || /^sl_/.test(String(it.id || ""))) continue;
    var oks = titleKeys(it.title || it.name || "", it.alias || it.originalName || "");
    for (var j = 0; j < oks.length; j++) otherKeys[oks[j]] = 1;
  }
  var localSeen = {};
  var out = [];
  var removed = 0;
  for (i = 0; i < list.length; i++) {
    var item = list[i];
    if (!item) continue;
    var isSl = item.source === "sololatino" || /^sl_/.test(String(item.id || ""));
    if (!isSl) { out.push(item); continue; }
    var keys = titleKeys(item.title || item.name || "", item.alias || "");
    var dup = !keys.length;
    for (var n = 0; n < keys.length && !dup; n++) {
      var k = keys[n];
      if (otherKeys[k] || localSeen[k] || (indexKeys && indexKeys[k])) dup = true;
    }
    if (dup) { removed++; continue; }
    for (var m = 0; m < keys.length; m++) localSeen[keys[m]] = 1;
    out.push(item);
  }
  return { items: out, removed: removed };
}

function filterCatalog(items, cb) {
  ensureIndex();
  var answered = false;
  function answer() {
    if (answered) return;
    answered = true;
    try {
      var res = applyFilter(items);
      cb(null, res.items, { removed: res.removed, indexReady: indexReady });
    } catch (e) {
      cb(e, items, { removed: 0, indexReady: false });
    }
  }
  if (indexReady || !indexBuilding) return setImmediate(answer);
  indexWaiters.push(answer);
  var t = setTimeout(answer, INDEX_MAX_WAIT);
  if (t && t.unref) t.unref();
}

/* ------------------------------------------------------------------ */
/* Ciclo de vida                                                        */
/* ------------------------------------------------------------------ */
function close() {
  try { closeEmbedView(); } catch (_) {}
  try { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); } catch (_) {}
  timers = [];
  try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) {}
  win = null;
  queue = [];
  busy = false;
}
function clearCache() {
  cache = {};
}

// Precalienta el índice de dedupe poco después de arrancar el servicio.
try {
  var warm = setTimeout(function () { try { ensureIndex(); } catch (_) {} }, 2500);
  if (warm && warm.unref) warm.unref();
} catch (_) {}

module.exports = {
  browse: browse,
  episodes: episodes,
  resolve: resolve,
  filterCatalog: filterCatalog,
  isAllowedEmbed: isAllowedEmbed,
  buildEmbedHtml: buildEmbedHtml,
  clearCache: clearCache,
  close: close,
  _internal: {
    normKey: normKey,
    isAllowedEmbed: isAllowedEmbed,
    buildEmbedHtml: buildEmbedHtml,
    _ensureIndexForTests: ensureIndex
  }
};
