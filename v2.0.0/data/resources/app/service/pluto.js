"use strict";

/*
 * Pluto TV (Latinoamérica) para Xuper TV.
 *
 * - Descarga las guías de canales de i.mjh.nz (Pluto TV México, Argentina y
 *   Chile), las une sin duplicados y construye una lista de canales con su
 *   URL HLS del playout oficial de Pluto TV.
 * - El playout nuevo (ipv4.pluto.tv/api/tn/video/playout/v2) exige una cabecera
 *   `Authorization: Bearer <sessionJwt>`. Ese JWT se obtiene del HTML de
 *   pluto.tv (SSR, sin cookies) y dura ~24 h; se cachea y se renueva solo.
 * - El playout devuelve un master.m3u8 con variantes y segmentos cifrados con
 *   AES-128; el proxy HLS de la app ya reescribe claves y segmentos.
 * - La lista se cachea 6 horas para no golpear la fuente en cada apertura.
 */

var https = require("https");
var http = require("http");
var urlmod = require("url");
var zlib = require("zlib");
var fs = require("fs");
var pathmod = require("path");

var SOURCE_GZ = [
  "https://i.mjh.nz/PlutoTV/mx.xml.gz",
  "https://i.mjh.nz/PlutoTV/ar.xml.gz",
  "https://i.mjh.nz/PlutoTV/cl.xml.gz"
];
var TOKEN_PAGE = "https://pluto.tv/latam/watch/live-tv/";
var TOKEN_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-LA,es;q=0.9,es;q=0.8,en;q=0.7"
};
var PLAYOUT_BASE = "https://ipv4.pluto.tv/api/tn/video/playout/v2/stitch/hls/channel/";
var CACHE_MS = 6 * 3600 * 1000;
var cache = { at: 0, channels: null };
var tokenCache = { jwt: "", exp: 0, pending: null };

function fetchBuffer(target, headers, redirects, cb) {
  if (typeof headers === "function") {
    cb = headers;
    headers = null;
    redirects = 0;
  } else if (typeof redirects === "function") {
    cb = redirects;
    redirects = 0;
  }
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var mod = /^https:/i.test(target) ? https : http;
  var req = mod.get(target, { headers: headers || { "User-Agent": "Mozilla/5.0" } }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchBuffer(urlmod.resolve(target, res.headers.location), headers, redirects + 1, cb);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " al descargar Pluto TV"));
    }
    var chunks = [];
    res.on("data", function (d) {
      chunks.push(d);
    });
    res.on("end", function () {
      cb(null, Buffer.concat(chunks));
    });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try {
      req.destroy();
    } catch (e) {}
    cb(new Error("tiempo agotado descargando Pluto TV"));
  });
}

function playbackUrl(channelId) {
  return PLAYOUT_BASE + encodeURIComponent(channelId) + "/master.m3u8";
}

function jwtExpiry(jwt) {
  try {
    var part = String(jwt).split(".")[1] || "";
    var json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    var exp = JSON.parse(json).exp;
    return Number(exp) > 0 ? Number(exp) * 1000 : 0;
  } catch (e) {
    return 0;
  }
}

/* El HTML de pluto.tv se renderiza en servidor e incluye el sessionJwt de una
   sesión anónima. No hacen falta cookies: el playout lo acepta como Bearer. */
function fetchToken(cb) {
  fetchBuffer(TOKEN_PAGE, TOKEN_HEADERS, function (err, buf) {
    if (err) return cb(err);
    var m = /"sessionJwt":"([^"]+)"/.exec(buf.toString("utf8"));
    if (!m || !m[1]) return cb(new Error("Pluto TV no devolvió sesión"));
    var jwt = m[1];
    var exp = jwtExpiry(jwt);
    tokenCache = { jwt: jwt, exp: exp, pending: null };
    cb(null, jwt);
  });
}

function getToken(cb) {
  var now = Date.now();
  if (tokenCache.jwt && tokenCache.exp - now > 10 * 60 * 1000) {
    return setTimeout(function () {
      cb(null, tokenCache.jwt);
    }, 0);
  }
  if (tokenCache.pending) return tokenCache.pending.push(cb);
  var waiters = [cb];
  tokenCache.pending = waiters;
  fetchToken(function (err, jwt) {
    tokenCache.pending = null;
    for (var i = 0; i < waiters.length; i++) {
      try {
        waiters[i](err, jwt);
      } catch (e) {}
    }
  });
}

