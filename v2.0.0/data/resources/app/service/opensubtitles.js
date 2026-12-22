"use strict";

/*
 * Subtítulos de OpenSubtitles para XuPer TV.
 * - Clave de API en <userData>/opensubtitles-key.txt (o OPENSUBTITLES_API_KEY).
 * - Usuario y contraseña en <userData>/opensubtitles-user.txt con el formato
 *   "usuario:contraseña" (o OPENSUBTITLES_USER / OPENSUBTITLES_PASS). Solo se
 *   necesitan para descargar.
 * - Devuelve el subtítulo ya convertido a WebVTT para que la interfaz cree un
 *   Blob y lo cargue como pista, sin escribir en el paquete de la app.
 */

var fs = require("fs");
var path = require("path");
var https = require("https");
var zlib = require("zlib");

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var KEY_FILE = path.join(DATA_DIR, "opensubtitles-key.txt");
var USER_FILE = path.join(DATA_DIR, "opensubtitles-user.txt");
var API = "https://api.opensubtitles.com/api/v1";
var UA = "XuPerTV Gama Edition 2.0";
var token = { value: "", at: 0 };

function readKey() {
  try {
    var saved = fs.readFileSync(KEY_FILE, "utf8").trim().split(/\r?\n/)[0].trim();
    if (saved) return saved;
  } catch (_) {}
  return String(process.env.OPENSUBTITLES_API_KEY || "").trim();
}
function readUser() {
  try {
    var line = fs.readFileSync(USER_FILE, "utf8").trim().split(/\r?\n/)[0] || "";
    var parts = line.split(":");
    if (parts[0] && parts.length > 1) return { user: parts[0].trim(), pass: parts.slice(1).join(":").trim() };
  } catch (_) {}
  return { user: String(process.env.OPENSUBTITLES_USER || ""), pass: String(process.env.OPENSUBTITLES_PASS || "") };
}
function status() {
  var user = readUser();
  return { hasKey: !!readKey(), hasUser: !!(user.user && user.pass), keyFile: KEY_FILE, userFile: USER_FILE };
}

function request(pathname, options, cb) {
  options = options || {};
  var key = readKey();
  if (!key) {
    var missing = new Error("Falta la clave de OpenSubtitles: guárdala en " + KEY_FILE);
    missing.needsKey = true;
    return cb(missing);
  }
  var body = options.body ? JSON.stringify(options.body) : null;
  var headers = { "Api-Key": key, "User-Agent": UA, Accept: "application/json" };
  if (body) { headers["Content-Type"] = "application/json"; headers["Content-Length"] = Buffer.byteLength(body); }
  if (options.auth && token.value) headers.Authorization = "Bearer " + token.value;
  var done = false;
  function finish(err, data) { if (done) return; done = true; cb(err, data); }
  var target = options.fullUrl || (API + pathname);
  var req = https.request(target, { method: options.method || "GET", headers: headers, timeout: 20000 }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && !options._redirected) {
      res.resume();
      var next = options.fullUrl || (API + pathname);
      try { next = new URL(res.headers.location, next).href; } catch (_) { next = res.headers.location; }
      return request(pathname, Object.assign({}, options, { _redirected: true, fullUrl: next }), cb);
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      try { if (String(res.headers["content-encoding"] || "") === "gzip") buf = zlib.gunzipSync(buf); } catch (_) {}
      var data = null;
      try { data = JSON.parse(buf.toString("utf8")); } catch (_) {}
      if (res.statusCode < 200 || res.statusCode >= 300) {
        var msg = data && (data.message || (data.errors && data.errors[0] && data.errors[0].message)) || ("HTTP " + res.statusCode + " de OpenSubtitles");
        if (res.statusCode === 401) msg = "OpenSubtitles rechazó la clave o el usuario (401). Revisa " + KEY_FILE + " y " + USER_FILE;
        var err = new Error(msg);
        err.statusCode = res.statusCode;
        return finish(err);
      }
      finish(null, data);
    });
  });
  req.on("error", finish);
  req.on("timeout", function () { try { req.destroy(); } catch (_) {} finish(new Error("OpenSubtitles no respondió a tiempo")); });
  if (body) req.write(body);
  req.end();
}

function login(cb) {
  if (token.value && Date.now() - token.at < 12 * 60 * 60 * 1000) return cb(null, token.value);
  var user = readUser();
  if (!user.user || !user.pass) return cb(new Error("Falta el usuario de OpenSubtitles en " + USER_FILE));
  request("/login", { method: "POST", body: { username: user.user, password: user.pass } }, function (err, data) {
    if (err) return cb(err);
    token = { value: String(data && data.token || ""), at: Date.now() };
    if (!token.value) return cb(new Error("OpenSubtitles no devolvió token"));
    cb(null, token.value);
  });
}

