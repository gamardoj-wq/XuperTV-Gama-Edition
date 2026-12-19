"use strict";

/*
 * FreeTV (freetv.com) para Xuper TV.
 *
 * - Usa la API pública OTT de FreeTV (api-ott.freetv.com) con las cabeceras
 *   que envía su propia web (ottera-referrer / ottera-cs-auth).
 * - getconfiguration devuelve las secciones (Películas, Series, países…).
 * - Cada sección trae filas; cada fila es un endpoint con parámetros
 *   (normalmente getreferencedobjects sobre una colección).
 * - El contenido de vídeo está protegido con DRM (Widevine/PlayReady,
 *   proveedor Kaltura), por lo que la app no puede reproducirlo: el catálogo
 *   se muestra y la reproducción se abre en el navegador del sistema.
 */

var https = require("https");
var urlmod = require("url");

var API_HOST = "https://api-ott.freetv.com";
var SITE_HOST = "https://www.freetv.com";
var CS_AUTH = "2Ecto78sUJlGg89jCgaz9F0fOWZ";
var BASE_PARAMS = {
  version: "15.0",
  device_type: "desktop",
  platform: "web",
  partner: "internal",
  language: "es",
  connection: "wifi"
};
var CONFIG_MS = 30 * 60 * 1000;
var SECTION_MS = 10 * 60 * 1000;
var configCache = { at: 0, data: null };
var sectionCache = {};

function requestJson(target, cb) {
  var done = false;
  function finish(err, data) {
    if (done) return;
    done = true;
    cb(err, data);
  }
  var u = urlmod.parse(target);
  var req = https.request({
    hostname: u.hostname,
    path: u.path,
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json, text/javascript, */*; q=0.01",
      "Accept-Language": "es-ES,es;q=0.9",
      "Accept-Encoding": "identity",
      "ottera-referrer": "freetv.com",
      "ottera-cs-auth": CS_AUTH
    }
  }, function (res) {
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var body = Buffer.concat(chunks).toString("utf8");
      if (res.statusCode !== 200) return finish(new Error("FreeTV respondió HTTP " + res.statusCode));
      var data;
      try { data = JSON.parse(body); } catch (e) { return finish(new Error("FreeTV devolvió datos no válidos")); }
      finish(null, data);
    });
  });
  req.on("error", finish);
  req.setTimeout(25000, function () {
    try { req.destroy(); } catch (e) {}
    finish(new Error("tiempo agotado conectando con FreeTV"));
  });
  req.end();
}

function api(action, params, cb) {
  var all = {};
  var k;
  for (k in BASE_PARAMS) if (Object.prototype.hasOwnProperty.call(BASE_PARAMS, k)) all[k] = BASE_PARAMS[k];
  if (params) for (k in params) if (Object.prototype.hasOwnProperty.call(params, k)) all[k] = params[k];
  all.timestamp = Math.floor(Date.now() / 1000);
  requestJson(API_HOST + "/" + action + "?" + require("querystring").stringify(all), cb);
}

function getConfig(cb) {
  if (configCache.data && Date.now() - configCache.at < CONFIG_MS) {
    return setTimeout(function () { cb(null, configCache.data); }, 0);
  }
  api("getconfiguration", {}, function (err, data) {
    if (err) return cb(err);
    configCache = { at: Date.now(), data: data };
    cb(null, data);
  });
}

function absoluteUrl(u) {
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return SITE_HOST + (u.charAt(0) === "/" ? "" : "/") + u;
}

function mapObject(o) {
  if (!o || !o.id) return null;
  var poster = o.thumbnail_url || o.thumb_poster_alt || o.thumb_poster_gn || "";
  var wide = o.widescreen_thumbnail_url || o.thumb_widescreen_alt || poster;
  return {
    id: String(o.id),
    name: String(o.name || o.title || ""),
    type: String(o.type || ""),
    videoType: String(o.video_type || ""),
    url: absoluteUrl(o.url || ""),
    poster: poster,
    wide: wide,
    year: String(o.year || ""),
    description: String(o.short_description || ""),
    drm: String(o.drm || "") === "true"
  };
}

function loadRows(rows, cb) {
  var results = new Array(rows.length);
  var pending = rows.length;
  var next = 0;
  var active = 0;
  var maxParallel = 4;
  var failed = 0;
  if (!pending) return cb(null, []);
  function launch() {
    while (active < maxParallel && next < rows.length) {
      (function (idx) {
        var row = rows[idx] || {};
        active++;
        next++;
        if (!row.endpoint) {
          results[idx] = { title: row.title || "", items: [] };
          active--;
          pending--;
          return;
        }
        api(row.endpoint, row.parameters || {}, function (err, data) {
          active--;
          pending--;
          if (err) {
            failed++;
            results[idx] = { title: row.title || "", items: [], error: err.message };
          } else {
            var items = [];
            var seen = {};
            var list = (data && data.objects) || [];
            for (var i = 0; i < list.length; i++) {
              var item = mapObject(list[i]);
              if (!item || !item.name || seen[item.id]) continue;
              seen[item.id] = true;
              items.push(item);
            }
            results[idx] = { title: row.title || "", items: items };
          }
          if (pending === 0) {
            if (!results.some(function (r) { return r && r.items && r.items.length; })) {
              return cb(new Error("FreeTV no devolvió contenido" + (failed ? " (varias filas fallaron)" : "")));
            }
            cb(null, results);
          } else {
            launch();
          }
        });
      })(next);
    }
  }
  launch();
}

function getSection(sectionKey, cb) {
  var key = String(sectionKey || "moviessectionespanol");
  var cached = sectionCache[key];
  if (cached && Date.now() - cached.at < SECTION_MS) {
    return setTimeout(function () { cb(null, cached.data); }, 0);
  }
  getConfig(function (err, config) {
    if (err) return cb(err);
    var sections = (config && config.sections) || [];
    var section = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] && sections[i].section === key) { section = sections[i]; break; }
    }
    if (!section) return cb(new Error("Sección de FreeTV no encontrada: " + key));
    var rows = (section.items || []).slice(0, 12);
    loadRows(rows, function (err2, loaded) {
      if (err2) return cb(err2);
      var out = {
        key: key,
        title: section.title || "FreeTV",
        rows: loaded.filter(function (r) { return r && r.items && r.items.length; })
      };
      sectionCache[key] = { at: Date.now(), data: out };
      cb(null, out);
    });
  });
}

function listSections(cb) {
  getConfig(function (err, config) {
    if (err) return cb(err);
    var out = (config.sections || []).filter(function (s) { return s && s.section; }).map(function (s) {
      return { key: s.section, title: s.title || s.section };
    });
    cb(null, out);
  });
}

module.exports = {
  getSection: getSection,
  listSections: listSections,
  mapObject: mapObject
};
