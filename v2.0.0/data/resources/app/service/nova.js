"use strict";

/*
 * Catálogo y fuentes de NovaHD (novahd.cc).
 * - Catálogo TMDB paginado: películas, series y búsqueda.
 * - Ficha de serie con temporadas y episodios.
 * - Resolución de fuentes HLS por título o por episodio.
 * Solo lectura; no se guarda nada en el paquete de la app.
 */

var https = require("https");
var zlib = require("zlib");

var BASE = "https://novahd.cc";
var IMG = "https://image.tmdb.org/t/p";
var CACHE_TTL = 10 * 60 * 1000;
var cache = {};

function fetchJson(pathname, cb) {
  var hit = cache[pathname];
  if (hit && Date.now() - hit.at < CACHE_TTL) return cb(null, hit.data);
  var target = /^https?:/i.test(pathname) ? pathname : BASE + pathname;
  var done = false;
  function finish(err, data) { if (done) return; done = true; cb(err, data); }
  var req = https.get(target, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "es-ES,es;q=0.9",
      Referer: BASE + "/",
      Origin: BASE,
      "Accept-Encoding": "gzip"
    },
    timeout: 25000
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchJson(new URL(res.headers.location, target).href, function (err, data) { finish(err, data); });
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      try { if (String(res.headers["content-encoding"] || "") === "gzip") buf = zlib.gunzipSync(buf); } catch (_) {}
      var data = null;
      try { data = JSON.parse(buf.toString("utf8")); } catch (_) {}
      if (res.statusCode < 200 || res.statusCode >= 300) {
        var err = new Error((data && (data.error || data.message)) || ("HTTP " + res.statusCode + " de NovaHD"));
        err.statusCode = res.statusCode;
        return finish(err);
      }
      cache[pathname] = { at: Date.now(), data: data };
      finish(null, data);
    });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("NovaHD no respondió a tiempo")); });
}

function posterUrl(file) { return file ? IMG + "/w500" + String(file) : ""; }
function backdropUrl(file) { return file ? IMG + "/w780" + String(file) : ""; }
function yearOf(date) { var m = /^(\d{4})/.exec(String(date || "")); return m ? Number(m[1]) : null; }
function genreList(value) {
  return String(value || "").split(",").map(function (g) { return g.trim(); }).filter(Boolean);
}

function normalize(entry, type) {
  if (!entry || !entry.tmdbId) return null;
  var isShow = type === "show" || entry.type === "tv" || entry.type === "show";
  var title = String(entry.title || entry.name || "").trim();
  if (!title) return null;
  return {
    id: (isShow ? "nv_show_" : "nv_movie_") + entry.tmdbId,
    tmdbId: Number(entry.tmdbId) || 0,
    title: title,
    poster: posterUrl(entry.posterPath),
    landscape: backdropUrl(entry.backdropPath),
    backdrop: backdropUrl(entry.backdropPath),
    year: yearOf(entry.releaseDate || entry.firstAirDate) || "-",
    score: entry.voteAverage ? String(Number(entry.voteAverage).toFixed(1)) : "-",
    synopsis: String(entry.overview || "").trim(),
    genres: genreList(entry.genres),
    cast: entry.cast || "",
    director: entry.director || "",
    kind: isShow ? "serie" : "movie",
    type: isShow ? "teleplay" : "movie",
    source: "nova",
    tmdbType: isShow ? "show" : "movie",
    externalUrl: BASE + "/"
  };
}

function listing(type, page, cb) {
  page = Math.max(1, Number(page) || 1);
  var endpoint = type === "shows" ? "/api/shows" : "/api/movies";
  fetchJson(endpoint + "?page=" + page + "&sort=" + (type === "shows" ? "voteAverage" : "popularity") + "&limit=30&count=0", function (err, data) {
    if (err) return cb(err);
    var items = ((data && data.results) || []).map(function (x) { return normalize(x, type === "shows" ? "show" : "movie"); }).filter(Boolean);
    cb(null, { page: page, items: items });
  });
}
function movies(page, cb) { listing("movies", page, cb); }
function shows(page, cb) { listing("shows", page, cb); }

function search(query, page, cb) {
  var q = String(query || "").trim();
  if (!q) return cb(null, { page: 1, items: [] });
  fetchJson("/api/search?search=" + encodeURIComponent(q) + "&page=" + (Math.max(1, Number(page) || 1)), function (err, data) {
    if (err) return cb(err);
    var items = ((data && data.results) || []).map(function (x) { return normalize(x, x.type === "tv" ? "show" : "movie"); }).filter(Boolean);
    cb(null, { page: Number(page) || 1, items: items });
  });
}

