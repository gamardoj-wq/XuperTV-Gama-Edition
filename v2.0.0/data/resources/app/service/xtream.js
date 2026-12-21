"use strict";

/*
 * Soporte Xtream Codes (API) para XuperTV.
 *
 * Cubre:
 * - Información de cuenta (estado, vencimiento, conexiones, formatos, zona horaria).
 * - Catálogos en vivo, películas y series (categorías + elementos + fichas).
 * - EPG corta, EPG completa y XMLTV.
 * - Construcción de URLs de reproducción (live / movie / series) y catch-up.
 * - Cabeceras por lista (User-Agent, Referer, Origin) y descompresión HTTP.
 *
 * Los métodos con callback usan el estilo (err, data) del servicio local.
 */

var http = require("http");
var https = require("https");
var urlmod = require("url");
var zlib = require("zlib");
var curation = require("./xtream-curation");

var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var MAX_REDIRECTS = 5;
var DEFAULT_TIMEOUT = 25000;

function normalizeFormats(value) {
  var list = value;
  if (typeof list === "string") list = list.split(",");
  if (!Array.isArray(list)) return [];
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var f = String(list[i] == null ? "" : list[i]).trim().toLowerCase();
    if (f && out.indexOf(f) < 0) out.push(f);
  }
  return out;
}

function normalize(account) {
  account = account || {};
  var server = String(account.server || account.url || "").trim();
  if (server && !/^https?:\/\//i.test(server)) server = "http://" + server;
  server = server.replace(/\/+$/, "");
  var parsed = urlmod.parse(server || "http://127.0.0.1");
  var explicitPort = String(account.port || "").trim();
  var port = explicitPort || parsed.port || (/^https:/i.test(server) ? "443" : "80");
  var protocol = parsed.protocol || "http:";
  var host = parsed.hostname || "";
  var showPort = port && port !== "80" && port !== "443";
  return {
    base: protocol + "//" + host + (showPort ? ":" + port : ""),
    server: server,
    host: host,
    port: port,
    protocol: protocol,
    user: String(account.user || account.username || "").trim(),
    pass: String(account.pass || account.password || "").trim(),
    country: String(account.country || "").trim(),
    userAgent: String(account.userAgent || account.user_agent || "").trim(),
    referrer: String(account.referrer || account.referer || "").trim(),
    origin: String(account.origin || "").trim(),
    outputFormats: normalizeFormats(account.allowedOutputFormats || account.allowed_output_formats),
    timezone: String(account.timezone || account.serverTimezone || "").trim()
  };
}

function requestHeaders(acc, accept) {
  var headers = {
    "User-Agent": acc.userAgent || DEFAULT_UA,
    "Accept": accept || "application/json, text/plain, */*",
    "Accept-Encoding": "gzip, deflate"
  };
  if (acc.referrer) headers["Referer"] = acc.referrer;
  if (acc.origin) headers["Origin"] = acc.origin;
  return headers;
}

function decodeBody(res, buffer) {
  var encoding = String(res.headers && res.headers["content-encoding"] || "").toLowerCase();
  try {
    if (encoding === "gzip") return zlib.gunzipSync(buffer);
    if (encoding === "deflate") return zlib.inflateSync(buffer);
    if (encoding === "br" && zlib.brotliDecompressSync) return zlib.brotliDecompressSync(buffer);
  } catch (e) {
    throw new Error("No se pudo descomprimir la respuesta IPTV: " + e.message);
  }
  return buffer;
}

function rawRequest(url, options, cb, redirects) {
  options = options || {};
  var finished = false;
  function finish(err, data) {
    if (finished) return;
    finished = true;
    cb(err, data);
  }
  var parsed;
  try {
    parsed = urlmod.parse(url);
  } catch (e) {
    return finish(new Error("URL IPTV inválida"));
  }
  var mod = parsed.protocol === "https:" ? https : http;
  var req;
  try {
    req = mod.request({
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
      path: parsed.path,
      method: options.method || "GET",
      headers: options.headers || {}
    }, function (res) {
      var status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location && (redirects || 0) < MAX_REDIRECTS) {
        res.resume();
        var next = urlmod.resolve(url, res.headers.location);
        return rawRequest(next, options, cb, (redirects || 0) + 1);
      }
      var chunks = [];
      res.on("data", function (d) { chunks.push(d); });
      res.on("end", function () {
        var body;
        try {
          body = decodeBody(res, Buffer.concat(chunks));
        } catch (e) {
          return finish(e);
        }
        finish(null, { status: status, headers: res.headers, body: body });
      });
      res.on("error", finish);
    });
  } catch (e) {
    return finish(e);
  }
  req.on("error", finish);
  req.setTimeout(options.timeout || DEFAULT_TIMEOUT, function () {
    try { req.destroy(); } catch (e) {}
    finish(new Error("tiempo agotado conectando con el servidor IPTV"));
  });
  if (options.body) req.write(options.body);
  req.end();
}