function search(query, opts, cb) {
  if (typeof opts === "function") { cb = opts; opts = {}; }
  opts = opts || {};
  var q = String(query || "").trim();
  if (!q) return cb(new Error("Consulta de subtítulos vacía"));
  var qs = "?query=" + encodeURIComponent(q) + "&languages=" + encodeURIComponent(opts.language || "es") + "&order_by=download_count";
  if (opts.season) qs += "&season_number=" + encodeURIComponent(opts.season);
  if (opts.episode) qs += "&episode_number=" + encodeURIComponent(opts.episode);
  if (opts.imdbId) qs += "&imdb_id=" + encodeURIComponent(String(opts.imdbId).replace(/^tt/, ""));
  request("/subtitles" + qs, {}, function (err, data) {
    if (err) return cb(err);
    var list = ((data && data.data) || []).slice(0, 20).map(function (entry) {
      var a = entry.attributes || {};
      var file = (a.files || [])[0] || {};
      var feat = a.feature_details || {};
      return {
        id: Number(entry.id) || 0,
        fileId: Number(file.file_id) || 0,
        fileName: String(file.file_name || ""),
        language: String(a.language || ""),
        release: String(a.release || ""),
        title: String(feat.title || ""),
        year: Number(feat.year) || 0,
        season: Number(feat.season_number) || 0,
        episode: Number(feat.episode_number) || 0,
        downloads: Number(a.download_count) || 0,
        ratings: Number(a.ratings) || 0
      };
    }).filter(function (x) { return x.fileId; });
    cb(null, { query: q, results: list });
  });
}

function unzipFirst(buf) {
  var eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return { name: "", data: buf };
  var entries = buf.readUInt16LE(eocd + 10);
  var p = buf.readUInt32LE(eocd + 16);
  for (var n = 0; n < entries; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    var method = buf.readUInt16LE(p + 10);
    var compSize = buf.readUInt32LE(p + 20);
    var nameLen = buf.readUInt16LE(p + 28);
    var extraLen = buf.readUInt16LE(p + 30);
    var commentLen = buf.readUInt16LE(p + 32);
    var localOffset = buf.readUInt32LE(p + 42);
    var name = buf.slice(p + 46, p + 46 + nameLen).toString("utf8");
    if (/\.(srt|vtt|ass|ssa)$/i.test(name)) {
      var lNameLen = buf.readUInt16LE(localOffset + 26);
      var lExtraLen = buf.readUInt16LE(localOffset + 28);
      var start = localOffset + 30 + lNameLen + lExtraLen;
      var data = buf.slice(start, start + compSize);
      if (method === 8) { try { data = zlib.inflateRawSync(data); } catch (e) { return null; } }
      return { name: name, data: data };
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return { name: "", data: buf };
}

function toVtt(text) {
  var t = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (/^WEBVTT/.test(t)) return t;
  t = t.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return "WEBVTT\n\n" + t;
}

function download(fileId, cb) {
  fileId = Number(fileId) || 0;
  if (!fileId) return cb(new Error("file_id no válido"));
  login(function (err) {
    if (err) return cb(err);
    request("/download", { method: "POST", body: { file_id: fileId, sub_format: "webvtt" }, auth: true }, function (derr, data) {
      if (derr) return cb(derr);
      var link = String(data && data.link || "");
      var fileName = String(data && data.file_name || "subtitle");
      if (!link) return cb(new Error("OpenSubtitles no devolvió el enlace"));
      https.get(link, { headers: { "User-Agent": UA }, timeout: 30000 }, function (res) {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return downloadRedirect(res.headers.location, fileName, cb);
        if (res.statusCode < 200 || res.statusCode >= 300) { res.resume(); return cb(new Error("HTTP " + res.statusCode + " al descargar el subtítulo")); }
        var chunks = [];
        res.on("data", function (d) { chunks.push(d); });
        res.on("end", function () {
          var unzipped = unzipFirst(Buffer.concat(chunks));
          var content = toVtt(unzipped.data.toString("utf8"));
          cb(null, { fileId: fileId, fileName: unzipped.name || fileName, format: "vtt", content: content, bytes: Buffer.byteLength(content) });
        });
      }).on("error", cb);
    });
  });
}
function downloadRedirect(url, fileName, cb) {
  https.get(url, { headers: { "User-Agent": UA }, timeout: 30000 }, function (res) {
    if (res.statusCode < 200 || res.statusCode >= 300) { res.resume(); return cb(new Error("HTTP " + res.statusCode + " al descargar el subtítulo")); }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var unzipped = unzipFirst(Buffer.concat(chunks));
      var content = toVtt(unzipped.data.toString("utf8"));
      cb(null, { fileId: 0, fileName: unzipped.name || fileName, format: "vtt", content: content, bytes: Buffer.byteLength(content) });
    });
  }).on("error", cb);
}

module.exports = {
  status: status,
  search: search,
  download: download,
  login: login,
  keyFile: KEY_FILE,
  userFile: USER_FILE
};
