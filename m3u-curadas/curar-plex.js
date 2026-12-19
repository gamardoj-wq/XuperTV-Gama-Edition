/* Cura la lista de canales de Plex TV:
   - Lee los canales del servicio local (plexChannels).
   - Comprueba el master HLS y su primera variante de cada canal.
   - Escribe la lista blanca en %APPDATA%\Super TV\plex-curated.json
     (service/plex.js la usa para filtrar si existe).
   Uso: node curar-plex.js [--limit N] */
const fs = require("fs");
const path = require("path");

const SERVICE = "http://127.0.0.1:8915";
const USER_DATA = path.join(process.env.APPDATA || "", "Super TV");
const TOKEN_FILE = path.join(USER_DATA, "plex-token.txt");
const OUT_FILE = path.join(USER_DATA, "plex-curated.json");
const REPORT_FILE = path.join(USER_DATA, "plex-curated-report.json");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const CONCURRENCY = 6;
const TIMEOUT = 15000;
const limitArg = process.argv.indexOf("--limit");
const LIMIT = limitArg >= 0 ? Number(process.argv[limitArg + 1]) || 0 : 0;

const token = fs.readFileSync(TOKEN_FILE, "utf8").trim();

async function get(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "*/*" }, redirect: "follow", signal: controller.signal });
    const text = await res.text();
    return { status: res.status, text };
  } catch (e) {
    return { status: 0, text: "", error: e.name === "AbortError" ? "timeout" : e.message };
  } finally {
    clearTimeout(timer);
  }
}

async function probe(partId) {
  const masterUrl = "https://epg.provider.plex.tv/library/parts/" + encodeURIComponent(partId) + ".m3u8?X-Plex-Token=" + encodeURIComponent(token);
  const master = await get(masterUrl);
  if (master.status !== 200) {
    return { ok: false, definitive: master.status !== 429 && master.status < 500, reason: "master " + (master.status || master.error) };
  }
  const variantUrl = master.text.split(/\r?\n/).map(l => l.trim()).find(l => /^https?:\/\//.test(l));
  if (!variantUrl) return { ok: false, definitive: true, reason: "sin variante" };
  const variant = await get(variantUrl);
  if (variant.status !== 200) {
    return { ok: false, definitive: variant.status !== 429 && variant.status < 500, reason: "variante " + (variant.status || variant.error) };
  }
  const hasSegments = /^https?:\/\/.+/m.test(variant.text);
  return { ok: hasSegments, definitive: true, reason: hasSegments ? "" : "sin segmentos" };
}

(async () => {
  const res = await fetch(SERVICE + "/plexChannels?q=%7B%7D", { signal: AbortSignal.timeout(120000) });
  const json = await res.json();
  let channels = json.channels || [];
  console.log("canales Plex:", channels.length);
  if (LIMIT > 0) channels = channels.slice(0, LIMIT);
  const results = new Array(channels.length);
  let next = 0;
  let done = 0;
  const started = Date.now();
  async function worker() {
    while (true) {
      const index = next++;
      if (index >= channels.length) return;
      const channel = channels[index];
      const result = await probe(channel.id);
      results[index] = Object.assign({ id: channel.id, name: channel.name }, result);
      done++;
      if (done % 50 === 0) console.log(done + "/" + channels.length + " · " + Math.round((Date.now() - started) / 1000) + " s · vivos " + results.filter(r => r && r.ok).length);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const alive = results.filter(r => r && r.ok);
  const unknown = results.filter(r => r && !r.ok && !r.definitive);
  const dead = results.filter(r => r && !r.ok && r.definitive);
  console.log("\nvivos:", alive.length, "· desconocidos:", unknown.length, "· sin señal:", dead.length);
  if (LIMIT > 0) {
    console.log("muestra:", JSON.stringify(results.slice(0, 15), null, 2));
    return;
  }
  const keep = alive.concat(unknown).map(r => r.id);
  fs.writeFileSync(OUT_FILE, JSON.stringify(keep, null, 2), "utf8");
  fs.writeFileSync(REPORT_FILE, JSON.stringify({ at: new Date().toISOString(), total: channels.length, alive: alive.length, unknown: unknown.length, dead: dead.length, deadList: dead.map(r => ({ id: r.id, name: r.name, reason: r.reason })) }, null, 2), "utf8");
  console.log("lista blanca:", OUT_FILE, "(" + keep.length + " canales)");
})();
