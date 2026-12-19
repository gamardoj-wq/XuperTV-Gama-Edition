"use strict";

/*
 * Soporte para portales Stalker/Ministra (cajas MAG) en XuperTV.
 *
 * - Emula una caja MAG: handshake, perfil, géneros, canales y create_link.
 * - Las cuentas (portal + MAC + datos de dispositivo) se guardan en
 *   <userData>/stalker-accounts.json.
 * - Genera una lista M3U cuyos canales apuntan al proxy local, que resuelve
 *   create_link en el momento de reproducir (las URLs del portal caducan).
 *
 * Basado en el protocolo documentado por proyectos como Stalker-Portal
 * (Jitendraunatti, GPL); esta es una implementación propia en Node.
 */

var http = require("http");
var https = require("https");
var urlmod = require("url");
var zlib = require("zlib");
var fs = require("fs");
var path = require("path");
var crypto = require("crypto");

var USER_AGENT = "Mozilla/5.0 (QtEmbedded; U; Linux; C) AppleWebKit/533.3 (KHTML, like Gecko) MAG200 stbapp ver: 2 rev: 250 Safari/533.3";
var DEFAULT_MODEL = "MAG254";
var DEFAULT_TIMEOUT = 25000;
var TOKEN_TTL = 10 * 60 * 1000;
var M3U_TTL = 10 * 60 * 1000;

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var REGISTRY_FILE = path.join(DATA_DIR, "stalker-accounts.json");
var sessions = {};
var m3uCache = {};

function servicePort() {
  return String(process.env.XUPER_SERVICE_PORT || 8915);
}

