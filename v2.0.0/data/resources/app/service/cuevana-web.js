"use strict";

/*
 * Scraping dedicado de dominios de Cuevana sin API pública.
 * - cuevanafone.lat: /nuevas/, /ultimas-series/ y /peliculas-anime/.
 * - cuevana3x.art: /nuevas-peliculas, /ultimas-series-h4n1 y /anime-movies.
 * - Se combinan ambos sitios, se deduplica por título y se cachea 10 minutos.
 * - Las fichas abren en el navegador: el reproductor ofusca los enlaces de vídeo.
 */

var https = require("https");
var http = require("http");
var urlmod = require("url");
var zlib = require("zlib");

var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
var CACHE_TTL = 10 * 60 * 1000;
var cache = {};

var SITES = [
  {
    base: "https://cuevanafone.lat",
    source: "Cuevana",
    sections: { movies: "/nuevas/", tvshows: "/ultimas-series/", animes: "/peliculas-anime/" },
    search: "/?s=",
    parse: parseFone
  },
  {
    base: "https://cuevana3x.art",
    source: "Cuevana",
    sections: { movies: "/nuevas-peliculas", tvshows: "/ultimas-series-h4n1", animes: "/anime-movies" },
    search: "/?s=",
    parse: parse3x
  },
  {
    base: "https://pelisplusapp.com",
    source: "PelisPlus",
    sections: { movies: "/ultimas-peliculas/", tvshows: "/series/", animes: "/genero/animacion/" },
    parse: parsePpa
  },
  {
    base: "https://streamimdb.ru",
    source: "StreamIMDB",
    sections: { movies: "/movies", tvshows: "/tv-shows", animes: "/movies" },
    search: "/search?q=",
    pageQuery: "?page=",
    parse: parseStreamImdb
  },
  {
    base: "https://pelisgratishd.zip",
    source: "PelisGratisHD",
    sections: { movies: "/peliculas/", tvshows: "/series/", animes: "/animes/" },
    parse: parsePghd
  },
  {
    base: "https://pelispedia.mov",
    source: "Pelispedia",
    sections: { movies: "/peliculas/", tvshows: "/series/", animes: "/animes/" },
    pageQuery: "?page=",
    parse: parsePelisPedia
  }
];

function requestText(target, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("Demasiadas redirecciones"));
  var parsed = urlmod.parse(target);
  var mod = parsed.protocol === "https:" ? https : http;
  var done = false;
  function finish(err, text) { if (done) return; done = true; cb(err, text); }
  var req = mod.get(target, {
    headers: { "User-Agent": UA, Accept: "text/html,*/*", "Accept-Language": "es-ES,es;q=0.9", "Accept-Encoding": "gzip" },
    timeout: 25000
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return requestText(urlmod.resolve(target, res.headers.location), function (err, text) { finish(err, text); }, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return finish(new Error("HTTP " + res.statusCode + " de Cuevana"));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      var enc = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (enc === "gzip") buf = zlib.gunzipSync(buf);
        else if (enc === "deflate") buf = zlib.inflateSync(buf);
      } catch (_) {}
      finish(null, buf.toString("utf8"));
    });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("Cuevana no respondió a tiempo")); });
}