function requestText(url, options, cb) {
  rawRequest(url, options, function (err, res) {
    if (err) return cb(err);
    if (res.status < 200 || res.status >= 300) {
      var error = new Error("HTTP " + res.status + " del servidor IPTV");
      error.status = res.status;
      return cb(error);
    }
    cb(null, res.body.toString("utf8").replace(/^\uFEFF/, ""));
  });
}

function requestJson(url, options, cb) {
  requestText(url, options, function (err, text) {
    if (err) return cb(err);
    var body = String(text || "").trim();
    if (!body) return cb(null, null);
    try {
      cb(null, JSON.parse(body));
    } catch (e) {
      var error = new Error("El servidor IPTV no devolvió datos válidos");
      error.body = body.slice(0, 200);
      cb(error);
    }
  });
}

function apiUrl(acc, params) {
  var query = { username: acc.user, password: acc.pass };
  if (params) {
    for (var key in params) {
      if (!Object.prototype.hasOwnProperty.call(params, key)) continue;
      if (params[key] === undefined || params[key] === null) continue;
      query[key] = params[key];
    }
  }
  var parts = [];
  for (var name in query) {
    if (!Object.prototype.hasOwnProperty.call(query, name)) continue;
    parts.push(encodeURIComponent(name) + "=" + encodeURIComponent(String(query[name])));
  }
  return acc.base + "/player_api.php?" + parts.join("&");
}

function api(account, params, cb) {
  var acc = account && account.base ? account : normalize(account);
  if (!acc.host || !acc.user || !acc.pass) return cb(new Error("Faltan servidor, usuario o contraseña"));
  requestJson(apiUrl(acc, params), { headers: requestHeaders(acc) }, cb);
}

function toDateTime(value) {
  var n = Number(value);
  if (!value || !isFinite(n) || n <= 0) return "";
  try { return new Date(n * 1000).toISOString(); } catch (e) { return ""; }
}

function normalizeAccountInfo(acc, data) {
  var info = (data && data.user_info) || data || {};
  var serverInfo = (data && data.server_info) || {};
  var formats = normalizeFormats(info.allowed_output_formats || info.allowed_output_format);
  return {
    ok: String(info.auth) === "1" || info.auth === true,
    auth: String(info.auth == null ? "" : info.auth),
    status: String(info.status || ""),
    expDate: info.exp_date == null ? "" : String(info.exp_date),
    expiresAt: toDateTime(info.exp_date),
    isTrial: String(info.is_trial == null ? "" : info.is_trial),
    maxConnections: String(info.max_connections == null ? "" : info.max_connections),
    activeConnections: String(info.active_cons == null ? "" : info.active_cons),
    formats: formats,
    timezone: String(serverInfo.timezone || ""),
    serverUrl: acc.base,
    server: acc.base,
    country: acc.country,
    serverInfo: {
      url: String(serverInfo.url || acc.host),
      port: String(serverInfo.port || acc.port || ""),
      httpsPort: String(serverInfo.https_port || ""),
      protocol: String(serverInfo.server_protocol || ""),
      timeNow: String(serverInfo.time_now || ""),
      timestampNow: String(serverInfo.timestamp_now || "")
    }
  };
}

/* ------------------------------------------------------------------ */
/* Cuenta                                                              */
/* ------------------------------------------------------------------ */

function getAccountInfo(account, cb) {
  var acc = normalize(account);
  if (!acc.host || !acc.user || !acc.pass) return cb(new Error("Faltan servidor, usuario o contraseña"));
  var attempts = [{ action: "get_account_info" }, { action: "get_profile" }, {}];
  var lastError = null;
  var lastData = null;
  (function next(index) {
    if (index >= attempts.length) {
      if (lastData) return cb(null, normalizeAccountInfo(acc, lastData));
      return cb(lastError || new Error("Credenciales IPTV rechazadas"));
    }
    api(acc, attempts[index], function (err, data) {
      if (err) {
        lastError = err;
        return next(index + 1);
      }
      if (data && data.user_info) return cb(null, normalizeAccountInfo(acc, data));
      if (data && (data.auth !== undefined || data.status !== undefined)) lastData = data;
      next(index + 1);
    });
  })(0);
}

