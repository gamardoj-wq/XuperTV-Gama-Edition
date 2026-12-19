"use strict";

/*
 * Catálogo canónico versionado de XuperTV.
 *
 * - Normaliza el catálogo del portal y las fuentes de addons (Xtream y M3U;
 *   Stalker queda fuera) a un modelo canónico con IDs estables.
 * - Aplica overrides de curaduría (catalog-overrides.json).
 * - Publica snapshots inmutables + manifiesto + delta en <userData>/catalog/.
 * - Ofrece búsqueda paginada sobre la revisión publicada.
 *
 * No toca la interfaz existente: es una capa de datos.
 */

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var crypto = require("crypto");
var http = require("http");
var https = require("https");
var urlmod = require("url");
var zlib = require("zlib");
var xtream = require("./xtream");
var curation = require("./xtream-curation");
var blocklist = null;
try { blocklist = require("./content-blocklist"); } catch (e) {}

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var STORE_DIR = path.join(DATA_DIR, "catalog");
var MANIFEST_FILE = path.join(STORE_DIR, "manifest.json");
var OVERRIDES_FILE = path.join(DATA_DIR, "catalog-overrides.json");
var SOURCES_FILE = path.join(DATA_DIR, "catalog-sources.json");
var PORTAL_FILE = path.join(__dirname, "..", "ui", "data", "portal.js");
var SCHEMA_VERSION = 1;
var MANIFEST_TTL = 300;
var KEEP_REVISIONS = 2;

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return fallback;
  }
}

function writeAtomic(file, text) {
  var tmp = file + ".tmp-" + process.pid;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, text, "utf8");
  fs.renameSync(tmp, file);
}

function sha1(text) {
  return crypto.createHash("sha1").update(text).digest("hex");
}

function normalizeText(value) {
  var text = String(value || "").toLowerCase();
  try {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch (e) {
    return text;
  }
}

/* Curación de idiomas también al leer instantáneas antiguas del catálogo:
   las fuentes Xtream indexadas antes del filtro no deben reaparecer en
   las búsquedas con categorías o títulos en idiomas ocultos. */
function isBlockedCatalogItem(item) {
  if (!item) return false;
  if (blocklist && blocklist.isBlockedTitle(item.title)) return true;
  if (!item.source || item.source.kind !== "xtream") return false;
  if (curation.isBlockedTitle(item.title)) return true;
  var tags = Array.isArray(item.tags) ? item.tags : [];
  for (var i = 0; i < tags.length; i++) {
    if (curation.isBlockedCategory(tags[i])) return true;
  }
  return false;
}

function filterCatalogItems(items) {
  if (!Array.isArray(items)) return items;
  return items.filter(function (item) { return !isBlockedCatalogItem(item); });
}

/* ------------------------------------------------------------------ */
/* Fuentes                                                            */
/* ------------------------------------------------------------------ */

function readSources() {
  var data = readJson(SOURCES_FILE, []);
  return Array.isArray(data) ? data : [];
}

function writeSources(sources) {
  try {
    writeAtomic(SOURCES_FILE, JSON.stringify(sources || []));
  } catch (e) {}
}

function fetchText(target, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var parsed = urlmod.parse(target);
  var mod = parsed.protocol === "https:" ? https : http;
  var req = mod.get(target, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Encoding": "gzip" } }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return fetchText(urlmod.resolve(target, res.headers.location), cb, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " al descargar " + (parsed.hostname || "la lista")));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buffer = Buffer.concat(chunks);
      var encoding = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (encoding === "gzip") buffer = zlib.gunzipSync(buffer);
        else if (encoding === "deflate") buffer = zlib.inflateSync(buffer);
      } catch (e) {}
      cb(null, buffer.toString("utf8"));
    });
  });
  req.on("error", cb);
  req.setTimeout(60000, function () {
    try { req.destroy(); } catch (e) {}
    cb(new Error("tiempo agotado descargando la lista"));
  });
}

