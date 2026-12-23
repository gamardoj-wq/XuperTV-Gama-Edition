"use strict";

/*
 * Metadatos de IMDb para XuPer TV (sin clave de API).
 * - Usa el buscador público de IMDb (v3.sg.media-imdb.com/suggestion).
 * - Devuelve id IMDb, título, año, póster, reparto y ranking de popularidad.
 * - Solo metadatos: IMDb no ofrece reproducción.
 * - Caché en memoria y en <userData>/imdb-cache.json durante 7 días.
 */

var fs = require("fs");
var path = require("path");
var https = require("https");
var zlib = require("zlib");

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var CACHE_FILE = path.join(DATA_DIR, "imdb-cache.json");
var CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
var VALID = { movie: 1, tvSeries: 1, tvMiniSeries: 1, tvMovie: 1, video: 1, tvSpecial: 1 };

var cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) || {}; } catch (_) { cache = {}; }
var saveTimer = null;
function saveCache() {
  if (saveTimer) return;
  saveTimer = setTimeout(function () {
    saveTimer = null;
    try { fs.writeFileSync(CACHE_FILE, JSON.stringify(cache), "utf8"); } catch (_) {}
  }, 1500);
  if (saveTimer.unref) saveTimer.unref();
}

function requestJson(target, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("Demasiadas redirecciones"));
  var done = false;
  function finish(err, data) { if (done) return; done = true; cb(err, data); }
  var req = https.get(target, {
    headers: { "User-Agent": UA, Accept: "application/json", "Accept-Language": "es-ES,es;q=0.9", "Accept-Encoding": "gzip" },
    timeout: 15000
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return requestJson(new URL(res.headers.location, target).href, function (err, data) { finish(err, data); }, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return finish(new Error("HTTP " + res.statusCode + " de IMDb"));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      try { if (String(res.headers["content-encoding"] || "") === "gzip") buf = zlib.gunzipSync(buf); } catch (_) {}
      var data = null;
      try { data = JSON.parse(buf.toString("utf8")); } catch (_) {}
      finish(null, data);
    });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("IMDb no respondió a tiempo")); });
}

function normalize(entry) {
  if (!entry || !/^tt\d+/.test(String(entry.id || ""))) return null;
  if (entry.qid && !VALID[entry.qid]) return null;
  var image = entry.i && entry.i.imageUrl ? String(entry.i.imageUrl) : "";
  return {
    imdbId: String(entry.id),
    title: String(entry.l || "").trim(),
    year: Number(entry.y) || null,
    type: String(entry.qid || entry.q || ""),
    poster: image,
    cast: String(entry.s || ""),
    rank: Number(entry.rank) || 0
  };
}

function key(text) {
  return String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function search(query, year, cb) {
  if (typeof year === "function") { cb = year; year = 0; }
  var q = String(query || "").trim();
  if (!q) return cb(new Error("Consulta de IMDb vacía"));
  var target = "https://v3.sg.media-imdb.com/suggestion/x/" + encodeURIComponent(q.toLowerCase()) + ".json";
  var cacheKey = "v2|" + target;
  var hit = cache[cacheKey];
  if (hit && Date.now() - hit.at < CACHE_TTL) return cb(null, { query: q, results: hit.val });
  requestJson(target, function (err, data) {
    if (err) return cb(err);
    var results = ((data && data.d) || []).map(normalize).filter(Boolean);
    /* Se respeta el orden de relevancia de IMDb; si hay año, se prefiere el
       resultado más cercano sin desordenar el resto. */
    if (year) {
      results.sort(function (a, b) {
        var ay = a.year ? Math.abs(a.year - year) : 99;
        var by = b.year ? Math.abs(b.year - year) : 99;
        return ay - by;
      });
    }
    cache[cacheKey] = { at: Date.now(), val: results };
    saveCache();
    cb(null, { query: q, results: results });
  });
}

function enrich(item, cb) {
  item = item || {};
  var title = String(item.title || item.name || "").trim();
  var year = Number(String(item.year || "").slice(0, 4)) || 0;
  if (!title) return cb(new Error("Título vacío"));
  search(title, year, function (err, res) {
    if (err) return cb(err);
    var best = (res && res.results || [])[0];
    if (!best) return cb(new Error("IMDb no encontró \"" + title + "\""));
    cb(null, best);
  });
}

module.exports = { search: search, enrich: enrich, cacheFile: CACHE_FILE };