function test(account, cb) {
  getAccountInfo(account, function (err, info) {
    if (!err && info && info.ok) return cb(null, info);
    /* Algunos paneles no implementan la información de cuenta: si el catálogo
       en vivo responde, las credenciales son válidas igualmente. */
    var acc = normalize(account);
    if (!acc.host || !acc.user || !acc.pass) {
      return cb(err || new Error("Faltan servidor, usuario o contraseña"));
    }
    api(acc, { action: "get_live_categories" }, function (errCat, categories) {
      if (!errCat && Array.isArray(categories)) {
        return cb(null, {
          ok: true,
          status: "Panel sin información de cuenta",
          expDate: "",
          expiresAt: "",
          maxConnections: "",
          formats: acc.outputFormats,
          timezone: "",
          server: acc.base,
          serverUrl: acc.base,
          country: acc.country
        });
      }
      cb(err || errCat || new Error("Credenciales IPTV rechazadas"));
    });
  });
}

function requireAccount(account, cb) {
  var acc = normalize(account);
  if (!acc.host || !acc.user || !acc.pass) {
    cb(new Error("Faltan servidor, usuario o contraseña"), null);
    return null;
  }
  return acc;
}

function withAuth(account, cb, run) {
  var acc = requireAccount(account, cb);
  if (!acc) return;
  api(acc, null, function (err, info) {
    var userInfo = !err && info && info.user_info;
    if (userInfo && String(userInfo.auth) !== "1") return cb(new Error("Credenciales IPTV rechazadas"));
    /* Si el panel no responde la información de cuenta, se intenta el
       catálogo igualmente: hay paneles que solo sirven las acciones. */
    if (userInfo) {
      var formats = normalizeFormats(userInfo.allowed_output_formats);
      if (formats.length) acc.outputFormats = formats;
    }
    var tz = info && info.server_info && info.server_info.timezone;
    if (tz && !acc.timezone) acc.timezone = String(tz);
    run(acc, userInfo || null, info || null);
  });
}

/* ------------------------------------------------------------------ */
/* URLs de reproducción                                                */
/* ------------------------------------------------------------------ */

function resolveLiveFormat(acc, requested) {
  var allowed = acc.outputFormats || [];
  var want = String(requested || "auto").toLowerCase();
  if (!want || want === "auto") {
    if (allowed.indexOf("m3u8") >= 0) return "m3u8";
    if (allowed.indexOf("ts") >= 0) return "ts";
    return "m3u8";
  }
  if (allowed.length && allowed.indexOf(want) < 0) return allowed[0];
  return want;
}

function buildLiveUrl(account, streamId, format) {
  var acc = account && account.base ? account : normalize(account);
  var id = Number(streamId);
  if (!id) return "";
  return acc.base + "/live/" + encodeURIComponent(acc.user) + "/" + encodeURIComponent(acc.pass) + "/" + id + "." + resolveLiveFormat(acc, format);
}

function vodSource(item) {
  item = item || {};
  var info = item.info || {};
  var movie = item.movie_data || item.movieData || {};
  var streamId = Number(item.stream_id || movie.stream_id || info.stream_id || item.id || 0);
  var extension = String(item.container_extension || movie.container_extension || info.container_extension || "mp4").replace(/^\./, "");
  var direct = String(item.direct_source || movie.direct_source || info.direct_source || "").trim();
  return { streamId: streamId, extension: extension, directSource: direct };
}

function buildVodUrl(account, item) {
  var source = vodSource(item);
  if (source.directSource) return source.directSource;
  var acc = account && account.base ? account : normalize(account);
  if (!source.streamId) return "";
  return acc.base + "/movie/" + encodeURIComponent(acc.user) + "/" + encodeURIComponent(acc.pass) + "/" + source.streamId + "." + source.extension;
}

function buildEpisodeUrl(account, episode) {
  var acc = account && account.base ? account : normalize(account);
  episode = episode || {};
  var id = Number(episode.id || episode.episode_id || 0);
  if (!id) return "";
  var extension = String(episode.container_extension || episode.containerExtension || "mp4").replace(/^\./, "");
  return acc.base + "/series/" + encodeURIComponent(acc.user) + "/" + encodeURIComponent(acc.pass) + "/" + id + "." + extension;
}

