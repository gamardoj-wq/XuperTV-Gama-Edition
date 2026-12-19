"use strict";

/*
 * Servidor de demostración: configuración remota de temas + catálogo.
 * - GET /api/v1/app-config            (tema activo por fecha o ?theme=)
 * - GET /api/v1/catalog/home          (?category= para filtrar)
 * - GET /api/v1/playback/:id          (resolución bajo demanda)
 * - Estáticos: cliente en /, assets en /assets
 */

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 4100;
const DATA_DIR = path.join(__dirname, "data");
const THEMES_DIR = path.join(DATA_DIR, "themes");
const ASSETS_DIR = path.join(__dirname, "..", "assets");
const CLIENT_DIR = path.join(__dirname, "..", "client");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function loadThemes() {
  const themes = {};
  for (const file of fs.readdirSync(THEMES_DIR)) {
    if (!file.endsWith(".json")) continue;
    const theme = readJson(path.join(THEMES_DIR, file), null);
    if (theme && theme.themeId) themes[theme.themeId] = theme;
  }
  return themes;
}

function publicTheme(theme) {
  const copy = JSON.parse(JSON.stringify(theme));
  delete copy.seasonalRails;
  return copy;
}

function activeTheme(themes, now, override) {
  if (override && themes[override] && themes[override].enabled) return themes[override];
  /* «default» es el respaldo: nunca compite por fecha con un tema especial. */
  let best = null;
  for (const id of Object.keys(themes)) {
    const theme = themes[id];
    if (!theme.enabled || theme.themeId === "default") continue;
    const from = Date.parse(theme.activeFrom);
    const until = Date.parse(theme.activeUntil);
    if (now >= from && now <= until) {
      if (!best || Date.parse(theme.activeFrom) > Date.parse(best.activeFrom)) best = theme;
    }
  }
  return best || themes.default || Object.values(themes)[0];
}

function parseNow(value) {
  if (!value) return new Date();
  const date = new Date(value);
  return isNaN(date.getTime()) ? new Date() : date;
}

app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.get("/api/v1/health", (req, res) => {
  res.json({ ok: true, at: new Date().toISOString(), port: PORT });
});

app.get("/api/v1/app-config", (req, res) => {
  const themes = loadThemes();
  const now = parseNow(req.query.now);
  const theme = activeTheme(themes, now, req.query.theme);
  res.set("Cache-Control", "no-store");
  res.json({
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    serverTime: now.toISOString(),
    features: { seasonalRails: true, dynamicCatalog: true, lottie: true, particles: true },
    theme: publicTheme(theme)
  });
});

app.get("/api/v1/catalog/home", (req, res) => {
  const themes = loadThemes();
  const now = parseNow(req.query.now);
  const theme = activeTheme(themes, now, req.query.theme);
  const catalog = readJson(path.join(DATA_DIR, "catalog.json"), { items: [], categories: [] });
  const byId = new Map((catalog.items || []).map((item) => [item.id, item]));
  const expand = (ids) => (ids || []).map((id) => byId.get(id)).filter(Boolean);

  let categories = (catalog.categories || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((category) => ({
      id: category.id,
      title: category.title,
      cardType: category.cardType,
      order: category.order,
      items: expand(category.itemIds)
    }));

  if (req.query.category) {
    const wanted = String(req.query.category).toLowerCase();
    categories = categories.filter((category) => category.id.toLowerCase() === wanted || category.title.toLowerCase() === wanted);
  }

  const seasonalRails = req.query.category ? [] : (theme.seasonalRails || [])
    .filter((rail) => now >= Date.parse(rail.activeFrom) && now <= Date.parse(rail.activeUntil))
    .sort((a, b) => (a.priority || 0) - (b.priority || 0))
    .map((rail) => ({
      id: rail.id,
      title: rail.title,
      cardType: rail.cardType,
      priority: rail.priority,
      badge: rail.badge || null,
      activeFrom: rail.activeFrom,
      activeUntil: rail.activeUntil,
      items: expand(rail.itemIds)
    }));

  res.set("Cache-Control", "no-store");
  res.json({
    schemaVersion: 1,
    revision: catalog.revision,
    generatedAt: catalog.generatedAt,
    themeId: theme.themeId,
    categories,
    seasonalRails,
    playback: { resolver: "on_demand", endpoint: "/api/v1/playback/{id}" }
  });
});

app.get("/api/v1/playback/:id", (req, res) => {
  const id = decodeURIComponent(req.params.id);
  const sources = readJson(path.join(DATA_DIR, "playback.json"), {});
  const source = sources[id] || {
    protocol: "hls",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    audioTracks: [{ index: 0, lang: "es", label: "Español", default: true }],
    subtitles: [],
    ttlSeconds: 120
  };
  const ttl = Number(source.ttlSeconds) || 300;
  res.set("Cache-Control", "no-store");
  res.json({
    id,
    resolvedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
    protocol: source.protocol,
    url: source.url,
    headers: source.headers || {},
    audioTracks: source.audioTracks || [],
    subtitles: source.subtitles || []
  });
});

app.use("/assets", express.static(ASSETS_DIR, { maxAge: "1h" }));
app.use(express.static(CLIENT_DIR, { maxAge: 0 }));

app.use((req, res) => {
  res.status(404).json({ error: "not_found", path: req.path });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log("Theme demo en http://127.0.0.1:" + PORT);
  console.log("  /api/v1/app-config   (prueba: ?theme=halloween o ?now=2026-12-24T20:00:00Z)");
  console.log("  /api/v1/catalog/home");
  console.log("  /api/v1/playback/movie%3Ademo%3Aestreno-1");
});
