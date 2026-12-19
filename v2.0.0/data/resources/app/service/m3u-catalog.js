"use strict";

/*
 * Catálogo de listas M3U / M3U8 e IPTV actualizadas.
 *
 * Fuentes (GitHub, sin autenticación):
 *  - Free-TV/IPTV  → playlists/playlist_<pais>.m3u8 (HLS por país)
 *  - iptv-org/iptv → streams/<cc>.m3u (canales IPTV por país)
 *
 * Se consulta la API de contenidos de GitHub (60 peticiones/hora por IP sin
 * token) y se cachea el resultado 30 minutos. Las URLs devueltas son las raw
 * de raw.githubusercontent.com, que la app ya sabe cargar con fetchM3u.
 */

var https = require("https");
var http = require("http");
var urlmod = require("url");

var CACHE_MS = 30 * 60 * 1000;
var cache = { at: 0, list: null };
var REPOS = [
  { id: "freetv", source: "Free-TV IPTV", owner: "Free-TV", repo: "IPTV", path: "playlists", branch: "master", prefix: "playlist_", ext: ".m3u8", hls: true },
  { id: "iptvorg", source: "iptv-org", owner: "iptv-org", repo: "iptv", path: "streams", branch: "master", prefix: "", ext: ".m3u", hls: false }
];
var COUNTRY_ES = {
  spain: "España", mexico: "México", argentina: "Argentina", colombia: "Colombia", chile: "Chile",
  peru: "Perú", venezuela: "Venezuela", uruguay: "Uruguay", paraguay: "Paraguay", bolivia: "Bolivia",
  ecuador: "Ecuador", brazil: "Brasil", portugal: "Portugal", usa: "Estados Unidos",
  "united-states": "Estados Unidos", france: "Francia", germany: "Alemania", italy: "Italia",
  "united-kingdom": "Reino Unido", uk: "Reino Unido", netherlands: "Países Bajos",
  canada: "Canadá", japan: "Japón", india: "India", turkey: "Turquía", poland: "Polonia",
  romania: "Rumanía", greece: "Grecia", sweden: "Suecia", norway: "Noruega",
  denmark: "Dinamarca", finland: "Finlandia", switzerland: "Suiza", austria: "Austria",
  belgium: "Bélgica", ireland: "Irlanda", australia: "Australia", "new-zealand": "Nueva Zelanda",
  russia: "Rusia", ukraine: "Ucrania", china: "China", "south-korea": "Corea del Sur",
  hungary: "Hungría", czechia: "Chequia", "czech-republic": "Chequia", croatia: "Croacia",
  serbia: "Serbia", bulgaria: "Bulgaria", slovakia: "Eslovaquia", slovenia: "Eslovenia",
  israel: "Israel", "saudi-arabia": "Arabia Saudita", egypt: "Egipto", morocco: "Marruecos",
  "south-africa": "Sudáfrica", indonesia: "Indonesia", philippines: "Filipinas",
  thailand: "Tailandia", vietnam: "Vietnam", pakistan: "Pakistán", bangladesh: "Bangladés",
  "hong-kong": "Hong Kong", taiwan: "Taiwán", singapore: "Singapur", malaysia: "Malasia"
};

function fetchJson(targetUrl, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var u = urlmod.parse(targetUrl);
  var mod = u.protocol === "https:" ? https : http;
  var req = mod.get(targetUrl, {
    headers: {
      "User-Agent": "XuperTV/3.1.96 (+https://github.com/Jeremy200045/XuperTV-webOS-Desktop)",
      Accept: "application/vnd.github+json"
    }
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchJson(urlmod.resolve(targetUrl, res.headers.location), cb, redirects + 1);
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var body = Buffer.concat(chunks).toString("utf8");
      if (res.statusCode === 403 && /rate limit/i.test(body)) {
        return cb(new Error("GitHub limitó las consultas; espera unos minutos e inténtalo de nuevo"));
      }
      if (res.statusCode !== 200) return cb(new Error("GitHub respondió HTTP " + res.statusCode));
      var data;
      try { data = JSON.parse(body); } catch (e) { return cb(new Error("respuesta no válida de GitHub")); }
      cb(null, data);
    });
  });
  req.on("error", cb);
  req.setTimeout(20000, function () {
    try { req.destroy(); } catch (e) {}
    cb(new Error("tiempo agotado consultando GitHub"));
  });
}

function countryName(token) {
  var key = String(token || "").toLowerCase();
  if (!key) return "General";
  if (COUNTRY_ES[key]) return COUNTRY_ES[key];
  if (/^[a-z]{2}$/.test(key)) {
    try {
      var dn = new Intl.DisplayNames(["es"], { type: "region" });
      var name = dn.of(key.toUpperCase());
      if (name && name !== key.toUpperCase()) return name;
    } catch (e) {}
  }
  return key.replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

function parseRepo(repo, files) {
  var list = [];
  if (!Array.isArray(files)) return list;
  for (var i = 0; i < files.length; i++) {
    var f = files[i];
    if (!f || f.type !== "file" || !f.name || !f.download_url) continue;
    if (repo.ext && f.name.slice(-repo.ext.length) !== repo.ext) continue;
    var token = f.name;
    if (repo.prefix) {
      if (token.indexOf(repo.prefix) !== 0) continue;
      token = token.slice(repo.prefix.length);
    }
    token = token.replace(/\.m3u8?$/i, "");
    var country = countryName(token);
    list.push({
      id: repo.id + ":" + f.name,
      name: country,
      country: country,
      source: repo.source,
      kind: repo.hls ? "HLS" : "M3U",
      url: f.download_url,
      size: Number(f.size) || 0
    });
  }
  return list;
}

function getCatalog(cb) {
  if (typeof cb !== "function") return;
  if (cache.list && cache.list.length && Date.now() - cache.at < CACHE_MS) {
    return setTimeout(function () { cb(null, cache.list); }, 0);
  }
  var pending = REPOS.length;
  var all = [];
  var firstError = null;
  REPOS.forEach(function (repo) {
    var api = "https://api.github.com/repos/" + repo.owner + "/" + repo.repo + "/contents/" + repo.path;
    fetchJson(api, function (err, data) {
      if (err) firstError = firstError || err;
      else all = all.concat(parseRepo(repo, data));
      if (--pending === 0) {
        if (!all.length) return cb(firstError || new Error("No se encontraron listas M3U"));
        all.sort(function (a, b) {
          if (a.source !== b.source) return a.source < b.source ? -1 : 1;
          return a.name.localeCompare(b.name, "es");
        });
        cache = { at: Date.now(), list: all };
        cb(null, all);
      }
    });
  });
}

module.exports = {
  getCatalog: getCatalog,
  parseRepo: parseRepo,
  countryName: countryName
};
