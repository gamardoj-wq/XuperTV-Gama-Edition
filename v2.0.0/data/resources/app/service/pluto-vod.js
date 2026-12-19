"use strict";
/*
 * Pluto TV Latinoamérica · catálogo VOD (películas y series) para Xuper TV.
 *
 * - Lee las páginas públicas /latam/movies/ y /latam/shows/; los carruseles
 *   vienen incrustados en __NEXT_DATA__ con id, título, póster, sinopsis,
 *   género y duración.
 * - La ficha de una serie (/latam/shows/<slug>/) trae la lista de temporadas y
 *   los episodios de la temporada incrustada (la más reciente).
 * - La reproducción usa el playout oficial:
 *   https://ipv4.pluto.tv/api/tn/video/playout/v2/stitch/hls/episode/<id>/master.m3u8
 *   con `Authorization: Bearer <sessionJwt>` (el mismo JWT que usa Pluto en
 *   vivo, cacheado por pluto.js). Los segmentos y claves AES-128 los reescribe
 *   el proxy HLS de la app.
 * - El catálogo se cachea 6 horas.
 */
var https = require("https");
var http = require("http");
var urlmod = require("url");
var pluto = require("./pluto");

var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
var HEADERS = {
  "User-Agent": UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-LA,es;q=0.9,es;q=0.8,en;q=0.7",
};
var PLAYOUT_BASE = "https://ipv4.pluto.tv/api/tn/video/playout/v2/stitch/hls/episode/";
var CACHE_MS = 6 * 3600 * 1000;
var catalogCache = {};

function fetchText(target, headers, redirects, cb) {
  if (typeof redirects === "function") {
    cb = redirects;
    redirects = 0;
  }
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var mod = /^https:/i.test(target) ? https : http;
  var req = mod.get(target, { headers: headers || HEADERS }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchText(urlmod.resolve(target, res.headers.location), headers, redirects + 1, cb);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " en Pluto TV"));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () { cb(null, Buffer.concat(chunks).toString("utf8")); });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try { req.destroy(); } catch (_) {}
    cb(new Error("tiempo agotado descargando Pluto TV"));
  });
}

function nextData(html) {
  var m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(String(html || ""));
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch (_) { return null; }
}
function queriesOf(nd) {
  return (nd && nd.props && nd.props.pageProps && nd.props.pageProps.dehydratedState && nd.props.pageProps.dehydratedState.queries) || [];
}
function carouselItems(nd) {
  var items = [];
  var seen = {};
  queriesOf(nd).forEach(function (q) {
    var key = JSON.stringify(q.queryKey || []);
    if (key.indexOf('["carousel-data') !== 0) return;
    var res = q.state && q.state.data && q.state.data.carouselData && q.state.data.carouselData.result;
    var list = res && (res.items || res.entries || res.data);
    if (!Array.isArray(list)) return;
    list.forEach(function (it) {
      if (!it || !it.id || seen[String(it.id)]) return;
      seen[String(it.id)] = true;
      items.push(it);
    });
  });
  return items;
}

