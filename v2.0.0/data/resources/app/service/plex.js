"use strict";

/*
 * Plex TV (canales en vivo gratuitos) para Xuper TV.
 *
 * - El catálogo sale de la guía de Plex (epg.provider.plex.tv), que requiere un
 *   X-Plex-Token. El token público se toma de los metadatos de i.mjh.nz/Plex.
 * - Cada canal trae su Media -> Part -> key (un master.m3u8 del playout de Plex).
 * - La reproducción va por el proxy HLS de la app con el token en la URL.
 * - Ojo: Plex limita por tasa el endpoint de variantes (HTTP 429) cuando el token
 *   es compartido. Para evitarlo se puede usar un token propio de una cuenta
 *   Plex: variable XUPER_PLEX_TOKEN o archivo plex-token.txt en la carpeta de
 *   datos de la app (%APPDATA%\\Super TV).
 */

var https = require("https");
var http = require("http");
var urlmod = require("url");
var fs = require("fs");
var pathmod = require("path");

var META_URL = "https://i.mjh.nz/Plex/.channels.json";
var LINEUP_URL = "https://epg.provider.plex.tv/lineups/plex/channels";
var PLAYOUT_BASE = "https://epg.provider.plex.tv";
var CACHE_MS = 6 * 3600 * 1000;
var FALLBACK_TOKEN = "g8qVnkFhCesVxRKnXyJ_";
var cache = { at: 0, channels: null, token: "" };

function plexHeaders(token) {
  var h = { "User-Agent": "Mozilla/5.0", Accept: "application/json" };
  if (token) h["X-Plex-Token"] = token;
  return h;
}

function fetchText(target, headers, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var mod = /^https:/i.test(target) ? https : http;
  var req = mod.get(target, { headers: headers || { "User-Agent": "Mozilla/5.0" } }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchText(urlmod.resolve(target, res.headers.location), headers, cb, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " de Plex TV"));
    }
    var chunks = [];
    res.on("data", function (d) {
      chunks.push(d);
    });
    res.on("end", function () {
      cb(null, Buffer.concat(chunks).toString("utf8"));
    });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try {
      req.destroy();
    } catch (e) {}
    cb(new Error("tiempo agotado conectando con Plex TV"));
  });
}

function ownToken() {
  var t = String(process.env.XUPER_PLEX_TOKEN || "").trim();
  if (t) return t;
  var dirs = [];
  if (process.env.XUPER_USERDATA_DIR) dirs.push(process.env.XUPER_USERDATA_DIR);
  dirs.push(process.cwd());
  for (var i = 0; i < dirs.length; i++) {
    try {
      var v = fs.readFileSync(pathmod.join(dirs[i], "plex-token.txt"), "utf8").trim();
      if (v) return v;
    } catch (e) {}
  }
  return "";
}

function getToken(cb) {
  if (cache.token) return setTimeout(function () { cb(null, cache.token); }, 0);
  var own = ownToken();
  if (own) {
    cache.token = own;
    return setTimeout(function () { cb(null, own); }, 0);
  }
  fetchText(META_URL, { "User-Agent": "Mozilla/5.0", "Accept-Encoding": "identity" }, function (err, body) {
    var token = FALLBACK_TOKEN;
    if (!err && body) {
      try {
        var j = JSON.parse(body);
        var t = j && j.headers && (j.headers["X-Plex-Token"] || j.headers["x-plex-token"]);
        if (t) token = t;
      } catch (e) {}
    }
    cache.token = token;
    cb(null, token);
  });
}

function parseLineup(json) {
  var list = [];
  var seen = {};
  var channels = (json && json.MediaContainer && json.MediaContainer.Channel) || [];
  for (var i = 0; i < channels.length; i++) {
    var ch = channels[i] || {};
    var media = ch.Media && ch.Media[0];
    var part = media && media.Part && media.Part[0];
    if (!ch.title || !part || !part.id) continue;
    if (seen[part.id]) continue;
    seen[part.id] = true;
    list.push({
      id: part.id,
      name: String(ch.title),
      logo: ch.thumb || ch.coverPoster || ch.art || "",
      group: "Plex TV",
      channelCode: "plex_" + (ch.gridKey || part.id),
      streamUrl: "plex:" + part.id
    });
  }
  list.sort(function (a, b) {
    return a.name.localeCompare(b.name, "es");
  });
  return list;
}

function getChannels(cb) {
  if (typeof cb !== "function") return;
  if (cache.channels && cache.channels.length && Date.now() - cache.at < CACHE_MS) {
    return setTimeout(function () {
      cb(null, cache.channels);
    }, 0);
  }
  getToken(function (err, token) {
    if (err) return cb(err);
    fetchText(LINEUP_URL + "?X-Plex-Token=" + encodeURIComponent(token), plexHeaders(token), function (err2, body) {
      if (err2) return cb(err2);
      var json;
      try {
        json = JSON.parse(body);
      } catch (e) {
        return cb(new Error("Plex TV devolvió datos no válidos"));
      }
      var list = parseLineup(json);
      if (!list.length) return cb(new Error("Plex TV no devolvió canales"));
      cache = { at: Date.now(), channels: list, token: token };
      cb(null, list);
    });
  });
}

/* URL del master HLS del canal. El token va en la URL porque el proxy reescribe
   las rutas hijas conservando los parámetros de la petición original. */
function resolve(partId, cb) {
  if (typeof cb !== "function") return;
  if (!partId) return cb(new Error("canal Plex TV no indicado"));
  getToken(function (err, token) {
    if (err) return cb(err);
    cb(null, {
      url: PLAYOUT_BASE + "/library/parts/" + encodeURIComponent(partId) + ".m3u8?X-Plex-Token=" + encodeURIComponent(token)
    });
  });
}

module.exports = {
  getChannels: getChannels,
  parseLineup: parseLineup,
  resolve: resolve
};
