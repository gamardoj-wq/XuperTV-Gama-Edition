"use strict";

/*
 * Temas estacionales y filas destacadas para XuperTV.
 * - Lee temas de <userData>/themes (prioridad) y de service/themes (incluidos).
 * - El tema activo se decide por fecha, salvo override (?theme= / payload.theme).
 * - Las filas estacionales referencian ids reales del catálogo del portal; el
 *   cliente las reubica al frente sin borrar nada.
 */

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var DATA_DIR = process.env.XUPER_USERDATA_DIR || process.cwd();
var USER_THEMES = path.join(DATA_DIR, "themes");
var BUNDLED_THEMES = path.join(__dirname, "themes");
var PORTAL_FILE = path.join(__dirname, "..", "ui", "data", "portal.js");
var SELECTION_FILE = path.join(DATA_DIR, "theme-selection.json");
var THEMES_TTL = 60 * 1000;
var PORTAL_TTL = 5 * 60 * 1000;

var themeCache = { at: 0, themes: null };
var portalCache = { at: 0, ids: null };

function readThemes() {
  if (themeCache.themes && Date.now() - themeCache.at < THEMES_TTL) return themeCache.themes;
  var themes = {};
  [BUNDLED_THEMES, USER_THEMES].forEach(function (dir) {
    var files = [];
    try { files = fs.readdirSync(dir); } catch (e) { return; }
    files.filter(function (file) { return /\.json$/i.test(file); }).forEach(function (file) {
      try {
        var theme = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
        if (theme && theme.themeId) themes[theme.themeId] = theme;
      } catch (e) {}
    });
  });
  themeCache = { at: Date.now(), themes: themes };
  return themes;
}

function parseNow(value) {
  if (!value) return new Date();
  var date = new Date(value);
  return isNaN(date.getTime()) ? new Date() : date;
}

function activeTheme(themes, now, override) {
  if (override && themes[override] && themes[override].enabled) return themes[override];
  var best = null;
  Object.keys(themes).forEach(function (id) {
    var theme = themes[id];
    if (!theme.enabled || theme.themeId === "default") return;
    var from = Date.parse(theme.activeFrom);
    var until = Date.parse(theme.activeUntil);
    if (now >= from && now <= until && (!best || from > Date.parse(best.activeFrom))) best = theme;
  });
  return best || themes.default || themes[Object.keys(themes)[0]] || null;
}

function publicTheme(theme) {
  if (!theme) return null;
  var copy = JSON.parse(JSON.stringify(theme));
  delete copy.seasonalRails;
  return copy;
}

/* Selección manual persistente: theme-selection.json = {"themeId":"default"}.
   Si existe, manda sobre la fecha (útil para desactivar un tema estacional). */
function selectedTheme() {
  try {
    var data = JSON.parse(fs.readFileSync(SELECTION_FILE, "utf8"));
    return data && data.themeId ? String(data.themeId) : "";
  } catch (e) {
    return "";
  }
}

function getAppConfig(options) {
  options = options || {};
  var themes = readThemes();
  var now = parseNow(options.now);
  var theme = activeTheme(themes, now, options.theme || selectedTheme());
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    serverTime: now.toISOString(),
    features: { seasonalRails: true, dynamicCatalog: true, particles: true, lottie: false },
    theme: publicTheme(theme)
  };
}

function readPortalIds() {
  if (portalCache.ids && Date.now() - portalCache.at < PORTAL_TTL) return portalCache.ids;
  var ids = {};
  try {
    var text = fs.readFileSync(PORTAL_FILE, "utf8");
    var sandbox = { window: {}, document: { createElement: function () { return {}; } } };
    vm.runInNewContext(text, sandbox, { filename: PORTAL_FILE, timeout: 5000 });
    var items = sandbox.window.XUPERTV_PORTAL && sandbox.window.XUPERTV_PORTAL.items || [];
    items.forEach(function (item) { if (item && item.id) ids[String(item.id)] = true; });
  } catch (e) {}
  portalCache = { at: Date.now(), ids: ids };
  return ids;
}

function getCatalogHome(options) {
  options = options || {};
  var themes = readThemes();
  var now = parseNow(options.now);
  var theme = activeTheme(themes, now, options.theme || selectedTheme());
  if (!theme) return { schemaVersion: 1, themeId: null, seasonalRails: [] };
  var ids = readPortalIds();
  var rails = (theme.seasonalRails || [])
    .filter(function (rail) { return now >= Date.parse(rail.activeFrom) && now <= Date.parse(rail.activeUntil); })
    .sort(function (a, b) { return (a.priority || 0) - (b.priority || 0); })
    .map(function (rail) {
      return {
        id: rail.id,
        title: rail.title,
        cardType: rail.cardType || "poster_vertical",
        priority: rail.priority || 100,
        badge: rail.badge || null,
        items: (rail.itemIds || []).filter(function (id) { return ids[String(id)]; }).map(function (id) { return { id: String(id) }; })
      };
    })
    .filter(function (rail) { return rail.items.length > 0; });
  return { schemaVersion: 1, themeId: theme.themeId, generatedAt: new Date().toISOString(), seasonalRails: rails };
}

module.exports = {
  getAppConfig: getAppConfig,
  getCatalogHome: getCatalogHome,
  readThemes: readThemes,
  activeTheme: activeTheme
};