function pad2(value) {
  value = String(value);
  return value.length < 2 ? "0" + value : value;
}

/* Xtream interpreta el inicio en la zona horaria del panel. */
function formatCatchupStart(value, timezone) {
  if (typeof value === "string" && value) return value;
  var date = value instanceof Date ? value : new Date(Number(value) * 1000);
  if (!date || isNaN(date.getTime())) return "";
  var parts = null;
  if (timezone) {
    try {
      var format = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
      var map = {};
      format.formatToParts(date).forEach(function (part) { map[part.type] = part.value; });
      parts = [map.year, map.month, map.day, map.hour === "24" ? "00" : map.hour, map.minute];
    } catch (e) {
      parts = null;
    }
  }
  if (!parts) {
    parts = [date.getFullYear(), pad2(date.getMonth() + 1), pad2(date.getDate()), pad2(date.getHours()), pad2(date.getMinutes())];
  }
  return parts[0] + "-" + parts[1] + "-" + parts[2] + ":" + parts[3] + "-" + parts[4];
}

function buildCatchupUrl(account, streamId, start, stop, options) {
  var acc = account && account.base ? account : normalize(account);
  options = options || {};
  var id = Number(streamId);
  if (!id) return "";
  var extension = String(options.extension || "ts").replace(/^\./, "");
  var startText = formatCatchupStart(start, options.timezone || acc.timezone);
  if (!startText) return "";
  var duration = 0;
  if (typeof start === "number" && typeof stop === "number" && stop > start) {
    duration = Math.max(1, Math.round((stop - start) / 60));
  } else {
    duration = Math.max(1, Number(options.duration) || 60);
  }
  if (String(options.scheme || "legacy") === "rest") {
    return acc.base + "/timeshift/" + encodeURIComponent(acc.user) + "/" + encodeURIComponent(acc.pass) + "/" + duration + "/" + startText + "/" + id + "." + extension;
  }
  var params = [
    "username=" + encodeURIComponent(acc.user),
    "password=" + encodeURIComponent(acc.pass),
    "stream=" + id,
    "start=" + encodeURIComponent(startText),
    "duration=" + duration
  ];
  if (options.extension) params.push("extension=" + encodeURIComponent(extension));
  return acc.base + "/streaming/timeshift.php?" + params.join("&");
}

function buildUrl(account, options) {
  options = options || {};
  var type = String(options.type || "live").toLowerCase();
  if (type === "movie" || type === "vod") return buildVodUrl(account, options.item || options);
  if (type === "series" || type === "episode") return buildEpisodeUrl(account, options.item || options);
  if (type === "catchup") return buildCatchupUrl(account, options.id, options.start, options.stop, options);
  return buildLiveUrl(account, options.id || options.streamId, options.format);
}

function playbackHeaders(account) {
  var acc = normalize(account);
  return {
    userAgent: acc.userAgent || "",
    referrer: acc.referrer || "",
    origin: acc.origin || ""
  };
}

/* ------------------------------------------------------------------ */
/* Catálogos                                                           */
/* ------------------------------------------------------------------ */

function categoryMap(categories) {
  var map = {};
  if (Array.isArray(categories)) {
    for (var i = 0; i < categories.length; i++) {
      var c = categories[i] || {};
      var id = c.category_id !== undefined ? c.category_id : c.id;
      var name = c.category_name !== undefined ? c.category_name : c.name;
      if (id !== undefined && id !== null) map[String(id)] = String(name || "IPTV");
    }
  }
  return map;
}

function normalizeCategory(c) {
  c = c || {};
  return {
    id: String(c.category_id),
    name: String(c.category_name || "IPTV"),
    parentId: String(c.parent_id == null ? "" : c.parent_id)
  };
}

function fetchCategories(acc, action, cb) {
  api(acc, { action: action }, function (err, data) {
    if (err) return cb(null, []);
    cb(null, Array.isArray(data) ? data.map(normalizeCategory) : []);
  });
}

