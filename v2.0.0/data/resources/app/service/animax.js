"use strict";
/*
 * Animax Latinoamérica (animaxlatino.ai.studio) como fuente ANIME de XuPer TV.
 *
 * - API pública JSON: /api/animes?q=&genero=&anio=&formato=&sort=&page=&limit=
 *   devuelve items, total, totalPages, catalogTotal, genres, years y lastSyncAt.
 * - /api/featured, /api/updates y /api/sub-animes completan el catálogo.
 * - Los ítems enlazan a sitios externos (latanime.org, animeav1.com): se
 *   muestran como fichas externas, igual que las de DoramasYT.
 */
var https = require("https");
var zlib = require("zlib");

var BASE = "https://animaxlatino.ai.studio";
var USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
var TTL = 60000;
var cache = {};

function log(msg) {
  try { console.log("[animax] " + msg); } catch (_) {}
}

function getJson(path, cb) {
  var hit = cache[path];
  if (hit && Date.now() - hit.at < TTL) return cb(null, hit.data);
  var done = false;
  function finish(err, data) {
    if (done) return;
    done = true;
    cb(err, data);
  }
  var req = https.get(BASE + path, {
    headers: {
      "User-Agent": USER_AGENT,
      "Accept": "application/json",
      "Accept-Encoding": "gzip, deflate"
    }
  }, function (res) {
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      var enc = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (enc.indexOf("gzip") >= 0) buf = zlib.gunzipSync(buf);
        else if (enc.indexOf("deflate") >= 0) buf = zlib.inflateSync(buf);
      } catch (_) {}
      if (res.statusCode !== 200) return finish(new Error("Animax HTTP " + res.statusCode));
      try {
        var data = JSON.parse(buf.toString("utf8"));
        cache[path] = { at: Date.now(), data: data };
        finish(null, data);
      } catch (_) {
        finish(new Error("Animax: respuesta no válida"));
      }
    });
    res.on("error", function (e) { finish(e); });
  });
  req.on("error", function (e) { finish(e); });
  req.setTimeout(20000, function () {
    try { req.destroy(); } catch (_) {}
    finish(new Error("Animax: tiempo de espera agotado"));
  });
}

function shape(item, prefix, row) {
  if (!item || !item.slug) return null;
  return {
    id: String(prefix || "ax_") + item.slug,
    title: String(item.title || item.slug),
    alias: String(item.title || ""),
    kind: String(row || "").indexOf("Novelas") === 0 ? "película" : "anime",
    category: String(row || "").indexOf("Novelas") === 0 ? "serie,novela" : "anime",
    type: "movie",
    year: String(item.year || "—"),
    score: "—",
    duration: "—",
    genres: Array.isArray(item.genres) ? item.genres : [],
    poster: String(item.poster || ""),
    landscape: "",
    backdrop: "",
    synopsis: String(item.synopsis || "Anime de Animax Latinoamérica."),
    director: "Animax Latinoamérica",
    actors: "",
    row: String(row || "Anime · Animax"),
    externalUrl: String(item.url || ""),
    sourcePage: String(item.url || ""),
    external: true,
    portal: false,
    source: "animax",
    episodeCount: Number(item.episodeCount) || 0
  };
}

function list(opts, cb) {
  opts = opts || {};
  var qs = [];
  if (opts.query) qs.push("q=" + encodeURIComponent(opts.query));
  if (opts.genre) qs.push("genero=" + encodeURIComponent(opts.genre));
  if (opts.year) qs.push("anio=" + encodeURIComponent(opts.year));
  qs.push("sort=" + encodeURIComponent(opts.sort || "recent"));
  qs.push("page=" + Math.max(1, parseInt(opts.page, 10) || 1));
  qs.push("limit=24");
  getJson("/api/animes?" + qs.join("&"), function (err, data) {
    if (err) return cb(err);
    var items = (data.items || []).map(function (x) { return shape(x, "ax_", "Anime · Animax"); }).filter(Boolean);
    cb(null, {
      items: items,
      page: Number(data.page) || 1,
      lastPage: Number(data.totalPages) || 1,
      total: Number(data.total) || items.length,
      genres: Array.isArray(data.genres) ? data.genres : [],
      years: Array.isArray(data.years) ? data.years : []
    });
  });
}

