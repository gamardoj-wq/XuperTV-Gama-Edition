/* Cura todas las listas M3U instaladas en el catálogo IPTV de la app.
   Descarga cada lista por el servicio local, prueba sus canales y escribe una
   copia curada (solo los que responden) en service/m3u-curadas.
   Uso: node curar-catalogo.js <addons.json> */
const fs = require("fs");
const path = require("path");

const SERVICE = "http://127.0.0.1:8915";
const OUT_DIR = "C:/laragon/www/tvxuper/v2.0.0/data/resources/app/service/m3u-curadas";
const INPUT = process.argv[2] || "C:/Users/javier/AppData/Local/Temp/opencode/m3u-addons.json.json";
const REPORT = "C:/Users/javier/AppData/Local/Temp/opencode/m3u-curadas-report.json";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const TIMEOUT = 6000;
const WORKERS = 32;

const rawInput = fs.readFileSync(INPUT);
const inputText = (rawInput[0] === 0xff && rawInput[1] === 0xfe ? rawInput.toString("utf16le") : rawInput.toString("utf8")).replace(/^\uFEFF/, "");
const lists = JSON.parse(inputText);
const probeCache = new Map();

async function fetchChannels(url) {
  const res = await fetch(SERVICE + "/fetchM3u?q=" + encodeURIComponent(JSON.stringify({ url })), { signal: AbortSignal.timeout(180000) });
  const json = await res.json();
  if (json.returnValue === false) throw new Error(json.errorText || "fetchM3u error");
  return json.channels || [];
}

async function probe(url) {
  async function attempt(useRange) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const headers = { "User-Agent": UA, Accept: "*/*" };
      if (useRange) headers.Range = "bytes=0-4095";
      const res = await fetch(url, { headers, redirect: "follow", signal: controller.signal });
      const okStatus = res.status === 200 || res.status === 206;
      if (!okStatus) {
        try { await res.body?.cancel(); } catch (e) {}
        return { ok: false, status: res.status };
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
      return got ? { ok: true, status: res.status } : { ok: false, status: res.status, reason: "sin datos" };
    } catch (e) {
      return { ok: false, status: 0, reason: e.name === "AbortError" ? "timeout" : String(e.message || e) };
    } finally {
      clearTimeout(timer);
    }
  }
  const first = await attempt(true);
  if (first.ok) return first;
  if (first.status >= 400 && first.status !== 429) return attempt(false);
  return first;
}

function probeCached(url) {
  if (!probeCache.has(url)) probeCache.set(url, probe(url));
  return probeCache.get(url);
}

function extinf(channel) {
  const attrs = [];
  if (channel.logo) attrs.push('tvg-logo="' + String(channel.logo).replace(/"/g, "") + '"');
  if (channel.group) attrs.push('group-title="' + String(channel.group).replace(/"/g, "") + '"');
  return "#EXTINF:-1" + (attrs.length ? " " + attrs.join(" ") : "") + "," + String(channel.name || "Canal").replace(/[\r\n]/g, " ");
}

(async () => {
  const report = [];
  for (const list of lists) {
    console.log("\n== " + list.name + " ==");
    let channels = [];
    try {
      channels = await fetchChannels(list.url);
    } catch (e) {
      console.log("  error al cargar:", e.message);
      report.push({ id: list.id + "_curada", sourceId: list.id, name: list.name + " · curada", error: e.message });
      continue;
    }
    const seen = new Set();
    const unique = [];
    for (const channel of channels) {
      const url = String(channel.streamUrl || channel.url || "").trim();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      unique.push({ name: channel.name, logo: channel.logo || channel.streamIcon || "", group: channel.group || "", streamUrl: url });
    }
    console.log("  canales:", channels.length, "únicos:", unique.length);
    const alive = [];
    let next = 0;
    let done = 0;
    async function worker() {
      while (true) {
        const index = next++;
        if (index >= unique.length) return;
        const channel = unique[index];
        const result = await probeCached(channel.streamUrl);
        if (result.ok) alive.push(channel);
        done++;
        if (done % 200 === 0) console.log("  " + done + "/" + unique.length + " · vivos " + alive.length);
      }
    }
    await Promise.all(Array.from({ length: WORKERS }, () => worker()));
    const lines = ["#EXTM3U"];
    for (const channel of alive) {
      lines.push(extinf(channel));
      lines.push(channel.streamUrl);
    }
    fs.writeFileSync(path.join(OUT_DIR, list.id + "-curada.m3u"), lines.join("\n") + "\n", "utf8");
    console.log("  vivos:", alive.length, "→", list.id + "-curada.m3u");
    report.push({
      id: list.id + "_curada",
      sourceId: list.id,
      name: list.name + " · curada",
      desc: alive.length + " de " + unique.length + " canales responden (curado automático)",
      url: "http://127.0.0.1:8915/m3u/" + list.id + "-curada.m3u",
      alive: alive.length,
      total: unique.length
    });
  }
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2), "utf8");
  console.log("\nInforme: " + REPORT);
})().catch((e) => {
  console.error("error general:", e && e.stack || e);
  process.exitCode = 1;
});
