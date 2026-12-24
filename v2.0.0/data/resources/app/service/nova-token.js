"use strict";

/*
 * Lista Nova TV (syntorq.com).
 * La M3U no se entrega sin token:
 *   GET /api/nova/channels-token?device_id=<id> -> { token, expires_in }
 *   GET /api/nova/channels.m3u?token=<token>   -> lista M3U
 * Se guarda un identificador de equipo estable en <userData>/nova-device.json
 * y se reutiliza el token hasta poco antes de caducar. Si el servidor rechaza
 * el token (401/403), el llamante puede pedir uno nuevo con { force: true }.
 */

var fs = require("fs");
var path = require("path");
var http = require("http");
var https = require("https");
var crypto = require("crypto");
var URL = require("url").URL;

var DEVICE_FILE = path.join(process.env.XUPER_USERDATA_DIR || __dirname, "nova-device.json");
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var cached = { endpoint: "", token: "", expiresAt: 0, pending: "", waiters: [] };
var deviceId = "";

function getDeviceId() {
  if (deviceId) return deviceId;
  try {
    var saved = JSON.parse(fs.readFileSync(DEVICE_FILE, "utf8"));
    if (saved && typeof saved.deviceId === "string" && /^[a-z0-9][a-z0-9-]{5,63}$/i.test(saved.deviceId)) {
      deviceId = saved.deviceId;
      return deviceId;
    }
  } catch (_) {}
  deviceId = "xuper-tv-" + crypto.randomBytes(12).toString("hex");
  try {
    fs.mkdirSync(path.dirname(DEVICE_FILE), { recursive: true });
    fs.writeFileSync(DEVICE_FILE, JSON.stringify({ deviceId: deviceId, createdAt: Date.now() }), "utf8");
  } catch (_) {}
  return deviceId;
}

function isNovaList(rawUrl) {
  try {
    var u = new URL(String(rawUrl || "").trim());
    if (!/^https?:$/.test(u.protocol)) return false;
    if (!/^(?:[a-z0-9-]+\.)*syntorq\.com$/i.test(u.hostname)) return false;
    return /^\/api\/nova\/channels\.m3u\/?$/i.test(u.pathname);
  } catch (_) {
    return false;
  }
}

function tokenUrlFor(listUrl) {
  var u = new URL(listUrl);
  u.pathname = u.pathname.replace(/channels\.m3u\/?$/i, "channels-token");
  u.search = "";
  u.hash = "";
  u.searchParams.set("device_id", getDeviceId());
  return u.toString();
}

function requestToken(endpoint, cb) {
  var u;
  try {
    u = new URL(endpoint);
  } catch (_) {
    return cb(new Error("URL de token Nova no v\u00e1lida"));
  }
  var mod = u.protocol === "https:" ? https : http;
  var finished = false;
  function done(err, token) {
    if (finished) return;
    finished = true;
    cb(err, token);
  }
  var req = mod.request(u, {
    method: "GET",
    rejectUnauthorized: false,
    headers: {
      "User-Agent": UA,
      "Accept": "application/json",
      "Referer": u.origin + "/"
    }
  }, function (res) {
    var chunks = [];
    res.on("data", function (c) { chunks.push(c); });
    res.on("end", function () {
      var body = Buffer.concat(chunks).toString("utf8");
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return done(new Error("El token de Nova respondi\u00f3 HTTP " + res.statusCode));
      }
      var data;
      try { data = JSON.parse(body); } catch (_) { return done(new Error("El token de Nova no devolvi\u00f3 JSON v\u00e1lido")); }
      if (!data || !data.token) return done(new Error("El token de Nova no incluy\u00f3 token"));
      done(null, data);
    });
  });
  req.on("error", function (err) { done(err); });
  req.setTimeout(10000, function () { req.destroy(new Error("Tiempo agotado pidiendo el token de Nova")); });
  req.end();
}

function getToken(endpoint, force, cb) {
  var now = Date.now();
  if (!force && cached.endpoint === endpoint && cached.token && now < cached.expiresAt - 60000) {
    return setTimeout(function () { cb(null, cached.token); }, 0);
  }
  if (cached.pending === endpoint) {
    cached.waiters.push(cb);
    return;
  }
  cached.pending = endpoint;
  cached.waiters = [cb];
  requestToken(endpoint, function (err, data) {
    var waiters = cached.waiters;
    cached.pending = "";
    cached.waiters = [];
    if (!err && data && data.token) {
      var ttl = (Number(data.expires_in) || 7200) * 1000;
      cached.endpoint = endpoint;
      cached.token = String(data.token);
      cached.expiresAt = Date.now() + Math.max(60000, ttl);
    }
    waiters.forEach(function (fn) {
      try { fn(err || null, err ? "" : cached.token); } catch (_) {}
    });
  });
}

function authorizedUrl(rawUrl, options, cb) {
  if (typeof options === "function") {
    cb = options;
    options = {};
  }
  options = options || {};
  if (!isNovaList(rawUrl)) return setTimeout(function () { cb(null, rawUrl); }, 0);
  var endpoint;
  try {
    endpoint = tokenUrlFor(rawUrl);
  } catch (e) {
    return setTimeout(function () { cb(e); }, 0);
  }
  getToken(endpoint, !!options.force, function (err, token) {
    if (err) return cb(err);
    try {
      var u = new URL(rawUrl);
      u.searchParams.set("token", token);
      cb(null, u.toString());
    } catch (e) {
      cb(e);
    }
  });
}

function invalidate() {
  cached.token = "";
  cached.expiresAt = 0;
}

module.exports = {
  isNovaList: isNovaList,
  authorizedUrl: authorizedUrl,
  invalidate: invalidate
};