function parseM3u(text, source) {
  var items = [];
  var extinf = null;
  var lines = String(text || "").split(/\r?\n/);
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) continue;
    if (/^#EXTINF/i.test(line)) { extinf = line; continue; }
    if (line.charAt(0) === "#") continue;
    if (!extinf || !/^https?:\/\//i.test(line)) { extinf = null; continue; }
    var name = extinf.slice(extinf.lastIndexOf(",") + 1).trim();
    var logo = (extinf.match(/tvg-logo="([^"]*)"/i) || [])[1] || "";
    var group = (extinf.match(/group-title="([^"]*)"/i) || [])[1] || "";
    items.push({
      id: "live:m3u:" + source.id + ":" + sha1(line).slice(0, 12),
      type: "live",
      title: name || "Canal",
      group: group,
      tags: group ? [group.toLowerCase()] : [],
      images: { poster: logo, backdrop: "" },
      source: { kind: "m3u", id: source.id, name: source.name },
      playback: { resolver: "direct", url: line },
      updatedAt: ""
    });
    extinf = null;
  }
  return items;
}

function callAsync(fn, arg) {
  return new Promise(function (resolve, reject) {
    fn(arg, function (err, data) {
      if (err) reject(err);
      else resolve(data);
    });
  });
}

async function ingestSource(source) {
  source = source || {};
  if (source.kind === "xtream" && source.xtream) {
    var items = [];
    var vod = await callAsync(xtream.getVodCatalog, source.xtream).catch(function () { return null; });
    if (vod && Array.isArray(vod.items)) {
      vod.items.forEach(function (it) {
        items.push({
          id: "movie:xtream:" + source.id + ":" + it.id,
          type: "movie",
          title: it.name || "",
          year: Number(String(it.releaseDate || "").slice(0, 4)) || null,
          rating: Number(it.rating) || null,
          tags: it.category ? [String(it.category).toLowerCase()] : [],
          images: { poster: it.poster || "", backdrop: "" },
          source: { kind: "xtream", id: source.id, name: source.name },
          playback: { resolver: "xtream", sourceId: source.id, contentId: String(it.id), contentType: "movie" },
          updatedAt: ""
        });
      });
    }
    var series = await callAsync(xtream.getSeriesCatalog, source.xtream).catch(function () { return null; });
    if (series && Array.isArray(series.items)) {
      series.items.forEach(function (it) {
        items.push({
          id: "series:xtream:" + source.id + ":" + it.id,
          type: "series",
          title: it.name || "",
          year: Number(String(it.releaseDate || "").slice(0, 4)) || null,
          rating: Number(it.rating) || null,
          tags: it.category ? [String(it.category).toLowerCase()] : [],
          images: { poster: it.poster || "", backdrop: it.backdrop || "" },
          source: { kind: "xtream", id: source.id, name: source.name },
          playback: { resolver: "xtream", sourceId: source.id, contentId: String(it.id), contentType: "series" },
          updatedAt: ""
        });
      });
    }
    return items;
  }
  if (source.kind === "m3u" && source.url) {
    var text = await new Promise(function (resolve, reject) {
      fetchText(source.url, function (err, body) { if (err) reject(err); else resolve(body); });
    });
    return parseM3u(text, source);
  }
  return [];
}

function ingestSources(sources, cb) {
  var out = [];
  var index = 0;
  function next() {
    if (index >= sources.length) return cb(null, out);
    var source = sources[index++] || {};
    ingestSource(source).then(function (items) {
      out = out.concat(items);
      next();
    }, function () {
      next();
    });
  }
  next();
}

/* ------------------------------------------------------------------ */
/* Catálogo del portal                                                */
/* ------------------------------------------------------------------ */

function readPortal() {
  var text = fs.readFileSync(PORTAL_FILE, "utf8");
  var sandbox = { window: {}, document: { createElement: function () { return {}; } } };
  vm.runInNewContext(text, sandbox, { filename: PORTAL_FILE, timeout: 5000 });
  var data = sandbox.window.XUPERTV_PORTAL;
  if (!data || !Array.isArray(data.items)) throw new Error("portal.js no tiene catálogo");
  return data;
}

