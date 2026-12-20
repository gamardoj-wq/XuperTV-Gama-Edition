#!/usr/bin/env node
"use strict";
/*
 * Prueba mínima de humo de XuPer TV Gama Edition 2.0.
 * Uso: node tools/smoke.js
 * Requiere la app abierta (API en 127.0.0.1:8915) y lee el token de
 * %APPDATA%\Super TV\api-token.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = Number(process.env.XUPER_SERVICE_PORT || 8915);
const TOKEN_FILE = path.join(process.env.APPDATA || os.homedir(), "Super TV", "api-token");
let TOKEN = "";
try { TOKEN = fs.readFileSync(TOKEN_FILE, "utf8").trim(); } catch (_) {}

function call(pathname, withToken) {
  return new Promise((resolve) => {
    const headers = withToken && TOKEN ? { "X-Xuper-Token": TOKEN } : {};
    const start = Date.now();
    const req = http.get({ host: "127.0.0.1", port: PORT, path: pathname, headers, timeout: 60000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d) => (body += d));
      res.on("end", () => {
        let json = null;
        try { json = JSON.parse(body); } catch (_) {}
        resolve({ code: res.statusCode, ms: Date.now() - start, json, body });
      });
    });
    req.on("timeout", () => { req.destroy(); resolve({ code: 0, ms: Date.now() - start, json: null, body: "timeout" }); });
    req.on("error", (err) => resolve({ code: 0, ms: Date.now() - start, json: null, body: err.message }));
  });
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || "" });
  console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  (" + detail + ")" : ""));
}
const q = (obj) => encodeURIComponent(JSON.stringify(obj));

(async () => {
  if (!TOKEN) console.log("AVISO: no se encontró api-token; las pruebas con token fallarán.");

  const ping = await call("/ping", false);
  check("ping sin token", ping.code === 200 && ping.json && ping.json.returnValue, ping.code + " " + ping.ms + "ms");

  const noToken = await call("/catalogApi?op=stats", false);
  check("API sin token devuelve 403", noToken.code === 403, String(noToken.code));

  const stats = await call("/catalogApi?op=stats", true);
  check("estadísticas del catálogo", stats.code === 200 && stats.json && stats.json.counts && stats.json.counts.total > 0, stats.code + " total=" + (stats.json && stats.json.counts && stats.json.counts.total));

  const manifest = await call("/catalogApi?op=manifest", true);
  check("manifiesto del catálogo", manifest.code === 200 && manifest.json && manifest.json.revision, manifest.code + " rev=" + (manifest.json && manifest.json.revision));

  const nav = await call("/catalogApi?op=catalogNav", true);
  check("navegación de géneros", nav.code === 200 && nav.json && (nav.json.genres || []).length > 0, nav.code + " géneros=" + (nav.json && (nav.json.genres || []).length));

  for (const pt of ["movies", "tvshows", "animes", "novels", "kids"]) {
    const page = await call("/catalogPage?postType=" + pt + "&orderBy=ID&page=1&perPage=36", true);
    const items = page.json && page.json.items || [];
    check("catalogPage " + pt, page.code === 200 && items.length > 0, page.code + " " + page.ms + "ms items=" + items.length);
  }

  const live = await call("/liveChannels?q=" + q({ pageNum: 1, pageSize: 10 }), true);
  check("canales en vivo", live.code === 200 && live.json && (live.json.channels || []).length > 0, live.code + " " + live.ms + "ms canales=" + (live.json && (live.json.channels || []).length));

  const tio = await call("/animeSources?q=" + q({ op: "tioCatalog", page: 1 }), true);
  check("catálogo TioAnime", tio.code === 200 && tio.json && (tio.json.items || []).length > 0, tio.code + " " + tio.ms + "ms items=" + (tio.json && (tio.json.items || []).length));

  const jk = await call("/animeSources?q=" + q({ op: "jkCatalog", page: 1 }), true);
  check("catálogo JKAnime", jk.code === 200 && jk.json && (jk.json.items || []).length > 0, jk.code + " " + jk.ms + "ms items=" + (jk.json && (jk.json.items || []).length));

  const update = await call("/checkUpdate", true);
  check("actualizador en PC", update.code === 200 && update.json && update.json.desktopPort === true && update.json.updateAvailable === false, update.code + " " + (update.json && update.json.changelog || "").slice(0, 60));

  const failed = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " pruebas correctas");
  process.exit(failed.length ? 1 : 0);
})().catch((err) => { console.error("ERROR", err && err.message || err); process.exit(1); });
