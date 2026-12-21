"use strict";

/*
 * Gestor local de canales IPTV.
 * - Permite editar (nombre, categoría, logo, URL), ocultar o eliminar canales.
 * - Nunca modifica la lista original ni el catálogo del portal: los cambios se
 *   guardan como "overrides" en <userData>/iptv-overrides.json y se aplican al
 *   servir los canales.
 * - Ocultar y eliminar son reversibles desde la pestaña de ocultos/eliminados.
 */

var fs = require("fs");
var path = require("path");
var crypto = require("crypto");

var FILE = path.join(process.env.XUPER_USERDATA_DIR || process.cwd(), "iptv-overrides.json");
var MAX_ENTRIES = 5000;
var state = null;

function emptyState() {
  return { version: 1, channels: {} };
}

function load() {
  if (state) return state;
  try {
    var raw = JSON.parse(fs.readFileSync(FILE, "utf8"));
    if (raw && raw.channels && typeof raw.channels === "object") state = raw;
  } catch (_) {}
  if (!state) state = emptyState();
  return state;
}

function save() {
  var tmp = FILE + ".tmp";
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tmp, FILE);
  } catch (_) {}
}

function keyOf(channel) {
  /* Las cuentas Xtream reutilizan ids de canal entre servidores distintos:
     el servidor forma parte de la identidad. */
  var prefix = channel && channel.xtream && channel.xtream.server ? String(channel.xtream.server) + "|" : "";
  var identity = String(channel && (channel.channelCode || channel.id || channel.streamUrl) || "");
  if (!identity || !String(channel && (channel.channelCode || channel.id || channel.streamUrl) || "")) {
    identity = String(channel && channel.source || "") + "|" +
      String(channel && channel.name || "") + "|" +
      String(channel && (channel.channelNumber || channel.index) || "");
  }
  return crypto.createHash("sha1").update(prefix + identity).digest("hex").slice(0, 16);
}

function snapshotOf(channel) {
  return {
    name: String(channel && channel.name || ""),
    category: String(channel && channel.category || ""),
    logo: String(channel && channel.logo || ""),
    streamUrl: String(channel && channel.streamUrl || ""),
    channelCode: String(channel && channel.channelCode || ""),
    source: String(channel && channel.source || "")
  };
}

function entryFor(key) {
  return load().channels[key] || null;
}

function merged(channel, entry) {
  var out = Object.assign({}, channel);
  if (entry && entry.patch) {
    if (entry.patch.name) out.name = entry.patch.name;
    if (entry.patch.category) out.category = entry.patch.category;
    if (entry.patch.logo) out.logo = entry.patch.logo;
    if (entry.patch.streamUrl) out.streamUrl = entry.patch.streamUrl;
  }
  return out;
}

/* Canales con su estado de override, para el gestor. */
function decorate(list) {
  return (list || []).map(function (channel) {
    var key = keyOf(channel);
    var entry = entryFor(key);
    var out = merged(channel, entry);
    out._key = key;
    out._ov = {
      edited: !!(entry && entry.patch && Object.keys(entry.patch).length),
      hidden: !!(entry && entry.hidden),
      deleted: !!(entry && entry.deleted)
    };
    return out;
  });
}

/* Canales listos para reproducir: aplica ediciones y quita ocultos/eliminados. */
function apply(list) {
  var out = [];
  (list || []).forEach(function (channel) {
    var entry = entryFor(keyOf(channel));
    if (entry && (entry.hidden || entry.deleted)) return;
    out.push(merged(channel, entry));
  });
  return out;
}

function hiddenList() {
  var st = load();
  return Object.keys(st.channels).map(function (key) {
    var entry = st.channels[key];
    if (!entry || (!entry.hidden && !entry.deleted)) return null;
    return Object.assign({ _key: key, _ov: { hidden: !!entry.hidden, deleted: !!entry.deleted, edited: false } }, entry.snapshot || {}, { at: entry.at || 0 });
  }).filter(Boolean).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
}

function touch(key, snapshot, mutate) {
  var st = load();
  var entry = st.channels[key] || { at: 0, patch: {} };
  if (snapshot && !entry.snapshot) entry.snapshot = snapshot;
  mutate(entry);
  entry.at = Date.now();
  st.channels[key] = entry;
  var keys = Object.keys(st.channels);
  if (keys.length > MAX_ENTRIES) {
    keys.sort(function (a, b) { return (st.channels[a].at || 0) - (st.channels[b].at || 0); });
    while (keys.length > MAX_ENTRIES) delete st.channels[keys.shift()];
  }
  save();
  return entry;
}

function update(key, patch, snapshot) {
  patch = patch || {};
  var clean = {};
  ["name", "category", "logo", "streamUrl"].forEach(function (field) {
    if (patch[field] !== undefined && patch[field] !== null) clean[field] = String(patch[field]).slice(0, 2000);
  });
  return touch(key, snapshot, function (entry) {
    entry.patch = Object.assign({}, entry.patch || {}, clean);
    entry.hidden = false;
    entry.deleted = false;
    if (!Object.keys(entry.patch).length) delete entry.patch;
  });
}

function hide(key, snapshot) {
  return touch(key, snapshot, function (entry) { entry.hidden = true; entry.deleted = false; });
}

function remove(key, snapshot) {
  return touch(key, snapshot, function (entry) { entry.deleted = true; entry.hidden = false; });
}

function restore(key) {
  var st = load();
  if (!st.channels[key]) return null;
  delete st.channels[key];
  save();
  return { key: key, restored: true };
}

function stats() {
  var st = load();
  var out = { total: 0, hidden: 0, deleted: 0, edited: 0 };
  Object.keys(st.channels).forEach(function (key) {
    var entry = st.channels[key];
    out.total++;
    if (entry.hidden) out.hidden++;
    if (entry.deleted) out.deleted++;
    if (entry.patch && Object.keys(entry.patch).length) out.edited++;
  });
  return out;
}

module.exports = {
  keyOf: keyOf,
  snapshotOf: snapshotOf,
  decorate: decorate,
  apply: apply,
  hiddenList: hiddenList,
  update: update,
  hide: hide,
  remove: remove,
  restore: restore,
  stats: stats,
  file: FILE
};