function movieItem(it) {
  return {
    id: "pluto_movie_" + String(it.id),
    sourceId: String(it.id),
    title: String(it.title || "Película"),
    poster: String(it.thumb || it.thumbLandscape || ""),
    landscape: String(it.thumbLandscape || ""),
    description: String(it.description || ""),
    genre: String(it.genre || ""),
    year: String(it.airDate || it.premiereDate || "").slice(0, 4),
    rating: String(it.regionalRating || it.rating || ""),
    duration: Number(it.movieDuration) || 0,
    kind: "película",
    type: "movie",
    source: "pluto"
  };
}
function fold(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
/* Etiqueta de la serie para la pestaña Novelas (dramas, realities, cocina). */
function showTag(it) {
  var g = fold(it.genre);
  var s = fold((it.title || "") + " " + (it.description || ""));
  if (/familia|animacion|infantil|kids|deportes/.test(g)) return "";
  if (/corea|k-drama|korean|seul|seoul/.test(s)) return "Corea";
  if (/turc|turqu|estambul|istanbul/.test(s)) return "Turca";
  if (/china|japon|japones|asia|tailand|india|filipin|taiwan|hong kong/.test(s)) return "Asiática";
  if (/cocina|chef|comida|gastronom|receta|hornear|reposter/.test(g)) return "Cocina";
  if (/reality|concurso|competencia/.test(g)) return "Reality";
  if (/telenovela/.test(g)) return "Telenovela";
  if (/hogar|estilo de vida/.test(g)) return "Estilo";
  if (/drama|crimen|thriller|paranormal|misterio/.test(g)) return "Drama";
  return "";
}
function showItem(it) {
  var slug = String(it.href || it.showPath || "").replace(/^\/shows\//, "").replace(/\/.*$/, "");
  if (!slug) slug = String(it.showPageUrl || "").replace(/^.*\/shows\//, "").replace(/\/.*$/, "");
  return {
    id: "pluto_show_" + slug,
    slug: slug,
    sourceId: String(it.id || ""),
    title: String(it.title || it.showTitle || "Serie"),
    poster: String(it.thumb || it.poster || ""),
    landscape: String(it.thumbLandscape || ""),
    description: String(it.description || ""),
    genre: String(it.genre || ""),
    tag: showTag(it),
    rating: String(it.rating || it.regionalRating || ""),
    seasons: Number(it.numSeasons) || 0,
    kind: "serie",
    type: "teleplay",
    source: "pluto"
  };
}

function getCatalog(kind, cb) {
  var type = kind === "shows" ? "shows" : "movies";
  var hit = catalogCache[type];
  if (hit && Date.now() - hit.at < CACHE_MS) return setTimeout(function () { cb(null, hit.items); }, 0);
  fetchText("https://pluto.tv/latam/" + type + "/", HEADERS, function (err, html) {
    if (err) return cb(err);
    var nd = nextData(html);
    if (!nd) return cb(new Error("Pluto TV no devolvió el catálogo"));
    var raw = carouselItems(nd);
    var items = raw.map(type === "shows" ? showItem : movieItem).filter(function (it) {
      return it && it.title && it.id;
    });
    items.sort(function (a, b) { return a.title.localeCompare(b.title, "es"); });
    if (!items.length) return cb(new Error("Pluto TV no devolvió títulos"));
    catalogCache[type] = { at: Date.now(), items: items };
    cb(null, items);
  });
}

function getEpisodes(slug, season, cb) {
  if (!slug) return cb(new Error("serie Pluto TV no indicada"));
  fetchText("https://pluto.tv/latam/shows/" + encodeURIComponent(slug) + "/", HEADERS, function (err, html) {
    if (err) return cb(err);
    var nd = nextData(html);
    if (!nd) return cb(new Error("Pluto TV no devolvió la serie"));
    var seasons = [];
    var episodes = [];
    var parsedSeason = 0;
    queriesOf(nd).forEach(function (q) {
      var key = JSON.stringify(q.queryKey || []);
      var data = q.state && q.state.data;
      if (key.indexOf('["show-home"') === 0) {
        var sh = data && data.showHome && data.showHome.show;
        if (sh && Array.isArray(sh.seasons)) {
          seasons = sh.seasons.map(function (s) { return Number(s.seasonNum) || 1; }).sort(function (a, b) { return a - b; });
        }
      }
      if (key.indexOf('["full-episodes-pagination"') === 0) {
        var pages = data && data.pages;
        var page0 = Array.isArray(pages) ? pages[0] : pages;
        var eps = page0 && page0.fullEpisodes && page0.fullEpisodes.episodes;
        if (Array.isArray(eps)) {
          eps.forEach(function (ep) {
            var id = String(ep.href || "").split("/episode/")[1] || "";
            id = id.replace(/\/.*$/, "");
            if (!id) return;
            parsedSeason = Math.max(parsedSeason, Number(ep.seasonNum) || 0);
            episodes.push({
              id: "pluto_episode_" + id,
              number: String(ep.episodeNum || episodes.length + 1),
              title: String(ep.title || ep.label || ""),
              duration: String(ep.duration || ""),
              poster: String(ep.thumb || ""),
              description: String(ep.description || ep.shortDescription || "")
            });
          });
        }
      }
    });
    if (!episodes.length) return cb(new Error("La serie no tiene episodios disponibles"));
    if (parsedSeason) seasons = [parsedSeason];
    cb(null, { seasons: seasons, episodes: episodes, season: parsedSeason || Number(season) || 1 });
  });
}

function resolve(contentId, cb) {
  var id = String(contentId || "");
  var m = /^pluto_(?:movie|episode)_(.+)$/.exec(id);
  if (!m || !m[1]) return cb(new Error("Contenido Pluto TV no reconocido"));
  pluto.getToken(function (err, jwt) {
    if (err) return cb(err);
    cb(null, {
      url: PLAYOUT_BASE + encodeURIComponent(m[1]) + "/master.m3u8",
      headers: {
        Authorization: "Bearer " + jwt,
        "User-Agent": UA,
        Origin: "https://pluto.tv",
        Referer: "https://pluto.tv/latam/"
      }
    });
  });
}

module.exports = {
  getCatalog: getCatalog,
  getEpisodes: getEpisodes,
  resolve: resolve
};