function splitTags(value) {
  return String(value || "")
    .split(",")
    .map(function (part) { return part.trim().toLowerCase(); })
    .filter(Boolean);
}

function primaryType(tags, kind) {
  if (tags.indexOf("serie") >= 0) return "series";
  if (tags.indexOf("pelicula") >= 0 || tags.indexOf("película") >= 0) return "movie";
  if (tags.indexOf("anime") >= 0) return "anime";
  if (tags.indexOf("novela") >= 0) return "novel";
  if (/serie/i.test(String(kind || ""))) return "series";
  return "movie";
}

function parseDuration(value) {
  var text = String(value || "");
  if (!text) return 0;
  var parts = text.split(":").map(function (p) { return Number(p) || 0; });
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(text) || 0;
}

function canonicalize(portal) {
  var items = [];
  var seen = {};
  (portal.items || []).forEach(function (raw) {
    raw = raw || {};
    var providerId = String(raw.id || raw.alias || raw.title || "");
    if (!providerId) return;
    var tags = splitTags(raw.category);
    var type = primaryType(tags, raw.kind);
    var id = type + ":portal:" + providerId;
    if (seen[id]) return;
    seen[id] = true;
    items.push({
      id: id,
      type: type,
      title: String(raw.title || raw.name || "").trim(),
      originalTitle: String(raw.alias || "").trim(),
      year: Number(String(raw.year || "").replace(/[^0-9]/g, "")) || null,
      synopsis: String(raw.synopsis || raw.plot || "").trim(),
      durationSeconds: parseDuration(raw.duration),
      rating: raw.score == null ? null : Number(raw.score) || null,
      genres: Array.isArray(raw.genres) ? raw.genres.map(String) : splitTags(raw.genres),
      director: String(raw.director || ""),
      actors: String(raw.actors || ""),
      tags: tags,
      images: {
        poster: String(raw.poster || ""),
        backdrop: String(raw.backdrop || raw.landscape || "")
      },
      source: { kind: "portal", id: "portal", name: "Portal" },
      playback: { resolver: "portal", contentId: providerId, contentType: type },
      updatedAt: portal.generatedAt || ""
    });
  });
  items.sort(function (a, b) { return a.title.localeCompare(b.title, "es"); });
  return items;
}

