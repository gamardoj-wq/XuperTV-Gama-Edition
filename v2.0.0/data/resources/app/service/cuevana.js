"use strict";
/*
 * Cuevana 3 (cuevanas3.pro) como segunda fuente del catálogo.
 *
 * Usa la API pública de su tema WordPress (`/wp-api/v1`), del mismo tipo que
 * LaMovie: listados de películas, series y anime, ficha de serie con
 * temporadas/episodios y `/player` para obtener los servidores de vídeo.
 *
 * La reproducción reutiliza el resolvedor de embeds de `moviezone.js`
 * (vimeos.net, videoapp.zip, voe…): Cuevana entrega un `player.php` que
 * envuelve el embed real en un iframe, así que primero se extrae esa URL.
 */
var https = require("https");
var http = require("http");
var urlmod = require("url");
var moviezone = null;
try { moviezone = require("./moviezone"); } catch (e) {}

var BASE_API = "https://cuevana.gs/wp-api/v1";
var UPLOADS_BASE = "https://cuevana.gs/wp-content/uploads";
var FALLBACK_HOST = "cuevanas3.pro";
var USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
var cache = {};
var CACHE_TTL = 600000;

function getCache(key) {
  var c = cache[key];
  return c && Date.now() - c.at < CACHE_TTL ? c.val : null;
}
function setCache(key, val) {
  cache[key] = { at: Date.now(), val: val };
}
function requestTextOnce(target, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var parsed = urlmod.parse(target);
  var mod = /^https:/i.test(target) ? https : http;
  var origin = parsed.protocol + "//" + parsed.host;
  var req = mod.get(target, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json,text/html,*/*",
      "Accept-Language": "es-ES,es;q=0.9",
      Origin: origin,
      Referer: origin + "/"
    }
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return requestTextOnce(urlmod.resolve(target, res.headers.location), cb, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " en Cuevana 3"));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () { cb(null, Buffer.concat(chunks).toString("utf8")); });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try { req.destroy(); } catch (_) {}
    cb(new Error("tiempo agotado en Cuevana 3"));
  });
}
/* Si el dominio principal falla (caído o bloqueado), se intenta el otro. */
function requestText(target, cb, redirects) {
  requestTextOnce(target, function (err, text) {
    if (!err) return cb(null, text);
    var host = (/^https?:\/\/([^\/]+)/.exec(target) || [])[1] || "";
    if (host === FALLBACK_HOST) return cb(err, text);
    var alt = target.replace("https://" + host, "https://" + FALLBACK_HOST);
    requestTextOnce(alt, cb, redirects);
  });
}
function requestJson(target, cb) {
  requestText(target, function (err, text) {
    if (err) return cb(err);
    try { cb(null, JSON.parse(text)); } catch (e) { cb(new Error("respuesta no válida de Cuevana 3")); }
  });
}
function imageUrl(value) {
  var s = String(value || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.charAt(0) === "/") return UPLOADS_BASE + s;
  return UPLOADS_BASE + "/" + s;
}
function toCatalogItem(post, pt) {
  if (!post || !post._id) return null;
  var isSeries = pt === "tvshows" || pt === "animes";
  var year = "";
  if (Array.isArray(post.years) && post.years.length) year = String(post.years[0]);
  if (!year && post.release_date) year = String(post.release_date).slice(0, 4);
  var images = post.images || {};
  return {
    id: "cv_" + pt + "_" + post._id,
    title: String(post.title || post.original_title || ""),
    name: String(post.title || post.original_title || ""),
    category: isSeries ? "serie" : "pelicula",
    kind: isSeries ? "serie" : "película",
    type: isSeries ? "teleplay" : "movie",
    score: String(post.rating || post.community_rating || ""),
    year: year,
    duration: post.runtime ? Math.round(parseFloat(post.runtime)) + " min" : "",
    genres: [],
    director: "",
    actors: "",
    synopsis: String(post.overview || ""),
    poster: imageUrl(images.poster || post.poster),
    landscape: imageUrl(images.backdrop || post.backdrop),
    backdrop: imageUrl(images.backdrop || post.backdrop),
    alias: String(post.original_title || ""),
    streamUrl: "",
    source: "cuevana",
    portal: false
  };
}
function apiPostType(postType) {
  var pt = String(postType || "").toLowerCase();
  if (pt === "movies") return "movies";
  if (pt === "tvshows" || pt === "series") return "tvshows";
  if (pt === "animes" || pt === "anime") return "animes";
  return "";
}
function browse(opts, cb) {
  opts = opts || {};
  var pt = apiPostType(opts.postType);
  if (!pt) return cb(null, { items: [], page: 1, lastPage: 1, total: 0, postType: opts.postType });
  var page = Math.max(1, parseInt(opts.page, 10) || 1);
  var perPage = Math.max(12, Math.min(30, parseInt(opts.perPage, 10) || 30));
  var key = "browse:" + pt + ":" + page + ":" + perPage;
  var cached = getCache(key);
  if (cached) return cb(null, cached);
  var endpoint = BASE_API + "/listing/" + pt + "?page=" + page + "&orderBy=ID&order=desc&postType=" + pt + "&postsPerPage=" + perPage;
  requestJson(endpoint, function (err, data) {
    if (err) return cb(err);
    var box = data && data.data || {};
    var posts = Array.isArray(box.posts) ? box.posts : [];
    var pag = box.pagination || {};
    var items = [];
    for (var i = 0; i < posts.length; i++) {
      var it = toCatalogItem(posts[i], pt);
      if (it && it.title) items.push(it);
    }
    var out = {
      items: items,
      page: Number(pag.current_page || page),
      lastPage: Number(pag.last_page || page),
      total: Number(pag.total || items.length),
      postType: opts.postType
    };
    setCache(key, out);
    cb(null, out);
  });
}
function episodes(contentId, seasonNum, cb) {
  var m = /^cv_(tvshows|animes)_(\d+)$/.exec(String(contentId || ""));
  if (!m) return cb(new Error("serie Cuevana 3 no válida"));
  var id = m[2];
  var season = Math.max(1, parseInt(seasonNum, 10) || 1);
  var key = "eps:" + id + ":s" + season;
  var cached = getCache(key);
  if (cached) return cb(null, cached);
  requestJson(BASE_API + "/single/episodes/list?_id=" + encodeURIComponent(id) + "&season=" + season + "&page=1&postsPerPage=100", function (err, data) {
    if (err) return cb(err);
    var box = data && data.data || {};
    var posts = Array.isArray(box.posts) ? box.posts : [];
    var rawSeasons = Array.isArray(box.seasons) ? box.seasons : [season];
    var seasons = [];
    rawSeasons.forEach(function (sn) {
      var n = parseInt(sn, 10);
      if (!isNaN(n) && seasons.indexOf(n) === -1) seasons.push(n);
    });
    if (!seasons.length) seasons.push(season);
    seasons.sort(function (a, b) { return a - b; });
    var eps = [];
    posts.forEach(function (ep, idx) {
      if (!ep || !ep._id) return;
      var num = ep.episode_number || (idx + 1);
      eps.push({
        id: "cv_episode_" + ep._id,
        title: ep.title || ("Episodio " + num),
        number: num,
        season: season,
        duration: ep.runtime ? String(ep.runtime) + " min" : "",
        picture: imageUrl(ep.images && ep.images.still)
      });
    });
    var out = { seasons: seasons, episodes: eps, season: season };
    setCache(key, out);
    cb(null, out);
  });
}
function resolvePlayerEmbed(playerUrl, cb) {
  requestText(playerUrl, function (err, html) {
    if (err || !html) return cb(err || new Error("Cuevana: embed vacío"));
    var m = /<iframe[^>]+src=["']([^"']+)["']/i.exec(html);
    if (!m || !m[1]) return cb(new Error("Cuevana: embed sin iframe"));
    var src = m[1].replace(/&amp;/g, "&");
    if (!moviezone || typeof moviezone.resolveEmbedUrl !== "function") return cb(new Error("Cuevana: resolvedor no disponible"));
    moviezone.resolveEmbedUrl(src, cb);
  });
}
function resolve(contentId, cb) {
  var m = /^cv_(?:movies|tvshows|animes|episode)_(\d+)$/.exec(String(contentId || ""));
  if (!m) return cb(new Error("Contenido Cuevana 3 no reconocido"));
  var postId = m[1];
  requestJson(BASE_API + "/player?postId=" + encodeURIComponent(postId) + "&demo=0", function (err, data) {
    if (err) return cb(err);
    var embeds = data && data.data && Array.isArray(data.data.embeds) ? data.data.embeds : [];
    var usable = embeds.filter(function (em) { return em && em.url; });
    if (!usable.length) return cb(new Error("Cuevana: no hay servidores de vídeo"));
    (function tryNext(idx) {
      if (idx >= usable.length) return cb(new Error("Cuevana: no se pudo extraer el vídeo"));
      resolvePlayerEmbed(usable[idx].url, function (perr, info) {
        if (perr || !info) return tryNext(idx + 1);
        cb(null, info);
      });
    })(0);
  });
}

module.exports = {
  browse: browse,
  episodes: episodes,
  resolve: resolve
};
