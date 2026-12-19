"use strict";
/*
 * PelisPlusHD (ww6.pelisplushd.to) como fuente del catálogo de XuPer TV.
 *
 * - El sitio está detrás de Cloudflare: las peticiones simples reciben 403.
 *   Se usa una ventana oculta de Chromium con una partición persistente
 *   ("persist:pelisplushd") para que el reto se resuelva una vez y las
 *   cookies/la sesión queden guardadas (el usuario puede iniciar sesión).
 * - Las páginas se encolan de una en una y se extraen ejecutando JavaScript
 *   en la propia página (DOM ya renderizado).
 * - Catálogo: películas, series, doramas y anime; géneros en /generos/<slug>
 *   y años en /year/<año>. Búsqueda en /search?s=<texto>.
 * - Detalle: sinopsis, año, actores, director, póster, temporadas/episodios
 *   y servidores de reproducción (li.playurl con data-url y data-name).
 */
var urlmod = require("url");

var BASE = "https://ww6.pelisplushd.to";
var USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
var PARTITION = "persist:pelisplushd";
var PAGE_TIMEOUT = 60000;

var win = null;
var queue = [];
var busy = false;
var navCache = null;

function log(msg) {
  try { console.log("[pelisplushd] " + msg); } catch (_) {}
}

function absUrl(u) {
  u = String(u || "");
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return BASE + (u.charAt(0) === "/" ? "" : "/") + u;
}

function ensureWindow() {
  if (win && !win.isDestroyed()) return win;
  var electron = null;
  try { electron = require("electron"); } catch (_) {}
  if (!electron || !electron.BrowserWindow) throw new Error("PelisPlusHD requiere la app de escritorio (Electron)");
  var sess = null;
  try { sess = electron.session.fromPartition(PARTITION); } catch (_) {}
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
    width: 1366,
    height: 900,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      partition: PARTITION,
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
  try { win.webContents.setWindowOpenHandler(function () { return { action: "deny" }; }); } catch (_) {}
  try {
    win.webContents.on("will-navigate", function (ev, target) {
      try {
        var h = urlmod.parse(String(target || "")).hostname || "";
        if (!/(^|\.)pelisplushd\.(to|mx|bz|nu|lol|com)$/i.test(h) && h !== "localhost" && h !== "127.0.0.1") ev.preventDefault();
      } catch (_) {}
    });
  } catch (_) {}
  win.on("closed", function () { win = null; });
  return win;
}

function enqueue(task, cb) {
  queue.push({ task: task, cb: cb });
  pump();
}

function pump() {
  if (busy) return;
  var job = queue.shift();
  if (!job) return;
  busy = true;
  var settled = false;
  job.task(function (err, val) {
    if (settled) return;
    settled = true;
    busy = false;
    try { job.cb(err, val); } catch (_) {}
    pump();
  });
}