function liveChannels(acc, streams, categories) {
  var catNames = categoryMap(categories);
  var channels = [];
  var seen = {};
  for (var i = 0; i < streams.length; i++) {
    var s = streams[i] || {};
    if (!s.stream_id) continue;
    var id = String(s.stream_id);
    if (seen[id]) continue;
    seen[id] = true;
    channels.push({
      id: "xt_" + id,
      xtreamId: Number(id),
      name: String(s.name || ("Canal " + id)),
      logo: String(s.stream_icon || ""),
      group: catNames[String(s.category_id)] || "IPTV",
      categoryId: String(s.category_id == null ? "" : s.category_id),
      channelCode: "xt_" + id,
      streamUrl: buildLiveUrl(acc, id),
      epgChannelId: String(s.epg_channel_id || ""),
      tvArchive: Number(s.tv_archive) ? 1 : 0,
      tvArchiveDuration: Number(s.tv_archive_duration) || 0,
      directSource: String(s.direct_source || ""),
      show: String(s.show || s.now_show_txt || ""),
      nextShow: String(s.next_show || ""),
      now: String(s.show || s.now_show_txt || ""),
      next: String(s.next_show || ""),
      xtream: { server: acc.base, port: acc.port, user: acc.user, pass: acc.pass, timezone: acc.timezone || "" },
      index: Number(s.num) || i + 1
    });
  }
  return channels;
}

function getLive(account, cb) {
  withAuth(account, cb, function (acc, userInfo, info) {
    var pending = 2;
    var categories = null;
    var streams = null;
    var firstError = null;
    function done() {
      if (--pending > 0) return;
      if (firstError) return cb(firstError);
      var rawCategories = categories || [];
      var blocked = curation.blockedCategoryIds(rawCategories);
      var allowedCategories = curation.filterCategories(rawCategories);
      var channels = liveChannels(acc, streams || [], rawCategories).filter(function (channel) {
        if (blocked[String(channel.categoryId)]) return false;
        return !curation.isBlockedTitle(channel.name);
      });
      if (!channels.length) return cb(new Error("La cuenta IPTV no tiene canales en vivo"));
      try { var _iptv = require("./iptv-manager"); channels = _iptv.apply(channels); } catch (_) {}
      cb(null, {
        account: { server: acc.base, user: acc.user, country: acc.country, formats: acc.outputFormats },
        categories: allowedCategories,
        channels: channels
      });
    }
    fetchCategories(acc, "get_live_categories", function (err, data) { categories = data; if (err && !firstError) firstError = err; done(); });
    api(acc, { action: "get_live_streams" }, function (err, data) {
      if (err && !firstError) firstError = err;
      streams = Array.isArray(data) ? data : [];
      done();
    });
  });
}

function getChannels(account, cb) {
  getLive(account, function (err, data) {
    if (err) return cb(err);
    cb(null, { channels: data.channels, account: data.account });
  });
}

function normalizeVodStream(acc, s) {
  s = s || {};
  var id = Number(s.stream_id || 0);
  if (!id) return null;
  return {
    id: id,
    xtreamId: id,
    name: String(s.name || ("Película " + id)),
    poster: String(s.stream_icon || ""),
    rating: String(s.rating == null ? "" : s.rating),
    releaseDate: String(s.release || s.releaseDate || ""),
    added: String(s.added || ""),
    categoryId: String(s.category_id == null ? "" : s.category_id),
    containerExtension: String(s.container_extension || ""),
    streamUrl: buildVodUrl(acc, s),
    type: "movie"
  };
}

function getVodCatalog(account, cb) {
  withAuth(account, cb, function (acc) {
    var pending = 2;
    var categories = null;
    var streams = null;
    var firstError = null;
    function done() {
      if (--pending > 0) return;
      if (firstError) return cb(firstError);
      var rawCategories = categories || [];
      var blocked = curation.blockedCategoryIds(rawCategories);
      var allowedCategories = curation.filterCategories(rawCategories);
      var catNames = categoryMap(allowedCategories);
      var items = [];
      (streams || []).forEach(function (s) {
        var item = normalizeVodStream(acc, s);
        if (!item) return;
        if (blocked[item.categoryId]) return;
        if (curation.isBlockedTitle(item.name)) return;
        item.category = catNames[item.categoryId] || "Películas";
        items.push(item);
      });
      cb(null, { categories: allowedCategories, items: items, account: { server: acc.base, user: acc.user } });
    }
    fetchCategories(acc, "get_vod_categories", function (err, data) { categories = data; if (err) firstError = err; done(); });
    api(acc, { action: "get_vod_streams" }, function (err, data) {
      if (err) firstError = err;
      streams = Array.isArray(data) ? data : [];
      done();
    });
  });
}

