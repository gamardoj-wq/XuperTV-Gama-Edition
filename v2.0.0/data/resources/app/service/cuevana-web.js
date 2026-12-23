"use strict";

/*
 * Scraping dedicado de dominios de Cuevana sin API pública (cuevanafone.lat).
 * - Lista películas, series y anime desde sus secciones paginadas.
 * - Cada ficha abre en el navegador: el reproductor del sitio ofusca los
 *   enlaces de vídeo, así que no se inventan fuentes.
 */

var https = require("https");
var http = require("http");
var urlmod = require("url");
var zlib = require("zlib");

var BASE = "https://cuevanafone.lat";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
var CACHE_TTL = 10 * 60 * 1000;
var cache = {};

var SECTIONS = { movies: "/nuevas/", tvshows: "/ultimas-series/", animes: "/peliculas-anime/" };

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

function decodeEntities(text) {
  return String(text || "")
    .replace(/&#x([0-9a-f]+);/gi, function (_, hex) { return String.fromCharCode(parseInt(hex, 16)); })
    .replace(/&#(\d+);/g, function (_, dec) { return String.fromCharCode(Number(dec)); })
    .replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, "").trim();
}

function parseCards(html) {
  var items = [];
  var parts = String(html || "").split(/<article class="TPost/);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i];
    var href = (/<a href="([^"]+)"/.exec(chunk) || [])[1] || "";
    var img = (/<img[^>]+>/.exec(chunk) || [])[0] || "";
    var poster = (/data-src="([^"]+)"/.exec(img) || /src="([^"]+)"/.exec(img) || [])[1] || "";
    var title = decodeEntities((/<h2 class="Title">([\s\S]*?)<\/h2>/.exec(chunk) || [])[1] || (/alt="([^"]*)"/.exec(img) || [])[1] || "");
    var year = (((/<span class="Qlty Yr">([^<]*)<\/span>/.exec(chunk) || [])[1] || "").match(/\d{4}/) || [])[0] || "-";
    if (!href || !title) continue;
    var kind = /\/serie/i.test(href) ? "serie" : "movie";
    var slug = href.replace(/\/+$/, "").split("/").pop();
    if (!slug) continue;
    items.push({
      id: "cwx_" + slug,
      title: title,
      poster: poster,
      landscape: "",
      year: year,
      score: "-",
      synopsis: "",
      kind: kind,
      type: kind === "serie" ? "teleplay" : "movie",
      source: "cuevanaweb",
      externalUrl: BASE + href
    });
  }
  return items;
}

function browse(postType, page, query, cb) {
  if (typeof query === "function") { cb = query; query = ""; }
  page = Math.max(1, Number(page) || 1);
  var q = String(query || "").trim();
  var key, target;
  if (q) {
    key = "q:" + q;
    target = BASE + "/?s=" + encodeURIComponent(q);
  } else {
    var section = SECTIONS[postType] || SECTIONS.movies;
    key = section + page;
    target = BASE + section + (page > 1 ? "page/" + page + "/" : "");
  }
  var hit = cache[key];
  if (hit && Date.now() - hit.at < CACHE_TTL) return cb(null, hit.val);
  requestText(target, function (err, html) {
    if (err) return cb(err);
    var items = parseCards(html);
    var val = { page: page, items: items, hasMore: /page\/\d+\//.test(html) };
    cache[key] = { at: Date.now(), val: val };
    cb(null, val);
  });
}

module.exports = { browse: browse, parseCards: parseCards, base: BASE };