function doramas(opts, cb) {
  opts = opts || {};
  var qs = [];
  if (opts.query) qs.push("q=" + encodeURIComponent(opts.query));
  if (opts.genre) qs.push("genero=" + encodeURIComponent(opts.genre));
  if (opts.year) qs.push("anio=" + encodeURIComponent(opts.year));
  qs.push("sort=" + encodeURIComponent(opts.sort || "recent"));
  qs.push("page=" + Math.max(1, parseInt(opts.page, 10) || 1));
  qs.push("limit=24");
  getJson("/api/doramas?" + qs.join("&"), function (err, data) {
    if (err) return cb(err);
    var items = (data.items || []).map(function (x) { return shape(x, "ad_", "Novelas · Animax"); }).filter(Boolean);
    cb(null, {
      items: items,
      page: Number(data.page) || 1,
      lastPage: Number(data.totalPages) || 1,
      total: Number(data.total) || items.length,
      genres: Array.isArray(data.genres) ? data.genres : [],
      years: Array.isArray(data.years) ? data.years : []
    });
  });
}

function nav(cb) {
  list({ page: 1 }, function (err, data) {
    if (err) return cb(err);
    doramas({ page: 1 }, function (derr, ddata) {
      var genres = (data.genres || []).concat((ddata && ddata.genres) || []);
      var years = (data.years || []).concat((ddata && ddata.years) || []);
      cb(null, { genres: genres, years: years });
    });
  });
}

function featured(cb) {
  getJson("/api/featured", function (err, data) {
    if (err) return cb(err);
    cb(null, { items: (data.items || []).map(shape).filter(Boolean) });
  });
}

function updates(cb) {
  getJson("/api/updates", function (err, data) {
    if (err) return cb(err);
    cb(null, { updates: data.updates || [], lastSyncAt: data.lastSyncAt || "" });
  });
}

function abs(u) {
  u = String(u || "");
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return BASE + (u.charAt(0) === "/" ? "" : "/") + u;
}

function tvChannels(cb) {
  getJson("/api/tv-channels", function (err, data) {
    if (err) return cb(err);
    var list = Array.isArray(data.channels) ? data.channels : [];
    var items = list.filter(function (ch) {
      return ch && /^animax-/i.test(String(ch.id || ""));
    }).map(function (ch) {
      return {
        id: String(ch.id),
        name: String(ch.name || ch.id),
        logo: abs(ch.logo),
        language: String(ch.language || ""),
        category: String(ch.category || ""),
        quality: String(ch.quality || ""),
        isAnimax: true
      };
    });
    cb(null, { items: items, checkedAt: data.checkedAt || "" });
  });
}

function probeKind(url, cb) {
  var done = false;
  function finish(kind) { if (done) return; done = true; cb(kind); }
  function detect(buf) {
    var head = buf.toString("latin1");
    if (/^\s*#EXTM3U/i.test(head)) return "hls";
    if (head.slice(0, 64).indexOf("ftyp") >= 0) return "mp4";
    return "";
  }
  try {
    var req = https.get(url, { headers: { "User-Agent": USER_AGENT, "Range": "bytes=0-1023", "Accept": "*/*" } }, function (res) {
      if (res.statusCode !== 200 && res.statusCode !== 206) { res.resume(); return finish(""); }
      var chunks = [], len = 0;
      res.on("data", function (d) {
        chunks.push(d); len += d.length;
        if (len >= 512) {
          try { req.destroy(); } catch (_) {}
          finish(detect(Buffer.concat(chunks)));
        }
      });
      res.on("end", function () { finish(detect(Buffer.concat(chunks))); });
      res.on("error", function () { finish(""); });
    });
    req.on("error", function () { finish(""); });
    req.setTimeout(8000, function () { try { req.destroy(); } catch (_) {} finish(""); });
  } catch (e) { finish(""); }
}

function tvNow(channelId, cb) {
  var id = String(channelId || "").trim();
  if (!id) return cb(new Error("canal requerido"));
  getJson("/api/animax-tv/now?channel=" + encodeURIComponent(id), function (err, data) {
    if (err) return cb(err);
    var fallbacks = (data.fallbackStreams || []).map(function (x) {
      return { url: abs(x && x.url), serverName: String(x && x.serverName || "") };
    }).filter(function (x) { return x.url; });
    var out = {
      channelId: String(data.channelId || id),
      title: String(data.animeTitle || ""),
      episode: String(data.epTitle || ""),
      poster: abs(data.poster),
      isCommercial: !!data.isCommercial,
      streamUrl: abs(data.streamUrl),
      fallbackStreams: fallbacks,
      startedAtMs: Number(data.startedAtMs) || 0,
      endsAtMs: Number(data.endsAtMs) || 0,
      nextProgram: data.nextProgram || null,
      streamKind: ""
    };
    probeKind(out.streamUrl, function (kind) {
      out.streamKind = kind;
      cb(null, out);
    });
  });
}

function close() {
  cache = {};
}

module.exports = {
  BASE: BASE,
  list: list,
  doramas: doramas,
  tvChannels: tvChannels,
  tvNow: tvNow,
  nav: nav,
  featured: featured,
  updates: updates,
  close: close
};
