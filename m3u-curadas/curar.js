/* Curador de listas M3U de iptv-org.
   Descarga las listas, quita duplicados y prueba cada señal con una petición
   HTTP corta. Genera archivos M3U solo con los canales que responden.
   Uso: node curar.js [--limit N] */
const fs = require("fs");
const path = require("path");

const SOURCES = [
  { slug: "espanol", name: "Español (iptv-org)", url: "https://iptv-org.github.io/iptv/languages/spa.m3u" },
  { slug: "colombia", name: "Colombia (iptv-org)", url: "https://iptv-org.github.io/iptv/countries/co.m3u" },
  { slug: "series", name: "Series (iptv-org)", url: "https://iptv-org.github.io/iptv/categories/series.m3u" },
  { slug: "documentales", name: "Documentales (iptv-org)", url: "https://iptv-org.github.io/iptv/categories/documentary.m3u" },
  { slug: "animacion", name: "Animación (iptv-org)", url: "https://iptv-org.github.io/iptv/categories/animation.m3u" }
];
const OUT_DIR = __dirname;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const TIMEOUT_MS = 6000;
const WORKERS = 24;
const limitArg = process.argv.indexOf("--limit");
const LIMIT = limitArg >= 0 ? Number(process.argv[limitArg + 1]) || 0 : 0;

function parseM3U(text, source) {
  const lines = String(text || "").split(/\r?\n/);
  const entries = [];
  let extinf = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#EXTINF/i.test(line)) {
      extinf = line;
      continue;
    }
    if (line.startsWith("#")) continue;
    if (!extinf) continue;
    if (!/^https?:\/\//i.test(line)) {
      extinf = null;
      continue;
    }
    const name = extinf.slice(extinf.lastIndexOf(",") + 1).trim();
    const groupMatch = /group-title="([^"]*)"/i.exec(extinf);
    entries.push({
      extinf: extinf,
      url: line,
      name: name,
      group: groupMatch ? groupMatch[1] : "",
      source: source.slug
    });
    extinf = null;
  }
  return entries;
}

function keyOf(entry) {
  return String(entry.url || "").trim();
}

async function probe(url) {
  async function attempt(useRange) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const headers = { "User-Agent": UA, Accept: "*/*" };
      if (useRange) headers.Range = "bytes=0-4095";
      const res = await fetch(url, {
        method: "GET",
        headers: headers,
        redirect: "follow",
        signal: controller.signal
      });
      const status = res.status || 0;
      const okStatus = status === 200 || status === 206;
      if (!okStatus) {
        try { await res.body?.cancel(); } catch (e) {}
        return { ok: false, status: status };
      }
      let got = false;
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        try {
          const chunk = await reader.read();
          got = !!(chunk && chunk.value && chunk.value.length);
        } finally {
          try { await reader.cancel(); } catch (e) {}
        }
      } else {
        got = true;
      }
      return got ? { ok: true, status: status } : { ok: false, status: status, reason: "sin datos" };
    } catch (e) {
      return { ok: false, status: 0, reason: e && e.name === "AbortError" ? "timeout" : String(e && e.message || e) };
    } finally {
      clearTimeout(timer);
    }
  }
  const first = await attempt(true);
  if (first.ok) return first;
  if (first.status >= 400 && first.status !== 429) return attempt(false);
  return first;
}

function writeList(file, entries) {
  const lines = ["#EXTM3U"];
  for (const e of entries) {
    lines.push(e.extinf);
    lines.push(e.url);
  }
  fs.writeFileSync(file, lines.join("\n") + "\n", "utf8");
}

async function main() {
  const bySource = new Map();
  const all = [];
  const seenGlobal = new Set();
  for (const source of SOURCES) {
    console.log("[curar] descargando " + source.url);
    const text = await (await fetch(source.url, { headers: { "User-Agent": UA } })).text();
    const parsed = parseM3U(text, source);
    const seenLocal = new Set();
    const unique = [];
    for (const entry of parsed) {
      const key = keyOf(entry);
      if (!key || seenLocal.has(key)) continue;
      seenLocal.add(key);
      unique.push(entry);
      if (!seenGlobal.has(key)) {
        seenGlobal.add(key);
        all.push(entry);
      }
    }
    bySource.set(source.slug, { source: source, entries: unique });
    console.log("[curar] " + source.slug + ": " + parsed.length + " entradas, " + unique.length + " únicas");
  }
  let target = all;
  if (LIMIT > 0) target = all.slice(0, LIMIT);
  console.log("[curar] probando " + target.length + " señales con " + WORKERS + " hilos...");
  const result = new Map();
  let next = 0;
  let done = 0;
  const startedAt = Date.now();
  async function worker() {
    while (true) {
      const index = next++;
      if (index >= target.length) return;
      const entry = target[index];
      const res = await probe(entry.url);
      result.set(keyOf(entry), res);
      done++;
      if (done % 100 === 0 || done === target.length) {
        const elapsed = Math.round((Date.now() - startedAt) / 1000);
        const alive = Array.from(result.values()).filter((r) => r.ok).length;
        console.log("[curar] " + done + "/" + target.length + " · vivos " + alive + " · " + elapsed + " s");
      }
    }
  }
  const workers = [];
  for (let i = 0; i < WORKERS; i++) workers.push(worker());
  await Promise.all(workers);
  if (LIMIT > 0) {
    console.log("[curar] muestra terminada (--limit " + LIMIT + "). No se escriben archivos.");
    const sample = target.map((e) => ({ name: e.name, url: e.url, ...(result.get(keyOf(e)) || {}) }));
    console.log(JSON.stringify(sample.slice(0, 15), null, 2));
    return;
  }
  const report = { generatedAt: new Date().toISOString(), sources: [], totalUnique: all.length, alive: 0, dead: 0 };
  for (const [slug, data] of bySource) {
    const alive = data.entries.filter((e) => (result.get(keyOf(e)) || {}).ok);
    const dead = data.entries.length - alive.length;
    writeList(path.join(OUT_DIR, slug + "-curada.m3u"), alive);
    report.sources.push({ slug: slug, name: data.source.name, url: data.source.url, entries: data.entries.length, alive: alive.length, dead: dead });
    console.log("[curar] " + slug + ": " + alive.length + " vivos / " + data.entries.length);
  }
  const allAlive = all.filter((e) => (result.get(keyOf(e)) || {}).ok);
  writeList(path.join(OUT_DIR, "iptv-org-curada.m3u"), allAlive);
  report.alive = allAlive.length;
  report.dead = all.length - allAlive.length;
  fs.writeFileSync(path.join(OUT_DIR, "informe.json"), JSON.stringify(report, null, 2), "utf8");
  const deadLines = ["Canales sin señal (" + report.dead + "):", ""];
  for (const e of all) {
    const r = result.get(keyOf(e)) || {};
    if (!r.ok) deadLines.push("[ ] " + (e.name || "(sin nombre)") + " · " + e.url + " · " + (r.status || 0) + (r.reason ? " " + r.reason : ""));
  }
  fs.writeFileSync(path.join(OUT_DIR, "canales-sin-senal.txt"), deadLines.join("\r\n"), "utf8");
  console.log("[curar] listo: " + report.alive + " vivos, " + report.dead + " sin señal.");
}

main().catch((e) => {
  console.error("[curar] error:", e && e.stack || e);
  process.exitCode = 1;
});
