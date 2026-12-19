"use strict";

/*
 * Metadatos públicos de ViX (vix.com/es-es).
 * - Extrae los VideoContent renderizados en __NEXT_DATA__ (título, sinopsis,
 *   año, géneros y póster del CDN de ViX).
 * - Cachea el resultado en <userData>/vix-meta.json durante 24 h.
 * - No toca la reproducción: ViX protege sus streams; solo se usan metadatos.
 */

var fs = require("fs");
var path = require("path");
var http = require("http");
var https = require("https");
var urlmod = require("url");
var zlib = require("zlib");

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var CACHE_FILE = path.join(DATA_DIR, "vix-meta.json");
var CACHE_TTL = 24 * 60 * 60 * 1000;
var PAGES = ["https://vix.com/es-es", "https://vix.com/es-es/ondemand"];
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

var cache = { at: 0, items: null };

function requestText(target, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var parsed = urlmod.parse(target);
  var mod = parsed.protocol === "https:" ? https : http;
  var req = mod.get(target, {
    headers: { "User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9", Accept: "text/html,*/*", "Accept-Encoding": "gzip" }
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return requestText(urlmod.resolve(target, res.headers.location), cb, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " de ViX"));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buffer = Buffer.concat(chunks);
      var encoding = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (encoding === "gzip") buffer = zlib.gunzipSync(buffer);
        else if (encoding === "deflate") buffer = zlib.inflateSync(buffer);
      } catch (e) {}
      cb(null, buffer.toString("utf8"));
    });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try { req.destroy(); } catch (e) {}
    cb(new Error("tiempo agotado conectando con ViX"));
  });
}

function imageUrl(filePath, query) {
  if (!filePath) return "";
  return "https://images.vix.com" + filePath + (query || "");
}

function genreNames(refs, state) {
  var names = [];
  (refs || []).forEach(function (ref) {
    var key = ref && ref.__ref;
    if (key && state[key] && state[key].name) names.push(String(state[key].name));
    else {
      var match = /"name":"([^"]+)"/.exec(String(key || ""));
      if (match) names.push(match[1]);
    }
  });
  return names;
}

function parsePage(html) {
  var match = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!match) return [];
  var data;
  try { data = JSON.parse(match[1]); } catch (e) { return []; }
  var state = data.props && data.props.apolloState || {};
  var out = [];
  Object.keys(state).forEach(function (key) {
    var entry = state[key];
    if (!entry || entry.__typename !== "VideoContent") return;
    var assets = entry.imageAssets || [];
    var poster = assets.filter(function (a) { return /VERTICAL_POSTER/i.test(a.imageRole || ""); })[0] || {};
    var backdrop = assets.filter(function (a) { return /HORIZONTAL_POSTER/i.test(a.imageRole || ""); })[0] || {};
    var title = String(entry.title || "").trim();
    if (!title) return;
    out.push({
      title: title,
      description: String(entry.description || "").trim(),
      year: Number(entry.copyrightYear) || null,
      genres: genreNames(entry.genresV2, state),
      poster: imageUrl(poster.filePath, "?tr=w-414,ar-2-3,q-80"),
      backdrop: imageUrl(backdrop.filePath, "?tr=w-960,q-80"),
      vixId: String(entry.id || "")
    });
  });
  return out;
}

function fetchAll(cb) {
  var pages = PAGES.slice();
  var out = [];
  var seen = {};
  (function next() {
    if (!pages.length) return cb(null, out);
    var target = pages.shift();
    requestText(target, function (err, html) {
      if (!err && html) {
        parsePage(html).forEach(function (item) {
          var key = item.title.toLowerCase();
          if (seen[key]) return;
          seen[key] = true;
          out.push(item);
        });
      }
      next();
    });
  })();
}

function getMeta(force, cb) {
  if (typeof force === "function") { cb = force; force = false; }
  if (!force && cache.items && Date.now() - cache.at < CACHE_TTL) {
    return cb(null, { at: new Date(cache.at).toISOString(), items: cache.items, cached: true });
  }
  if (!force) {
    try {
      var saved = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
      if (saved && Array.isArray(saved.items) && Date.now() - Date.parse(saved.at || 0) < CACHE_TTL) {
        cache = { at: Date.parse(saved.at), items: saved.items };
        return cb(null, { at: saved.at, items: saved.items, cached: true });
      }
    } catch (e) {}
  }
  fetchAll(function (err, items) {
    if (err) return cb(err);
    cache = { at: Date.now(), items: items };
    try { fs.writeFileSync(CACHE_FILE, JSON.stringify({ at: new Date(cache.at).toISOString(), items: items }), "utf8"); } catch (e) {}
    cb(null, { at: new Date(cache.at).toISOString(), items: items, cached: false });
  });
}

module.exports = { getMeta: getMeta, parsePage: parsePage };