function normalizeSeries(acc, s) {
  s = s || {};
  var id = Number(s.series_id || 0);
  if (!id) return null;
  return {
    id: id,
    xtreamId: id,
    name: String(s.name || ("Serie " + id)),
    poster: String(s.cover || ""),
    plot: String(s.plot || ""),
    cast: String(s.cast || ""),
    director: String(s.director || ""),
    genre: String(s.genre || ""),
    rating: String(s.rating == null ? "" : s.rating),
    releaseDate: String(s.releaseDate || s.release_date || ""),
    categoryId: String(s.category_id == null ? "" : s.category_id),
    backdrop: String(s.backdrop_path || ""),
    type: "series"
  };
}

function getSeriesCatalog(account, cb) {
  withAuth(account, cb, function (acc) {
    var pending = 2;
    var categories = null;
    var series = null;
    var firstError = null;
    function done() {
      if (--pending > 0) return;
      if (firstError) return cb(firstError);
      var rawCategories = categories || [];
      var blocked = curation.blockedCategoryIds(rawCategories);
      var allowedCategories = curation.filterCategories(rawCategories);
      var catNames = categoryMap(allowedCategories);
      var items = [];
      (series || []).forEach(function (s) {
        var item = normalizeSeries(acc, s);
        if (!item) return;
        if (blocked[item.categoryId]) return;
        if (curation.isBlockedTitle(item.name)) return;
        item.category = catNames[item.categoryId] || "Series";
        items.push(item);
      });
      cb(null, { categories: allowedCategories, items: items, account: { server: acc.base, user: acc.user } });
    }
    fetchCategories(acc, "get_series_categories", function (err, data) { categories = data; if (err) firstError = err; done(); });
    api(acc, { action: "get_series" }, function (err, data) {
      if (err) firstError = err;
      series = Array.isArray(data) ? data : [];
      done();
    });
  });
}

function getVodInfo(account, vodId, cb) {
  withAuth(account, cb, function (acc) {
    api(acc, { action: "get_vod_info", vod_id: vodId }, function (err, data) {
      if (err) return cb(err);
      if (!data || !data.info) return cb(new Error("La película no tiene ficha en el servidor IPTV"));
      var info = data.info || {};
      var movie = data.movie_data || {};
      var item = {
        id: Number(movie.stream_id || vodId),
        name: String(info.name || info.o_name || movie.name || ""),
        plot: String(info.plot || info.description || ""),
        poster: String(info.movie_image || info.cover_big || ""),
        backdrop: String(info.backdrop_path || movie.backdrop || ""),
        genre: String(info.genre || ""),
        cast: String(info.cast || info.actors || ""),
        director: String(info.director || ""),
        releaseDate: String(info.releasedate || info.releaseDate || ""),
        duration: String(info.duration || ""),
        rating: String(info.rating == null ? "" : info.rating),
        tmdbId: String(info.tmdb_id || ""),
        youtubeTrailer: String(info.youtube_trailer || ""),
        containerExtension: String(movie.container_extension || info.container_extension || ""),
        directSource: String(movie.direct_source || info.direct_source || ""),
        streamId: Number(movie.stream_id || vodId),
        movieData: movie,
        info: info
      };
      item.streamUrl = buildVodUrl(acc, item);
      cb(null, item);
    });
  });
}