var ENTITIES = { aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", iexcl: "¡", iquest: "¿", laquo: "«", raquo: "»", middot: "·", hellip: "…", mdash: "—", ndash: "–", apos: "'", quot: '"', amp: "&", lt: "<", gt: ">", deg: "°", ordf: "ª", ordm: "º" };

function decodeEntities(text) {
  return String(text || "")
    .replace(/&#x([0-9a-f]+);/gi, function (_, hex) { return String.fromCharCode(parseInt(hex, 16)); })
    .replace(/&#(\d+);/g, function (_, dec) { return String.fromCharCode(Number(dec)); })
    .replace(/&([a-z]+);/gi, function (match, name) { return ENTITIES[name] !== undefined ? ENTITIES[name] : match; })
    .replace(/<[^>]+>/g, "").trim();
}

function makeItem(href, poster, title, year, kind, base) {
  var slug = String(href || "").replace(/\/+$/, "").split("/").pop();
  if (!slug || !title) return null;
  return {
    id: "cwx_" + slug,
    title: title,
    poster: poster || "",
    landscape: "",
    year: year || "-",
    score: "-",
    synopsis: "",
    kind: kind,
    type: kind === "serie" ? "teleplay" : "movie",
    source: "cuevanaweb",
    externalUrl: /^https?:/i.test(String(href || "")) ? href : base + href
  };
}

function parseFone(html, base) {
  var items = [];
  var parts = String(html || "").split(/<article class="TPost/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="([^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/data-src="([^"]+)"/.exec(img) || /src="([^"]+)"/.exec(img) || [])[1] || "";
    var title = decodeEntities((/<h2 class="Title">([\s\S]*?)<\/h2>/.exec(chunk) || [])[1] || (/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var year = (((/<span class="Qlty Yr">([^<]*)<\/span>/.exec(chunk) || [])[1] || "").match(/\d{4}/) || [])[0] || "-";
    var item = makeItem(href, poster, title, year, /\/serie/i.test(href) ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function parse3x(html, base) {
  var items = [];
  var parts = String(html || "").split(/<li[^>]*TPostMv/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="([^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/data-src="([^"]+)"/.exec(img) || [])[1] || "";
    var title = decodeEntities((/<h2 class="Title">([\s\S]*?)<\/h2>/.exec(chunk) || [])[1] || (/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var year = (/<span class=Year>(\d{4})<\/span>/.exec(chunk) || [])[1] || "-";
    var item = makeItem(href, poster, title, year, /\/serie/i.test(href) ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function parsePpa(html, base) {
  var items = [];
  var chunks = String(html || "").split(/(?=<a href=\/(?:pelicula|serie)\/)/);
  for (var i = 0; i < chunks.length; i++) {
    var chunk = chunks[i];
    var head = /^<a href=\/(pelicula|serie)\/([^\s>]+)/.exec(chunk);
    if (!head) continue;
    var href = "/" + head[1] + "/" + head[2];
    var imgTag = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/data-src=([^\s>]+)/.exec(imgTag) || [])[1] || (/data-srcset="([^" ]+)/.exec(chunk) || [])[1] || "";
    var title = decodeEntities((/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(chunk) || [])[1] || "");
    var item = makeItem(href, poster, title, "-", head[1] === "serie" ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function parseStreamImdb(html, base) {
  var items = [];
  var parts = String(html || "").split(/<div class="cb-card">/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="([^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/src="([^"]+)"/.exec(img) || [])[1] || "";
    var title = decodeEntities((/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var item = makeItem(href, poster, title, "-", /\/tv\//i.test(href) ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function parsePghd(html, base) {
  var items = [];
  var parts = String(html || "").split(/<li class="item">/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="(\/(?:pelicula|serie|anime)\/[^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/src="([^"]+)"/.exec(img) || [])[1] || "";
    var alt = decodeEntities((/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var title = decodeEntities((/title="([^"]*)"/.exec(img) || [])[1] || "").replace(/\s*-\s*Ver online.*$/i, "").trim() || alt;
    var year = (/\b(?:19|20)\d{2}\b/.exec(alt) || [])[0] || "-";
    var item = makeItem(href, poster, title, year, /\/serie/i.test(href) ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function parsePelisPedia(html, base) {
  var items = [];
  var parts = String(html || "").split(/<div class="movie-card/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="([^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/src="([^"]+)"/.exec(img) || [])[1] || "";
    var alt = decodeEntities((/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var title = decodeEntities((/title="([^"]*)"/.exec(img) || [])[1] || "").replace(/\s*-\s*Ver online.*$/i, "").trim() || alt;
    var year = (/\b(?:19|20)\d{2}\b/.exec(alt) || [])[0] || "-";
    var item = makeItem(href, poster, title, year, /\/serie/i.test(href) ? "serie" : "movie", base);
    if (item) items.push(item);
  }
  return items;
}

function browse(postType, page, query, cb) {
  if (typeof query === "function") { cb = query; query = ""; }
  page = Math.max(1, Number(page) || 1);
  var q = String(query || "").trim();
  var collected = [], pending = SITES.length, firstErr = null;
  function done() {
    if (--pending > 0) return;
    var seen = {}, items = [];
    collected.forEach(function (item) {
      var key = String(item.title || "").trim().toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = true;
      items.push(item);
    });
    if (!items.length && firstErr) return cb(firstErr);
    cb(null, { page: page, items: items, hasMore: items.length > 0 });
  }
  SITES.forEach(function (site) {
    var settled = false;
    function siteDone(items) {
      if (settled) return;
      settled = true;
      if (clear) clearTimeout(clear);
      if (items && items.length) collected = collected.concat(items);
      done();
    }
    var clear = setTimeout(function () { siteDone(null); }, 12000);
    if (clear && clear.unref) clear.unref();
    var target;
    if (q) {
      if (!site.search) return siteDone(null);
      target = site.base + site.search + encodeURIComponent(q);
    } else {
      var section = String(site.sections[postType] || site.sections.movies);
      var clean = section.replace(/\/$/, "");
      target = page > 1
        ? site.base + clean + (site.pageQuery ? site.pageQuery + page : "/page/" + page + "/")
        : site.base + section;
    }
    var hit = cache[target];
    if (hit && Date.now() - hit.at < CACHE_TTL) {
      return siteDone(hit.val);
    }
    requestText(target, function (err, html) {
      if (err) { firstErr = firstErr || err; return siteDone(null); }
      var items = site.parse(html, site.base);
      if (site.source) items.forEach(function (x) { x.source = site.source; });
      if (postType === "tvshows") {
        items.forEach(function (x) { if (x.kind !== "serie") { x.kind = "serie"; x.type = "teleplay"; } });
      }
      cache[target] = { at: Date.now(), val: items };
      siteDone(items);
    });
  });
}

module.exports = { browse: browse, parseFone: parseFone, parse3x: parse3x, sites: SITES.map(function (s) { return s.base; }) };