function applyOverrides(items, overrides) {
  if (!overrides || typeof overrides !== "object") return items;
  var remove = Array.isArray(overrides.remove) ? overrides.remove.map(String) : [];
  var hide = Array.isArray(overrides.hide) ? overrides.hide.map(String) : [];
  var pin = Array.isArray(overrides.pin) ? overrides.pin.map(String) : [];
  var patch = overrides.patch && typeof overrides.patch === "object" ? overrides.patch : {};
  var out = [];
  items.forEach(function (item) {
    if (remove.indexOf(item.id) >= 0) return;
    var next = Object.assign({}, item, patch[item.id] || {});
    if (hide.indexOf(item.id) >= 0) next.hidden = true;
    if (pin.indexOf(item.id) >= 0) next.pinned = true;
    out.push(next);
  });
  if (pin.length) {
    out.sort(function (a, b) {
      var pa = pin.indexOf(a.id) >= 0 ? 0 : 1;
      var pb = pin.indexOf(b.id) >= 0 ? 0 : 1;
      return pa - pb;
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Publicación                                                        */
/* ------------------------------------------------------------------ */

function sourceHash(overrides, sources) {
  var portalHash = sha1(fs.readFileSync(PORTAL_FILE));
  var overridesHash = overrides ? sha1(JSON.stringify(overrides)) : "none";
  var sourceSig = (sources || []).map(function (source) {
    return [
      source.id,
      source.kind,
      source.url || "",
      source.xtream ? (source.xtream.server + "|" + source.xtream.user) : ""
    ].join(":");
  }).sort().join(",");
  return sha1(portalHash + "|" + overridesHash + "|" + sourceSig + "|" + SCHEMA_VERSION).slice(0, 12);
}

function readManifest() {
  return readJson(MANIFEST_FILE, null);
}

function listRevisions() {
  try {
    return fs.readdirSync(STORE_DIR)
      .filter(function (name) { return /^full-.*\.json$/.test(name); })
      .map(function (name) { return name.replace(/^full-/, "").replace(/\.json$/, ""); });
  } catch (e) {
    return [];
  }
}

function diffItems(previous, next) {
  var before = {};
  (previous || []).forEach(function (item) { before[item.id] = item; });
  var after = {};
  next.forEach(function (item) { after[item.id] = item; });
  var added = [];
  var updated = [];
  var removed = [];
  next.forEach(function (item) {
    var old = before[item.id];
    if (!old) added.push(item);
    else if (JSON.stringify(old) !== JSON.stringify(item)) updated.push(item);
  });
  (previous || []).forEach(function (item) {
    if (!after[item.id]) removed.push(item.id);
  });
  return { added: added, updated: updated, removed: removed };
}

function readRevisionItems(revision) {
  if (!revision) return null;
  var data = readJson(path.join(STORE_DIR, "full-" + revision + ".json"), null);
  return data && Array.isArray(data.items) ? data.items : null;
}

function prune() {
  var revisions = listRevisions();
  while (revisions.length > KEEP_REVISIONS) {
    var old = revisions.shift();
    try { fs.unlinkSync(path.join(STORE_DIR, "full-" + old + ".json")); } catch (e) {}
    try { fs.unlinkSync(path.join(STORE_DIR, "delta-" + old + ".json")); } catch (e) {}
  }
}

function rebuild(force, sources, cb) {
  if (typeof force === "function") { cb = force; force = false; sources = null; }
  else if (typeof sources === "function") { cb = sources; sources = null; }
  var done = typeof cb === "function" ? cb : function () {};
  if (Array.isArray(sources)) writeSources(sources);
  var savedSources = Array.isArray(sources) ? sources : readSources();
  var manifest = readManifest();
  var overrides = readJson(OVERRIDES_FILE, null);
  var hash = sourceHash(overrides, savedSources);
  if (!force && manifest && manifest.sourceHash === hash) {
    var same = { manifest: manifest, rebuilt: false };
    done(null, same);
    return same;
  }
  ingestSources(savedSources, function (ingestError, extraItems) {
    if (ingestError) return done(ingestError);
    try {
      var portal = readPortal();
      var items = applyOverrides(canonicalize(portal), overrides).concat(extraItems || []);
      var previousRevision = manifest && manifest.revision;
      var previousItems = readRevisionItems(previousRevision);
      var revision = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14) + "-" + sha1(JSON.stringify(items)).slice(0, 8);
      var sourceCounts = {};
      items.forEach(function (item) {
        var sid = item.source && item.source.id || "unknown";
        sourceCounts[sid] = (sourceCounts[sid] || 0) + 1;
      });
      var sourcesSummary = savedSources.map(function (source) {
        return { id: source.id, kind: source.kind, name: source.name || source.id, items: sourceCounts[source.id] || 0 };
      });
      var full = { schemaVersion: SCHEMA_VERSION, revision: revision, generatedAt: new Date().toISOString(), sources: sourcesSummary, items: items };
      var delta = Object.assign({ schemaVersion: SCHEMA_VERSION, revision: revision, fromRevision: previousItems ? previousRevision : null }, diffItems(previousItems, items));
      var fullText = JSON.stringify(full);
      var deltaText = JSON.stringify(delta);
      /* Si el delta es casi tan grande como el full, no merece la pena
         duplicarlo en disco: el cliente pedirá el full. */
      var writeDelta = deltaText.length <= fullText.length * 0.5;
      writeAtomic(path.join(STORE_DIR, "full-" + revision + ".json"), fullText);
      if (writeDelta) writeAtomic(path.join(STORE_DIR, "delta-" + revision + ".json"), deltaText);
      var nextManifest = {
        schemaVersion: SCHEMA_VERSION,
        revision: revision,
        fromRevision: previousItems ? previousRevision : null,
        generatedAt: full.generatedAt,
        sourceHash: hash,
        ttlSeconds: MANIFEST_TTL,
        full: "full-" + revision + ".json",
        delta: writeDelta ? "delta-" + revision + ".json" : null,
        sources: sourcesSummary,
        counts: {
          total: items.length,
          visible: items.filter(function (item) { return !item.hidden; }).length,
          pinned: items.filter(function (item) { return item.pinned; }).length,
          added: delta.added.length,
          updated: delta.updated.length,
          removed: delta.removed.length
        },
        etag: "W/\"" + revision + "\""
      };
      writeAtomic(MANIFEST_FILE, JSON.stringify(nextManifest, null, 2));
      prune();
      done(null, { manifest: nextManifest, rebuilt: true });
    } catch (error) {
      done(error);
    }
  });
}

function getManifest(cb) {
  var manifest = readManifest();
  if (manifest) return cb(null, manifest);
  rebuild(false, null, function (err, result) {
    if (err) return cb(err);
    cb(null, result.manifest);
  });
}

function getFull(revision, cb) {
  var manifest = readManifest();
  var rev = String(revision || (manifest && manifest.revision) || "");
  var data = readJson(path.join(STORE_DIR, "full-" + rev + ".json"), null);
  if (!data) return cb(new Error("revisión no encontrada: " + rev));
  data.items = filterCatalogItems(data.items || []);
  cb(null, data);
}

function getDelta(fromRevision, cb) {
  var manifest = readManifest();
  if (!manifest) return cb(new Error("catálogo no publicado"));
  if (!fromRevision || !manifest.delta) return getFull(manifest.revision, cb);
  var data = readJson(path.join(STORE_DIR, "delta-" + manifest.revision + ".json"), null);
  if (!data || data.fromRevision !== String(fromRevision)) return getFull(manifest.revision, cb);
  if (Array.isArray(data.added)) data.added = filterCatalogItems(data.added);
  if (Array.isArray(data.updated)) data.updated = filterCatalogItems(data.updated);
  cb(null, data);
}

function search(query, options, cb) {
  options = options || {};
  var manifest = readManifest();
  if (!manifest) return cb(new Error("catálogo no publicado"));
  var data = readJson(path.join(STORE_DIR, "full-" + manifest.revision + ".json"), null);
  if (!data) return cb(new Error("revisión no encontrada"));
  var q = normalizeText(query).trim();
  var type = String(options.type || "");
  var sourceId = String(options.sourceId || "");
  var offset = Math.max(0, Number(options.offset) || 0);
  var limit = Math.min(200, Math.max(1, Number(options.limit) || 50));
  var matches = data.items.filter(function (item) {
    if (item.hidden && !options.includeHidden) return false;
    if (isBlockedCatalogItem(item)) return false;
    if (type && item.type !== type) return false;
    if (sourceId && !(item.source && item.source.id === sourceId)) return false;
    if (q && normalizeText(item.title).indexOf(q) < 0) return false;
    return true;
  });
  cb(null, {
    revision: manifest.revision,
    total: matches.length,
    offset: offset,
    limit: limit,
    items: matches.slice(offset, offset + limit)
  });
}

function stats() {
  var manifest = readManifest();
  return {
    published: !!manifest,
    revision: manifest && manifest.revision,
    counts: manifest && manifest.counts,
    sources: manifest && manifest.sources,
    revisions: listRevisions(),
    storeDir: STORE_DIR
  };
}

module.exports = {
  rebuild: rebuild,
  getManifest: getManifest,
  getFull: getFull,
  getDelta: getDelta,
  search: search,
  stats: stats,
  canonicalize: canonicalize,
  applyOverrides: applyOverrides,
  parseM3u: parseM3u
};