function normalize(account) {
  account = account || {};
  var portal = String(account.portal || account.server || account.url || "").trim();
  if (portal && !/^https?:\/\//i.test(portal)) portal = "http://" + portal;
  portal = portal.replace(/\/+$/, "");
  var parsed = urlmod.parse(portal || "http://127.0.0.1");
  var port = String(account.port || parsed.port || (/^https:/i.test(portal) ? "443" : "80"));
  var origin = (parsed.protocol || "http:") + "//" + (parsed.hostname || "127.0.0.1") + (port && port !== "80" && port !== "443" ? ":" + port : "");
  var mac = String(account.mac || "").trim().toUpperCase().replace(/-/g, ":");
  return {
    id: String(account.id || accountId(portal, mac)),
    name: String(account.name || "").trim(),
    portal: portal,
    origin: origin,
    pathPrefix: (parsed.pathname || "").replace(/\/+$/, ""),
    mac: mac,
    sn: String(account.sn || account.serial || "").trim().toUpperCase(),
    d1: String(account.d1 || account.deviceId1 || "").trim().toUpperCase(),
    d2: String(account.d2 || account.deviceId2 || "").trim().toUpperCase(),
    model: String(account.model || DEFAULT_MODEL).trim(),
    api: String(account.api || account.apiSignature || "263").trim(),
    hw: String(account.hw || account.hwVersion || "1.7-BD-00").trim()
  };
}

function accountId(portal, mac) {
  return crypto.createHash("sha1").update(String(portal || "") + "|" + String(mac || "")).digest("hex").slice(0, 16);
}

/* ------------------------------------------------------------------ */
/* Registro de cuentas                                                 */
/* ------------------------------------------------------------------ */

function readRegistry() {
  try {
    var data = JSON.parse(fs.readFileSync(REGISTRY_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function writeRegistry(list) {
  try {
    fs.mkdirSync(path.dirname(REGISTRY_FILE), { recursive: true });
    fs.writeFileSync(REGISTRY_FILE, JSON.stringify(list || [], null, 2), "utf8");
  } catch (e) {}
}

function listAccounts() {
  return readRegistry().map(function (entry) {
    var acc = normalize(entry);
    return { id: acc.id, name: acc.name || acc.mac, portal: acc.portal, mac: acc.mac };
  });
}

function getAccount(id) {
  var list = readRegistry();
  for (var i = 0; i < list.length; i++) {
    var acc = normalize(list[i]);
    if (acc.id === String(id)) return acc;
  }
  return null;
}

function saveAccount(account) {
  var acc = normalize(account);
  if (!acc.portal || !acc.mac) throw new Error("Faltan portal o MAC");
  if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(acc.mac)) throw new Error("La MAC debe tener el formato 00:1A:79:XX:XX:XX");
  var list = readRegistry().filter(function (entry) { return normalize(entry).id !== acc.id; });
  list.push({ id: acc.id, name: acc.name || acc.mac, portal: acc.portal, mac: acc.mac, sn: acc.sn, d1: acc.d1, d2: acc.d2, model: acc.model, api: acc.api, hw: acc.hw, savedAt: new Date().toISOString() });
  writeRegistry(list);
  m3uCache = {};
  return acc;
}

function removeAccount(id) {
  var list = readRegistry().filter(function (entry) { return normalize(entry).id !== String(id); });
  writeRegistry(list);
  delete sessions[String(id)];
  m3uCache = {};
  return true;
}

/* ------------------------------------------------------------------ */
/* HTTP                                                               */
/* ------------------------------------------------------------------ */

function request(url, options, cb) {
  options = options || {};
  var done = false;
  function finish(err, data) {
    if (done) return;
    done = true;
    cb(err, data);
  }
  var parsed;
  try {
    parsed = urlmod.parse(url);
  } catch (e) {
    return finish(new Error("URL del portal inválida"));
  }
  var mod = parsed.protocol === "https:" ? https : http;
  var req = mod.request({
    hostname: parsed.hostname,
    port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
    path: parsed.path,
    method: options.method || "GET",
    headers: options.headers || {}
  }, function (res) {
    var status = res.statusCode || 0;
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var body = Buffer.concat(chunks);
      var enc = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (enc === "gzip") body = zlib.gunzipSync(body);
        else if (enc === "deflate") body = zlib.inflateSync(body);
        else if (enc === "br" && zlib.brotliDecompressSync) body = zlib.brotliDecompressSync(body);
      } catch (e) {}
      finish(null, { status: status, headers: res.headers, body: body });
    });
  });
  req.on("error", finish);
  req.setTimeout(options.timeout || DEFAULT_TIMEOUT, function () {
    try { req.destroy(); } catch (e) {}
    finish(new Error("tiempo agotado conectando con el portal Stalker"));
  });
  req.end();
}

function portalHeaders(acc, token) {
  var headers = {
    "User-Agent": USER_AGENT,
    "X-User-Agent": "Model: " + acc.model + "; Link: WiFi",
    "Referer": acc.portal + "/",
    "Cookie": "mac=" + acc.mac + "; stb_lang=en; timezone=GMT",
    "Connection": "Keep-Alive",
    "Accept": "*/*"
  };
  if (token) headers["Authorization"] = "Bearer " + token;
  return headers;
}

function api(acc, params, token, cb) {
  var base = acc.portal + "/server/load.php";
  var parts = [];
  for (var key in params) {
    if (!Object.prototype.hasOwnProperty.call(params, key)) continue;
    parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(params[key])));
  }
  var url = base + "?" + parts.join("&");
  request(url, { headers: portalHeaders(acc, token) }, function (err, res) {
    if (err) return cb(err);
    var text = res.body.toString("utf8");
    var json = null;
    try { json = JSON.parse(text); } catch (e) {}
    if (res.status < 200 || res.status >= 300) {
      var httpError = new Error("HTTP " + res.status + " del portal Stalker");
      httpError.status = res.status;
      return cb(httpError);
    }
    cb(null, json, text);
  });
}

/* ------------------------------------------------------------------ */
/* Sesión MAG                                                         */
/* ------------------------------------------------------------------ */

function handshake(acc, cb) {
  api(acc, { type: "stb", action: "handshake", token: "", JsHttpRequest: "1-xml" }, "", function (err, json, text) {
    if (err) return cb(err);
    var token = json && json.js && json.js.token;
    if (!token) return cb(new Error("El portal no devolvió token: " + String(text || "").slice(0, 120)));
    cb(null, { token: token, random: (json.js && json.js.random) || "" });
  });
}