function showDetail(tmdbId, cb) {
  var id = Number(tmdbId) || 0;
  if (!id) return cb(new Error("Serie de Nova no válida"));
  fetchJson("/api/shows/" + id, function (err, data) {
    if (err) return cb(err);
    var seasons = Array.isArray(data && data.seasons) ? data.seasons : [];
    var normalized = seasons.map(function (season) {
      return {
        season: Number(season.seasonNumber) || 0,
        episodes: (Array.isArray(season.episodes) ? season.episodes : []).map(function (ep) {
          return {
            number: Number(ep.episodeNumber) || 0,
            title: String(ep.title || ("Episodio " + ep.episodeNumber)),
            overview: String(ep.overview || ""),
            tmdbId: Number(ep.tmdbId) || 0,
            id: "nv_ep_" + id + "_" + (Number(season.seasonNumber) || 0) + "_" + (Number(ep.episodeNumber) || 0)
          };
        }).filter(function (ep) { return ep.number > 0; })
      };
    }).filter(function (s) { return s.episodes.length; });
    cb(null, {
      tmdbId: id,
      title: String(data.title || ""),
      seasons: normalized.map(function (s) { return s.season; }),
      episodesBySeason: normalized
    });
  });
}

function sources(type, tmdbId, opts, cb) {
  if (typeof opts === "function") { cb = opts; opts = {}; }
  opts = opts || {};
  var id = Number(tmdbId) || 0;
  if (!id) return cb(new Error("Id de Nova no válido"));
  var qs = "type=" + (type === "show" ? "show" : "movie") + "&tmdbId=" + id;
  if (type === "show") {
    if (opts.season) qs += "&season=" + encodeURIComponent(opts.season);
    if (opts.episode) qs += "&episode=" + encodeURIComponent(opts.episode);
  }
  fetchJson("/api/sources?" + qs, function (err, data) {
    if (err) return cb(err);
    var list = ((data && data.sources) || []).filter(function (s) { return s && /^https?:\/\//i.test(String(s.url || "")); }).map(function (s) {
      return {
        url: String(s.url),
        quality: String(s.quality || ""),
        type: String(s.type || ""),
        provider: String(s.provider || ""),
        language: String(s.language || ""),
        name: String(s.name || s.provider || "Nova"),
        headers: s.headers && typeof s.headers === "object" ? s.headers : {}
      };
    });
    cb(null, { sources: list, subtitles: (data && data.subtitles) || [] });
  });
}

function probeSource(source, cb) {
  var headers = Object.assign({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    Referer: BASE + "/",
    Origin: BASE,
    "Accept-Encoding": "gzip"
  }, source.headers || {});
  var done = false;
  function finish(err, text) { if (done) return; done = true; cb(err, text); }
  var req = https.get(source.url, { headers: headers, timeout: 12000 }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return probeSource(Object.assign({}, source, { url: new URL(res.headers.location, source.url).href }), function (err, text) { finish(err, text); });
    }
    if (res.statusCode < 200 || res.statusCode >= 300) { res.resume(); return finish(new Error("HTTP " + res.statusCode)); }
    var chunks = [], size = 0;
    res.on("data", function (d) {
      size += d.length;
      if (size <= 300000) chunks.push(d);
      if (size > 300000) res.destroy();
    });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      try { if (String(res.headers["content-encoding"] || "") === "gzip") buf = zlib.gunzipSync(buf); } catch (_) {}
      finish(null, buf.toString("utf8"));
    });
    res.on("error", function () { finish(null, Buffer.concat(chunks).toString("utf8")); });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("tiempo agotado")); });
}

/* Elige la primera fuente cuyo manifiesto tenga contenido real: Nova a veces
   devuelve listas vacías (ENDLIST sin segmentos) que hls.js no puede abrir. */