function getSeriesInfo(account, seriesId, cb) {
  withAuth(account, cb, function (acc) {
    api(acc, { action: "get_series_info", series_id: seriesId }, function (err, data) {
      if (err) return cb(err);
      if (!data) return cb(new Error("La serie no tiene ficha en el servidor IPTV"));
      var info = data.info || {};
      var rawEpisodes = data.episodes || {};
      var seasons = [];
      var seasonKeys = Object.keys(rawEpisodes);
      seasonKeys.sort(function (a, b) { return (Number(a) || 0) - (Number(b) || 0); });
      seasonKeys.forEach(function (key) {
        var list = Array.isArray(rawEpisodes[key]) ? rawEpisodes[key] : [];
        var episodes = list.map(function (ep) {
          ep = ep || {};
          return {
            id: Number(ep.id || 0),
            title: String(ep.title || ("Episodio " + (ep.episode_num || ""))),
            episodeNumber: String(ep.episode_num == null ? "" : ep.episode_num),
            season: String(ep.season == null ? key : ep.season),
            plot: String(ep.overview || ep.plot || ""),
            duration: String(ep.info && ep.info.duration || ep.duration || ""),
            poster: String(ep.info && ep.info.movie_image || ""),
            containerExtension: String(ep.container_extension || "mp4"),
            streamUrl: buildEpisodeUrl(acc, ep)
          };
        });
        seasons.push({ season: Number(key) || key, episodes: episodes });
      });
      cb(null, {
        id: Number(seriesId),
        name: String(info.name || ("Serie " + seriesId)),
        plot: String(info.plot || ""),
        cast: String(info.cast || ""),
        director: String(info.director || ""),
        genre: String(info.genre || ""),
        releaseDate: String(info.releaseDate || info.release_date || ""),
        poster: String(info.cover || ""),
        backdrop: String(info.backdrop_path || ""),
        rating: String(info.rating == null ? "" : info.rating),
        seasons: seasons
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* EPG                                                                 */
/* ------------------------------------------------------------------ */

function decodeMaybeBase64(value) {
  var text = String(value == null ? "" : value);
  if (!text || !/^[A-Za-z0-9+/=\s]+$/.test(text) || text.length % 4 !== 0) return text;
  try {
    var decoded = Buffer.from(text, "base64").toString("utf8");
    return /^[\s\S]*$/.test(decoded) && decoded.replace(/\uFFFD/g, "").length > 0 ? decoded : text;
  } catch (e) {
    return text;
  }
}

function normalizeEpgItems(data) {
  var list = [];
  if (!data) return list;
  if (Array.isArray(data)) list = data;
  else if (Array.isArray(data.epg_listings)) list = data.epg_listings;
  else if (data.epg_listings) list = [data.epg_listings];
  return list.map(function (item) {
    item = item || {};
    return {
      id: String(item.id || ""),
      title: decodeMaybeBase64(item.title),
      description: decodeMaybeBase64(item.description || item.desc),
      start: String(item.start || ""),
      end: String(item.end || ""),
      startTimestamp: Number(item.start_timestamp) || 0,
      endTimestamp: Number(item.stop_timestamp || item.end_timestamp) || 0,
      channelId: String(item.channel_id || "")
    };
  });
}

function getShortEpg(account, streamId, limit, cb) {
  if (typeof limit === "function") { cb = limit; limit = 10; }
  withAuth(account, cb, function (acc) {
    api(acc, { action: "get_short_epg", stream_id: streamId, limit: limit || 10 }, function (err, data) {
      if (err) return cb(err);
      cb(null, normalizeEpgItems(data));
    });
  });
}

function getFullEpg(account, streamId, cb) {
  withAuth(account, cb, function (acc) {
    api(acc, { action: "get_simple_data_table", stream_id: streamId }, function (err, data) {
      var unsupported = err && (err.status === 404 || err.status === 405 || err.status === 501);
      if (!err && data) {
        var items = normalizeEpgItems(data);
        if (items.length) return cb(null, items);
      }
      api(acc, { action: "get_simple_date_table", stream_id: streamId }, function (err2, data2) {
        if (err2) return cb(unsupported ? err2 : (err || err2));
        cb(null, normalizeEpgItems(data2));
      });
    });
  });
}

function getXmltv(account, cb) {
  var acc = requireAccount(account, cb);
  if (!acc) return;
  var url = acc.base + "/xmltv.php?username=" + encodeURIComponent(acc.user) + "&password=" + encodeURIComponent(acc.pass);
  requestText(url, { headers: requestHeaders(acc, "application/xml, text/xml, */*"), timeout: 60000 }, cb);
}

module.exports = {
  normalize: normalize,
  test: test,
  getAccountInfo: getAccountInfo,
  getChannels: getChannels,
  getLive: getLive,
  getVodCatalog: getVodCatalog,
  getSeriesCatalog: getSeriesCatalog,
  getVodInfo: getVodInfo,
  getSeriesInfo: getSeriesInfo,
  getShortEpg: getShortEpg,
  getFullEpg: getFullEpg,
  getXmltv: getXmltv,
  buildUrl: buildUrl,
  buildLiveUrl: buildLiveUrl,
  buildVodUrl: buildVodUrl,
  buildEpisodeUrl: buildEpisodeUrl,
  buildCatchupUrl: buildCatchupUrl,
  playbackHeaders: playbackHeaders,
  formatCatchupStart: formatCatchupStart
};