function runPage(url, extractExpr, opts, cb) {
  if (typeof extractExpr === "function") extractExpr = "(" + extractExpr.toString() + ")()";
  if (typeof opts === "function") { cb = opts; opts = {}; }
  opts = opts || {};
  var timeoutMs = opts.timeoutMs || PAGE_TIMEOUT;
  var waitExpr = opts.wait || "document.readyState === 'complete' && !!document.body && document.body.innerText.length > 300 && !/just a moment|one moment|un momento|attention required|checking your browser|verify you are human|verifying you are human|verificando que eres humano|enable javascript and cookies|activar javascript|cloudflare/i.test(document.title || '')";
  enqueue(function (done) {
    var w;
    try { w = ensureWindow(); } catch (e) { return done(e); }
    var finished = false;
    var startedAt = Date.now();
    var pollTimer = null;
    var timer = setTimeout(function () {
      finish(new Error("PelisPlusHD: tiempo de espera agotado"));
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
      finish(new Error("PelisPlusHD: error de carga (" + code + ")"));
    }
    function onLoad() { schedulePoll(180); }
    function schedulePoll(ms) {
      if (finished) return;
      if (pollTimer) clearTimeout(pollTimer);
      pollTimer = setTimeout(poll, ms);
    }
    function poll() {
      if (finished) return;
      if (!w || w.isDestroyed()) return finish(new Error("PelisPlusHD: ventana cerrada"));
      w.webContents.executeJavaScript("(() => { try { return (" + waitExpr + "); } catch (e) { return false; } })()", true).then(function (ok) {
        if (finished) return;
        if (!ok) {
          if (Date.now() - startedAt > timeoutMs - 400) return;
          return schedulePoll(650);
        }
        return w.webContents.executeJavaScript(extractExpr, true).then(function (val) {
          if (finished) return;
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

/* ----------------------------- Extracción ----------------------------- */

function parseListExpr() {
  var out = { items: [], lastPage: 1 };
  var cards = document.querySelectorAll("a.Posters-link");
  for (var i = 0; i < cards.length; i++) {
    var a = cards[i];
    var href = a.getAttribute("href") || "";
    var m = /^\/(pelicula|serie|anime)\/([^\/?#]+)/.exec(href);
    if (!m) continue;
    var img = a.querySelector("img");
    var p = a.querySelector(".listing-content p");
    var r = a.querySelector(".rating span");
    out.items.push({
      kind: m[1] === "pelicula" ? "movie" : (m[1] === "serie" ? "serie" : "anime"),
      slug: m[2],
      title: (p ? p.textContent : (img && img.getAttribute("alt")) || "").replace(/^VER\s+/i, "").replace(/\s+Online.*$/i, "").trim(),
      poster: img ? (img.getAttribute("src") || "") : "",
      score: r ? r.textContent.trim() : ""
    });
  }
  var pages = document.querySelectorAll("ul.pagination a.page-link");
  for (var j = 0; j < pages.length; j++) {
    var pm = /[?&]page=(\d+)/.exec(pages[j].getAttribute("href") || "");
    if (pm && Number(pm[1]) > out.lastPage) out.lastPage = Number(pm[1]);
  }
  return out;
}

function detailExpr() {
  var out = {
    title: "", original: "", synopsis: "", year: "", actors: [], director: "",
    poster: "", players: [], seasons: {}, lastSeason: 0
  };
  var h1 = document.querySelector("h1");
  out.title = h1 ? h1.textContent.trim() : "";
  var op = document.querySelector("p.text-opacity");
  out.original = op ? op.textContent.replace(/^@\s*/, "").trim() : "";
  var syn = document.querySelector(".text-large");
  out.synopsis = syn ? syn.textContent.trim() : "";
  var poster = document.querySelector(".card-body .col-sm-3 img");
  out.poster = poster ? (poster.getAttribute("src") || "") : "";
  var blocks = document.querySelectorAll(".sectionDetail");
  for (var b = 0; b < blocks.length; b++) {
    var txt = (blocks[b].textContent || "").replace(/\s+/g, " ").trim();
    var ym = /Fecha de estreno:\s*(\d{4})/.exec(txt);
    if (ym) out.year = ym[1];
    if (/^Actores:/.test(txt)) {
      var aa = blocks[b].querySelectorAll("a");
      for (var k = 0; k < aa.length && out.actors.length < 30; k++) {
        var nm = (aa[k].textContent || "").trim();
        if (nm) out.actors.push(nm);
      }
    }
    if (/^Director:/.test(txt)) {
      var da = blocks[b].querySelector("a");
      out.director = da ? (da.textContent || "").trim() : "";
    }
  }
  var pls = document.querySelectorAll("li.playurl");
  for (var q = 0; q < pls.length; q++) {
    var u = pls[q].getAttribute("data-url") || "";
    if (!u) continue;
    out.players.push({ url: u, lang: pls[q].getAttribute("data-name") || "", server: ((pls[q].querySelector("a") || {}).textContent || "").trim() });
  }
  var eps = document.querySelectorAll('a[href*="/temporada/"]');
  for (var e = 0; e < eps.length; e++) {
    var em = /\/temporada\/(\d+)\/capitulo\/(\d+)/.exec(eps[e].getAttribute("href") || "");
    if (!em) continue;
    var sn = Number(em[1]), en = Number(em[2]);
    (out.seasons[sn] = out.seasons[sn] || []).push(en);
    if (sn > out.lastSeason) out.lastSeason = sn;
  }
  return out;
}

function navExpr() {
  var out = { genres: [], years: [] };
  var seen = {};
  var links = document.querySelectorAll('a[href^="/generos/"], a[href^="/year/"]');
  for (var i = 0; i < links.length; i++) {
    var h = links[i].getAttribute("href") || "";
    var gm = /^\/generos\/([^\/?#]+)/.exec(h);
    if (gm) {
      if (seen["g" + gm[1]]) continue;
      seen["g" + gm[1]] = 1;
      out.genres.push({ slug: gm[1], name: (links[i].textContent || "").trim() });
      continue;
    }
    var ym = /^\/year\/(\d{4})/.exec(h);
    if (ym) {
      if (seen["y" + ym[1]]) continue;
      seen["y" + ym[1]] = 1;
      out.years.push(Number(ym[1]));
    }
  }
  out.years.sort(function (a, b) { return b - a; });
  return out;
}

/* ------------------------------ API pública ------------------------------ */

function probeExpr() {
  var out = { title: document.title, url: location.href, text: ((document.body && document.body.innerText) || "").slice(0, 400), links: [], containers: [] };
  var anchors = document.querySelectorAll("a[href]");
  for (var i = 0; i < anchors.length && out.links.length < 120; i++) {
    var a = anchors[i];
    out.links.push({ h: a.getAttribute("href"), t: (a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 70), c: String(a.className || "").slice(0, 50) });
  }
  var seen = {};
  var all = document.querySelectorAll("div,ul,section,article");
  for (var j = 0; j < all.length && out.containers.length < 60; j++) {
    var el = all[j];
    var cls = String(el.className || "").trim();
    if (!cls || seen[cls]) continue;
    seen[cls] = 1;
    var kids = el.children ? el.children.length : 0;
    if (kids >= 2) out.containers.push({ c: cls.slice(0, 60), n: kids, tag: el.tagName });
  }
  return out;
}

function probe(url, cb) {
  runPage(url, probeExpr, {}, function (err, data) {
    if (err) return cb(err);
    cb(null, data);
  });
}

function probeHtml(url, cb) {
  var expr = function () {
    return { title: document.title, url: location.href, html: document.documentElement.outerHTML };
  };
  runPage(url, expr, {}, function (err, data) {
    if (err) return cb(err);
    cb(null, data);
  });
}

/* path: "list" | "detail" | "nav" - para desarrollo */
function extract(url, path, cb) {
  var expr = path === "detail" ? detailExpr : (path === "nav" ? navExpr : parseListExpr);
  runPage(url, expr, {}, function (err, data) {
    if (err) return cb(err);
    cb(null, data);
  });
}

function nav(cb) {
  if (navCache) return cb(null, navCache);
  runPage(BASE + "/", navExpr, {}, function (err, data) {
    if (err) return cb(err);
    navCache = data;
    cb(null, data);
  });
}

function listUrl(opts) {
  opts = opts || {};
  var type = String(opts.postType || "movies").toLowerCase();
  var page = Math.max(1, parseInt(opts.page, 10) || 1);
  var base = type === "movies" ? "/peliculas" : type === "tvshows" ? "/series" : type === "animes" ? "/animes" : "/generos/dorama";
  if (opts.query) return BASE + "/search?s=" + encodeURIComponent(String(opts.query)) + "&page=" + page;
  if (opts.year) return BASE + "/year/" + encodeURIComponent(String(opts.year)) + "?page=" + page;
  if (opts.genre) return BASE + "/generos/" + encodeURIComponent(String(opts.genre)) + "?page=" + page;
  return BASE + base + "?page=" + page;
}

function browse(opts, cb) {
  opts = opts || {};
  var type = String(opts.postType || "movies").toLowerCase();
  var wantKind = type === "movies" ? "movie" : type === "tvshows" ? "serie" : type === "animes" ? "anime" : null;
  runPage(listUrl(opts), parseListExpr, {}, function (err, data) {
    if (err) return cb(err);
    var items = data.items || [];
    /* Género/año mezclan películas y series: se deja el tipo de la sección. */
    if (wantKind && (opts.genre || opts.year)) items = items.filter(function (x) { return x.kind === wantKind; });
    items.forEach(function (x) {
      x.id = "pp_" + (x.kind === "movie" ? "m" : x.kind === "serie" ? "s" : "a") + "_" + x.slug;
      x.poster = absUrl(x.poster);
    });
    cb(null, { items: items, page: Math.max(1, parseInt(opts.page, 10) || 1), lastPage: data.lastPage || 1, postType: type });
  });
}

function slugFromId(id) {
  var m = /^pp_([msa])_(.+)$/.exec(String(id || ""));
  if (!m) return null;
  return { kind: m[1] === "m" ? "movie" : m[1] === "s" ? "serie" : "anime", slug: m[2] };
}

function detailUrl(kind, slug) {
  return BASE + "/" + (kind === "movie" ? "pelicula" : kind === "serie" ? "serie" : "anime") + "/" + slug;
}

function detail(id, cb) {
  var s = slugFromId(id);
  if (!s) return cb(new Error("id de PelisPlusHD inválido"));
  runPage(detailUrl(s.kind, s.slug), detailExpr, {}, function (err, data) {
    if (err) return cb(err);
    data.kind = s.kind;
    data.slug = s.slug;
    data.poster = absUrl(data.poster);
    cb(null, data);
  });
}

function episodes(id, season, cb) {
  if (typeof season === "function") { cb = season; season = 1; }
  detail(id, function (err, data) {
    if (err) return cb(err);
    season = Number(season) || 1;
    var nums = (data.seasons && data.seasons[season]) || [];
    nums.sort(function (a, b) { return a - b; });
    var eps = nums.map(function (n) {
      return { id: "pp_ep_" + data.slug + "_t" + season + "e" + n, title: "Episodio " + n, number: n, season: season };
    });
    var seasons = Object.keys(data.seasons || {}).map(Number).sort(function (a, b) { return a - b; });
    cb(null, { seasons: seasons, episodes: eps, season: season, title: data.title });
  });
}

function resolve(id, cb) {
  var m = /^pp_ep_(.+)_t(\d+)e(\d+)$/.exec(String(id || ""));
  if (m) {
    var kind = "serie";
    var target = null;
    /* El tipo real se deduce del detalle base: probar serie y anime. */
    var tryKinds = ["serie", "anime"];
    var next = function (idx) {
      if (idx >= tryKinds.length) return cb(new Error("Episodio no encontrado"));
      var u = BASE + "/" + tryKinds[idx] + "/" + m[1] + "/temporada/" + m[2] + "/capitulo/" + m[3];
      runPage(u, detailExpr, {}, function (err, data) {
        if (!err && data && data.players && data.players.length) {
          data.players.forEach(function (p) { p.url = absUrl(p.url); });
          return cb(null, { players: data.players, embed: data.players[0].url, title: data.title, kind: tryKinds[idx] });
        }
        next(idx + 1);
      });
    };
    return next(0);
  }
  var s = slugFromId(id);
  if (!s) return cb(new Error("id de PelisPlusHD inválido"));
  runPage(detailUrl(s.kind, s.slug), detailExpr, {}, function (err, data) {
    if (err) return cb(err);
    var players = (data.players || []).map(function (p) { p.url = absUrl(p.url); return p; });
    if (!players.length) return cb(new Error("Sin servidores de reproducción"));
    cb(null, { players: players, embed: players[0].url, title: data.title, kind: s.kind });
  });
}

function close() {
  try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) {}
  win = null;
  queue = [];
  busy = false;
}

module.exports = {
  BASE: BASE,
  probe: probe,
  probeHtml: probeHtml,
  extract: extract,
  nav: nav,
  browse: browse,
  detail: detail,
  episodes: episodes,
  resolve: resolve,
  close: close
};