function getProfile(acc, session, cb) {
  var ver = "ImageDescription: 0.2.18-r14-pub-250; ImageDate: Fri Jan 15 15:20:44 EET 2016; PORTAL version: 5.1.0; API Version: JS API version: 328; STB API version: 134; Player Engine version: 0x566";
  var metrics = JSON.stringify({ mac: acc.mac, sn: acc.sn, model: acc.model, type: "STB", uid: "", random: session.random || "" });
  api(acc, {
    type: "stb",
    action: "get_profile",
    hd: "1",
    ver: ver,
    num_banks: "2",
    sn: acc.sn,
    stb_type: acc.model,
    image_version: "218",
    video_out: "hdmi",
    device_id: acc.d1,
    device_id2: acc.d2,
    signature: acc.api,
    auth_second_step: "1",
    hw_version: acc.hw,
    not_valid_token: "0",
    client_type: "STB",
    hw_version_2: acc.hw,
    timestamp: String(Math.floor(Date.now() / 1000)),
    api_signature: acc.api,
    metrics: metrics,
    JsHttpRequest: "1-xml"
  }, session.token, function (err, json, text) {
    if (err) return cb(err);
    var js = json && json.js;
    if (!js) return cb(new Error("El portal rechazó el perfil: " + String(text || "").slice(0, 120)));
    cb(null, js);
  });
}

function session(acc, force, cb) {
  if (typeof force === "function") { cb = force; force = false; }
  var current = sessions[acc.id];
  if (!force && current && current.profile && Date.now() - current.at < TOKEN_TTL) return cb(null, current);
  handshake(acc, function (err, hs) {
    if (err) return cb(err);
    var next = { token: hs.token, random: hs.random, at: Date.now(), profile: null };
    getProfile(acc, next, function (profileErr, profile) {
      if (profileErr) return cb(profileErr);
      next.profile = profile;
      sessions[acc.id] = next;
      cb(null, next);
    });
  });
}

