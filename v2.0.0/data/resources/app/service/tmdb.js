"use strict";

/*
 * Metadatos de TMDB para XuPer TV.
 * - La clave se lee de <userData>/tmdb-key.txt (primera línea) o de la
 *   variable de entorno TMDB_API_KEY.
 * - Acepta clave v3 (api_key) o token de lectura v4 (Bearer, empieza por eyJ).
 * - Cachea las respuestas 24 h en <userData>/tmdb-cache.json.
 * - Sin clave devuelve un error con needsKey para que la interfaz lo explique.
 */

var fs = require("fs");
var path = require("path");
var https = require("https");
var zlib = require("zlib");

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var KEY_FILE = path.join(DATA_DIR, "tmdb-key.txt");
var CACHE_FILE = path.join(DATA_DIR, "tmdb-cache.json");
var API = "https://api.themoviedb.org/3";
var IMG = "https://image.tmdb.org/t/p";
var CACHE_TTL = 24 * 60 * 60 * 1000;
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

function readKey() {
  try {
    var saved = fs.readFileSync(KEY_FILE, "utf8").trim().split(/\r?\n/)[0].trim();
    if (saved) return saved;
  } catch (_) {}
  return String(process.env.TMDB_API_KEY || "").trim();
}
function isBearer(key) { return /^eyJ[A-Za-z0-9_.-]{20,}$/.test(key); }
function status() {
  var key = readKey();
  return { hasKey: !!key, kind: key ? (isBearer(key) ? "v4" : "v3") : "", keyFile: KEY_FILE };
}
function imageUrl(file, size) { return file ? IMG + "/" + (size || "w500") + String(file) : ""; }

function request(pathname, cb) {
  var key = readKey();
  if (!key) {
    var missing = new Error("Falta la clave de TMDB: guárdala en " + KEY_FILE);
    missing.needsKey = true;
    return cb(missing);
  }
  var target = API + pathname + (pathname.indexOf("?") >= 0 ? "&" : "?") + "language=es-ES";
  if (!isBearer(key)) target += "&api_key=" + encodeURIComponent(key);
  var headers = { Accept: "application/json" };
  if (isBearer(key)) headers.Authorization = "Bearer " + key;
  var done = false;
  function finish(err, data) { if (done) return; done = true; cb(err, data); }
  var req = https.get(target, { headers: headers, timeout: 15000 }, function (res) {
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      try { if (String(res.headers["content-encoding"] || "") === "gzip") buf = zlib.gunzipSync(buf); } catch (_) {}
      var data = null;
      try { data = JSON.parse(buf.toString("utf8")); } catch (_) {}
      if (res.statusCode < 200 || res.statusCode >= 300) {
        var msg = data && (data.status_message || data.message) || ("HTTP " + res.statusCode + " de TMDB");
        if (res.statusCode === 401) msg = "TMDB rechazó la clave (401). Revisa " + KEY_FILE;
        var err = new Error(msg);
        err.statusCode = res.statusCode;
        return finish(err);
      }
      finish(null, data);
    });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("TMDB no respondió a tiempo")); });
}
function cachedRequest(pathname, cb) {
  var hit = cache[pathname];
  if (hit && Date.now() - hit.at < CACHE_TTL) return cb(null, hit.data);
  request(pathname, function (err, data) {
    if (!err && data) { cache[pathname] = { at: Date.now(), data: data }; saveCache(); }
    cb(err, data);
  });
}

function normalizeResult(entry) {
  if (!entry) return null;
  var mediaType = entry.media_type === "tv" || entry.first_air_date ? "tv" : "movie";
  var title = String(entry.title || entry.name || "").trim();
  if (!title) return null;
  var date = String(entry.release_date || entry.first_air_date || "");
  return {
    tmdbId: Number(entry.id) || 0,
    mediaType: mediaType,
    title: title,
    year: date ? Number(date.slice(0, 4)) || null : null,
    poster: imageUrl(entry.poster_path, "w500"),
    backdrop: imageUrl(entry.backdrop_path, "w780"),
    synopsis: String(entry.overview || "").trim(),
    rating: Number(entry.vote_average) || 0,
    genres: Array.isArray(entry.genre_ids) ? entry.genre_ids : []
  };
}

function search(query, year, cb) {
  var q = String(query || "").trim();
  if (!q) return cb(new Error("Consulta de búsqueda vacía"));
  cachedRequest("/search/multi?query=" + encodeURIComponent(q) + (year ? "&year=" + encodeURIComponent(year) : ""), function (err, data) {
    if (err) return cb(err);
    var list = (data && data.results || []).map(normalizeResult).filter(Boolean).slice(0, 12);
    cb(null, { query: q, results: list });
  });
}

function details(mediaType, id, cb) {
  var type = mediaType === "tv" || mediaType === "series" ? "tv" : "movie";
  if (!Number(id)) return cb(new Error("Id de TMDB no válido"));
  cachedRequest("/" + type + "/" + Number(id) + "?append_to_response=credits,external_ids", function (err, data) {
    if (err) return cb(err);
    var out = normalizeResult(Object.assign({ media_type: type }, data || {}));
    if (!out) return cb(new Error("TMDB no devolvió datos"));
    out.tmdbId = Number(data.id) || out.tmdbId;
    out.runtime = Number(data.runtime || (data.episode_run_time && data.episode_run_time[0]) || 0);
    out.tagline = String(data.tagline || "");
    out.status = String(data.status || "");
    out.seasons = Number(data.number_of_seasons) || 0;
    out.episodes = Number(data.number_of_episodes) || 0;
    out.cast = ((data.credits && data.credits.cast) || []).slice(0, 12).map(function (p) {
      return { name: String(p.name || ""), character: String(p.character || ""), photo: imageUrl(p.profile_path, "w185") };
    });
    out.imdbId = String(data.imdb_id || (data.external_ids && data.external_ids.imdb_id) || "");
    cb(null, out);
  });
}

function key(text) {
  return String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(19|20)\d{2}\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
}

/* Enriquecer una ficha del catálogo por título y año. */
function enrich(item, cb) {
  item = item || {};
  var title = String(item.title || item.name || "").trim();
  var year = Number(String(item.year || "").slice(0, 4)) || 0;
  if (!title) return cb(new Error("Título vacío"));
  search(title, year, function (err, res) {
    if (err) return cb(err);
    var wanted = key(title);
    var list = (res && res.results) || [];
    var best = list.filter(function (x) { return key(x.title) === wanted && (!year || !x.year || Math.abs(x.year - year) <= 1); })[0] ||
      list.filter(function (x) { return key(x.title) === wanted; })[0] || list[0];
    if (!best) return cb(new Error("TMDB no encontró \"" + title + "\""));
    details(best.mediaType, best.tmdbId, function (derr, full) {
      if (derr) return cb(derr);
      cb(null, {
        tmdbId: full.tmdbId,
        mediaType: full.mediaType,
        title: full.title,
        year: full.year,
        poster: full.poster,
        backdrop: full.backdrop,
        synopsis: full.synopsis,
        rating: full.rating,
        runtime: full.runtime,
        cast: full.cast,
        imdbId: full.imdbId
      });
    });
  });
}

module.exports = {
  status: status,
  search: search,
  details: details,
  enrich: enrich,
  keyFile: KEY_FILE
};
