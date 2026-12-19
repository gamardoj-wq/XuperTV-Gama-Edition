"use strict";
/*
 * Lista de exclusión de títulos del catálogo.
 *
 * Se aplica a las respuestas del portal, a LaMovie/MovieZone y al catálogo
 * canónico. Por defecto oculta las variantes de «La hija del Mariachi»; el
 * usuario puede añadir más patrones (expresiones regulares) en
 * %APPDATA%\Super TV\content-blocklist.json como array de cadenas.
 */
var fs = require("fs");
var path = require("path");
var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var FILE = path.join(DATA_DIR, "content-blocklist.json");
var DEFAULTS = ["^la hija del mariachi\\b", "^hija del mariachi\\b"];
var cache = { at: 0, list: null };

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function loadPatterns() {
  if (cache.list && Date.now() - cache.at < 300000) return cache.list;
  var raw = DEFAULTS.slice();
  try {
    var extra = JSON.parse(fs.readFileSync(FILE, "utf8"));
    if (Array.isArray(extra)) raw = raw.concat(extra.map(String));
  } catch (e) {}
  var list = [];
  raw.forEach(function (pattern) {
    try { list.push(new RegExp(pattern, "i")); } catch (e) {}
  });
  cache = { at: Date.now(), list: list };
  return list;
}
function isBlockedTitle(title) {
  var text = normalize(title);
  if (!text) return false;
  var list = loadPatterns();
  for (var i = 0; i < list.length; i++) {
    if (list[i].test(text)) return true;
  }
  return false;
}
function filterItems(items, titleKey) {
  if (!Array.isArray(items)) return items;
  return items.filter(function (item) {
    var title = item && (typeof titleKey === "function" ? titleKey(item) : item[titleKey || "title"]);
    return !isBlockedTitle(title);
  });
}

module.exports = {
  isBlockedTitle: isBlockedTitle,
  filterItems: filterItems
};