function withSession(acc, cb, run) {
  session(acc, function (err, sess) {
    if (err) return cb(err);
    run(sess, function (error, data) {
      if (error && error.status === 401) {
        return session(acc, true, function (retryErr, retrySess) {
          if (retryErr) return cb(retryErr);
          run(retrySess, cb);
        });
      }
      cb(error, data);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Contenido                                                          */
/* ------------------------------------------------------------------ */

function getGenres(acc, sess, cb) {
  api(acc, { type: "itv", action: "get_genres", JsHttpRequest: "1-xml" }, sess.token, function (err, json) {
    if (err) return cb(err);
    var map = {};
    var list = json && json.js;
    if (Array.isArray(list)) {
      list.forEach(function (genre) {
        if (genre && genre.id !== undefined) map[String(genre.id)] = String(genre.title || genre.id);
      });
    }
    cb(null, map);
  });
}

function getChannels(acc, sess, cb) {
  api(acc, { type: "itv", action: "get_all_channels", JsHttpRequest: "1-xml" }, sess.token, function (err, json, text) {
    if (err) return cb(err);
    var data = json && json.js && json.js.data;
    if (!Array.isArray(data)) return cb(new Error("El portal no devolvió canales: " + String(text || "").slice(0, 120)));
    cb(null, data);
  });
}

function absoluteLogo(acc, logo) {
  var value = String(logo || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.charAt(0) === "/") return acc.origin + value;
  return value;
}

function getLive(account, cb) {
  var acc;
  if (typeof account === "string") acc = getAccount(account);
  else if (account && account.portal) acc = normalize(account);
  else acc = getAccount(account && account.id);
  if (!acc) return cb(new Error("Cuenta Stalker no encontrada"));
  withSession(acc, cb, function (sess, done) {
    getGenres(acc, sess, function (genreErr, genres) {
      getChannels(acc, sess, function (err, raw) {
        if (err) return done(err);
        var channels = [];
        var seen = {};
        (raw || []).forEach(function (ch) {
          var id = String(ch && ch.id || "");
          if (!id || seen[id]) return;
          seen[id] = true;
          channels.push({
            id: "st_" + id,
            stalkerId: id,
            name: String(ch.name || ("Canal " + id)),
            logo: absoluteLogo(acc, ch.logo),
            group: genres && genres[String(ch.tv_genre_id)] || "Stalker",
            categoryId: String(ch.tv_genre_id || ""),
            channelCode: "st_" + acc.id + "_" + id,
            xmltvId: String(ch.xmltv_id || ""),
            number: Number(ch.number) || channels.length + 1,
            cmd: String(ch.cmd || ""),
            streamUrl: "http://127.0.0.1:" + servicePort() + "/stalker/" + acc.id + "/" + id,
            xtream: null,
            stalker: { accountId: acc.id }
          });
        });
        done(null, {
          account: { id: acc.id, name: acc.name || acc.mac, portal: acc.portal, mac: acc.mac, profile: sess.profile || null },
          categories: Object.keys(genres || {}).map(function (key) { return { id: key, name: genres[key] }; }),
          channels: channels
        });
      });
    });
  });
}

function createLink(acc, sess, channelId, cb) {
  var cmd = "ffrt http://localhost/ch/" + String(channelId);
  api(acc, { type: "itv", action: "create_link", cmd: cmd, JsHttpRequest: "1-xml" }, sess.token, function (err, json, text) {
    if (err) return cb(err);
    var cmdOut = json && json.js && json.js.cmd;
    if (!cmdOut) return cb(new Error("El portal no devolvió enlace: " + String(text || "").slice(0, 120)));
    var streamUrl = String(cmdOut).replace(/^\s*(?:ffmpeg|ffrt|auto)\s+/i, "").trim();
    cb(null, streamUrl);
  });
}

function resolveStream(accountIdValue, channelId, cb) {
  var acc = getAccount(accountIdValue);
  if (!acc) return cb(new Error("Cuenta Stalker no encontrada"));
  withSession(acc, cb, function (sess, done) {
    createLink(acc, sess, channelId, function (err, streamUrl) {
      if (err) return done(err);
      var isHls = /\.m3u8(?:$|[?#])/i.test(streamUrl) || /mpegurl/i.test(streamUrl);
      done(null, {
        url: streamUrl,
        isHls: isHls,
        headers: {
          "User-Agent": USER_AGENT,
          "Referer": acc.portal + "/",
          "Cookie": "mac=" + acc.mac + "; stb_lang=en; timezone=GMT"
        }
      });
    });
  });
}

function buildM3u(accountIdValue, cb) {
  var cached = m3uCache[accountIdValue];
  if (cached && Date.now() - cached.at < M3U_TTL) return cb(null, cached.text);
  getLive(accountIdValue, function (err, data) {
    if (err) return cb(err);
    var lines = ["#EXTM3U"];
    (data.channels || []).forEach(function (ch) {
      var attrs = [];
      if (ch.xmltvId) attrs.push('tvg-id="' + ch.xmltvId.replace(/"/g, "") + '"');
      if (ch.logo) attrs.push('tvg-logo="' + ch.logo.replace(/"/g, "") + '"');
      if (ch.group) attrs.push('group-title="' + ch.group.replace(/"/g, "") + '"');
      lines.push("#EXTINF:-1" + (attrs.length ? " " + attrs.join(" ") : "") + "," + String(ch.name || "Canal").replace(/[\r\n]/g, " "));
      lines.push(ch.streamUrl);
    });
    var text = lines.join("\n") + "\n";
    m3uCache[accountIdValue] = { at: Date.now(), text: text };
    cb(null, text);
  });
}

module.exports = {
  normalize: normalize,
  accountId: accountId,
  listAccounts: listAccounts,
  getAccount: getAccount,
  saveAccount: saveAccount,
  removeAccount: removeAccount,
  getLive: getLive,
  createLink: function (accountIdValue, channelId, cb) {
    var acc = getAccount(accountIdValue);
    if (!acc) return cb(new Error("Cuenta Stalker no encontrada"));
    withSession(acc, cb, function (sess, done) {
      createLink(acc, sess, channelId, done);
    });
  },
  resolveStream: resolveStream,
  buildM3u: buildM3u
};