function bestSource(type, tmdbId, opts, cb) {
  if (typeof opts === "function") { cb = opts; opts = {}; }
  sources(type, tmdbId, opts, function (err, data) {
    if (err) return cb(err);
    var list = (data && data.sources) || [];
    var order = list.filter(function (x) { return /hls/i.test(x.type) || /\.m3u8($|[?#])/i.test(x.url); })
      .concat(list.filter(function (x) { return !(/hls/i.test(x.type) || /\.m3u8($|[?#])/i.test(x.url)); }));
    var seen = {}, unique = order.filter(function (x) { if (seen[x.url]) return false; seen[x.url] = true; return true; });
    var i = 0;
    (function next(lastErr) {
      if (i >= unique.length) return cb(lastErr || new Error("Nova no tiene fuente reproducible"));
      var candidate = unique[i++];
      probeSource(candidate, function (perr, text) {
        if (perr) return next(perr);
        var lines = String(text || "").split(/\r?\n/);
        var segs = lines.filter(function (l) { return l && l[0] !== "#"; });
        var hasContent = lines.some(function (l) { return /#EXT-X-STREAM-INF/.test(l); }) || segs.length > 0;
        if (!hasContent) return next(new Error("Fuente vacía"));
        /* Nova sirve un vídeo-aviso ("Video unavailable here") con el mismo
           segmento repetido cuando se reproduce fuera de su reproductor. */
        if (segs.length >= 5 && new Set(segs).size <= 1) return next(new Error("Nova solo reproduce dentro de su reproductor (novahd.cc)"));
        cb(null, { source: candidate, sources: list, subtitles: (data && data.subtitles) || [] });
      });
    })();
  });
}

/* Colecciones curadas que pide el usuario. Se piden páginas de Nova y se
   filtran/ordenan en local porque su API no expone esos filtros combinados. */
var COLLECTIONS = {
  anime: {
    label: "Anime",
    genres: { movie: 16, show: 16 },
    filter: function (raw) { return /Animation/i.test(String(raw.genres || "")) && String(raw.originalLanguage || "") === "ja"; }
  },
  joyas: {
    label: "Joyas ocultas",
    sort: "voteAverage",
    filter: function (raw) {
      var votes = Number(raw.voteCount) || 0, rating = Number(raw.voteAverage) || 0, pop = Number(raw.popularity) || 0;
      return votes >= 100 && votes <= 1500 && rating >= 7 && pop < 80;
    },
    order: function (a, b) { return (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0); }
  },
  hechos: {
    label: "Basadas en hechos reales",
    filter: function (raw) {
      return /History|Documentary|Biography/i.test(String(raw.genres || "")) ||
        /true story|real events|biograph|based on a true/i.test(String(raw.keywords || ""));
    }
  },
  scifi: {
    label: "Ciencia ficción",
    genres: { movie: 878, show: 10765 },
    filter: function (raw) { return /Science Fiction|Sci-Fi/i.test(String(raw.genres || "")); }
  },
  docs: {
    label: "Documentales",
    genres: { movie: 99, show: 99 },
    filter: function (raw) { return /Documentary/i.test(String(raw.genres || "")); }
  },
  clasicos: {
    label: "Clásicos",
    sort: "voteAverage",
    filter: function (raw) {
      var m = /^(19|20)\d{2}/.exec(String(raw.releaseDate || raw.firstAirDate || ""));
      return !!m && Number(m[0]) <= 1985;
    },
    order: function (a, b) { return (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0); }
  }
};
function collectionKeys() {
  return Object.keys(COLLECTIONS).map(function (key) { return { key: key, label: COLLECTIONS[key].label }; });
}
function collection(key, page, cb) {
  var spec = COLLECTIONS[key];
  if (!spec) return cb(new Error("Colección de Nova desconocida: " + key));
  page = Math.max(1, Number(page) || 1);
  var pending = 2, raws = [], firstErr = null;
  function done() {
    if (--pending > 0) return;
    if (firstErr) return cb(firstErr);
    var seen = {}, items = raws.map(function (pair) { return normalize(pair.raw, pair.type); }).filter(Boolean).filter(function (item) {
      if (seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
    if (spec.order) items.sort(spec.order);
    cb(null, { key: key, label: spec.label, page: page, items: items.slice(0, 60) });
  }
  ["movie", "show"].forEach(function (type) {
    var endpoint = type === "show" ? "/api/shows" : "/api/movies";
    var qs = "?page=" + page + "&sort=" + (spec.sort || (type === "show" ? "voteAverage" : "popularity")) + "&limit=50&count=0";
    if (spec.genres && spec.genres[type]) qs += "&withGenres=" + spec.genres[type];
    fetchJson(endpoint + qs, function (err, data) {
      if (err) firstErr = firstErr || err;
      else {
        var list = (data && data.results) || [];
        list.forEach(function (raw) {
          try { if (spec.filter && !spec.filter(raw)) return; } catch (_) { return; }
          raws.push({ raw: raw, type: type });
        });
      }
      done();
    });
  });
}

module.exports = {
  movies: movies,
  shows: shows,
  search: search,
  showDetail: showDetail,
  sources: sources,
  bestSource: bestSource,
  collection: collection,
  collectionKeys: collectionKeys
};