/* Devuelve la URL real de reproducción y las cabeceras que el proxy debe enviar. */
function resolve(channelId, cb) {
  if (typeof cb !== "function") return;
  if (!channelId) return cb(new Error("canal Pluto TV no indicado"));
  getToken(function (err, jwt) {
    if (err) return cb(err);
    cb(null, {
      url: playbackUrl(channelId),
      headers: {
        Authorization: "Bearer " + jwt,
        "User-Agent": TOKEN_HEADERS["User-Agent"],
        Origin: "https://pluto.tv",
        Referer: TOKEN_PAGE
      }
    });
  });
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseChannels(xml) {
  var list = [];
  var seen = {};
  var re = /<channel\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/channel>/g;
  var m;
  while ((m = re.exec(xml)) !== null) {
    var id = m[1];
    var body = m[2] || "";
    if (!id || seen[id]) continue;
    var nameMatch = /<display-name>([\s\S]*?)<\/display-name>/.exec(body);
    if (!nameMatch) continue;
    var name = decodeEntities(nameMatch[1]).replace(/\s+/g, " ").trim();
    if (!name) continue;
    var iconMatch = /<icon\b[^>]*\bsrc="([^"]+)"/.exec(body);
    var logo = iconMatch ? decodeEntities(iconMatch[1]) : "";
    seen[id] = true;
    list.push({
      id: id,
      name: name,
      logo: logo,
      group: "Pluto TV",
      channelCode: "pluto_" + id,
      streamUrl: "pluto:" + id
    });
  }
  list.sort(function (a, b) {
    return a.name.localeCompare(b.name, "es");
  });
  return list;
}

/* Lista blanca opcional creada por m3u-curadas/curar-pluto.js. */
function curatedIds() {
  var dirs = [];
  if (process.env.XUPER_USERDATA_DIR) dirs.push(process.env.XUPER_USERDATA_DIR);
  dirs.push(process.cwd());
  for (var i = 0; i < dirs.length; i++) {
    try {
      var data = JSON.parse(fs.readFileSync(pathmod.join(dirs[i], "pluto-curated-latam.json"), "utf8"));
      if (Array.isArray(data)) return data.map(String);
    } catch (e) {}
  }
  return null;
}

/* Une las guías de varios países de Latinoamérica (mismos IDs de canal). */
function loadGuides(cb) {
  var guides = Array.isArray(SOURCE_GZ) ? SOURCE_GZ : [SOURCE_GZ];
  var all = [];
  var pending = guides.length;
  var firstErr = null;
  guides.forEach(function (target) {
    fetchBuffer(target, function (err, buf) {
      if (err) {
        firstErr = firstErr || err;
      } else {
        try {
          var xml = buf;
          if (xml.length > 2 && xml[0] === 0x1f && xml[1] === 0x8b) xml = zlib.gunzipSync(xml);
          all = all.concat(parseChannels(xml.toString("utf8")));
        } catch (e) {
          firstErr = firstErr || e;
        }
      }
      if (--pending > 0) return;
      var seen = {};
      var list = all.filter(function (channel) {
        if (!channel || seen[channel.id]) return false;
        seen[channel.id] = true;
        return true;
      });
      if (!list.length) return cb(firstErr || new Error("Pluto TV no devolvió canales"));
      list.sort(function (a, b) { return a.name.localeCompare(b.name, "es"); });
      cb(null, list);
    });
  });
}

function getChannels(cb) {
  if (typeof cb !== "function") return;
  if (cache.channels && cache.channels.length && Date.now() - cache.at < CACHE_MS) {
    return setTimeout(function () {
      cb(null, cache.channels);
    }, 0);
  }
  loadGuides(function (err, list) {
    if (err) return cb(err);
    var curated = curatedIds();
    if (curated && curated.length) {
      var filtered = list.filter(function (channel) {
        return curated.indexOf(String(channel.id)) >= 0;
      });
      if (filtered.length) list = filtered;
    }
    cache = { at: Date.now(), channels: list };
    cb(null, list);
  });
}

module.exports = {
  getChannels: getChannels,
  parseChannels: parseChannels,
  playbackUrl: playbackUrl,
  getToken: getToken,
  resolve: resolve
};