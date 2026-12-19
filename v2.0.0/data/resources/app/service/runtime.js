"use strict";
/*
 * RunTime (runtime.tv) para Xuper TV.
 *
 * - La API pública OTTera (api-ott.runtime.tv) entrega la configuración del
 *   reproductor con el canal lineal oficial y su playlist HLS.
 * - La lista de canales de la plataforma (object_type=linear_channel) existe,
 *   pero el stream de cada canal se pide con una firma que genera el sitio y
 *   no se puede reproducir fuera de él; se ofrece el canal lineal abierto.
 * - La configuración se cachea 15 minutos.
 */
var https = require("https");
var querystring = require("querystring");

var AUTH = "yhCZviqLb7pvesmf22YPBkGWzXp";
var API = "https://api-ott.runtime.tv";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
var CACHE_MS = 15 * 60 * 1000;
var cache = { at: 0, cfg: null };

function ottPost(endpoint, body, cb) {
  var data = querystring.stringify(body || {});
  var target = new URL(API + "/" + endpoint);
  var req = https.request(target, {
    method: "POST",
    headers: {
      "User-Agent": UA,
      "Content-Type": "application/x-www-form-urlencoded",
      "Content-Length": Buffer.byteLength(data),
      Accept: "application/json",
      Origin: "https://www.runtime.tv",
      Referer: "https://www.runtime.tv/",
      "ottera-referrer": "runtime.tv",
      "ottera-cs-auth": AUTH
    }
  }, function (res) {
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("RunTime respondió HTTP " + res.statusCode));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      try { cb(null, JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch (e) { cb(new Error("RunTime devolvió datos no válidos")); }
    });
  });
  req.on("error", cb);
  req.setTimeout(30000, function () {
    try { req.destroy(); } catch (_) {}
    cb(new Error("tiempo agotado conectando con RunTime"));
  });
  req.write(data);
  req.end();
}

function getConfig(cb) {
  if (cache.cfg && Date.now() - cache.at < CACHE_MS) return setTimeout(function () { cb(null, cache.cfg); }, 0);
  ottPost("getconfiguration", {
    auth_token: AUTH,
    version: 13,
    language: "en",
    timestamp: Math.floor(Date.now() / 1000),
    timezone: "America/Caracas",
    device_type: "web"
  }, function (err, cfg) {
    if (err) return cb(err);
    cache = { at: Date.now(), cfg: cfg };
    cb(null, cfg);
  });
}
function currentObject(cfg) {
  return cfg && cfg.services && cfg.services.video && cfg.services.video.linear_player && cfg.services.video.linear_player.current_object || null;
}

function getChannels(cb) {
  getConfig(function (err, cfg) {
    if (err) return cb(err);
    var cur = currentObject(cfg);
    if (!cur || !cur.video_url) return cb(new Error("RunTime no devolvió el canal en vivo"));
    cb(null, [{
      id: "runtime_" + String(cur.linear_channel_id || cur.id || "live"),
      name: String(cur.name || "Runtime"),
      logo: String(cur.logo || ""),
      group: "RunTime",
      channelCode: "runtime_" + String(cur.linear_channel_id || cur.id || "live"),
      streamUrl: "runtime:" + String(cur.linear_channel_id || cur.id || "live")
    }]);
  });
}

function resolve(channelId, cb) {
  getConfig(function (err, cfg) {
    if (err) return cb(err);
    var cur = currentObject(cfg);
    if (!cur || !cur.video_url) return cb(new Error("RunTime no devolvió el stream"));
    var wanted = String(channelId || "");
    var mine = String(cur.linear_channel_id || cur.id || "live");
    if (wanted && wanted !== mine) return cb(new Error("Ese canal de RunTime requiere su reproductor firmado"));
    cb(null, {
      url: cur.video_url,
      headers: { "User-Agent": UA, Referer: "https://www.runtime.tv/", Origin: "https://www.runtime.tv" }
    });
  });
}

module.exports = { getChannels: getChannels, resolve: resolve };
