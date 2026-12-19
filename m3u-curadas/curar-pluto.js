/* Cura la lista de canales de Pluto TV:
   - Lee los canales del servicio local (plutoChannels).
   - Resuelve cada canal y comprueba master, variante y primer segmento.
   - Escribe la lista blanca en %APPDATA%\Super TV\pluto-curated.json
     (service/pluto.js la usa para filtrar si existe).
   Uso: node curar-pluto.js [--limit N] */
const fs = require("fs");
const path = require("path");

const SERVICE = "http://127.0.0.1:8915";
const USER_DATA = path.join(process.env.APPDATA || "", "Super TV");
const OUT_FILE = path.join(USER_DATA, "pluto-curated.json");
const REPORT_FILE = path.join(USER_DATA, "pluto-curated-report.json");
const TIMEOUT = 15000;
const concArg = process.argv.indexOf("--conc");
const CONCURRENCY = concArg >= 0 ? Math.max(1, Number(process.argv[concArg + 1]) || 1) : 1;
const limitArg = process.argv.indexOf("--limit");
const LIMIT = limitArg >= 0 ? Number(process.argv[limitArg + 1]) || 0 : 0;
const isDefinitive = (status) => status >= 400 && status !== 429;

async function getText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow", signal: controller.signal });
    return { status: res.status, text: await res.text() };
  } catch (e) {
    return { status: 0, text: "", error: e.name === "AbortError" ? "timeout" : e.message };
  } finally {
    clearTimeout(timer);
  }
}

async function getFirstBytes(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow", signal: controller.signal });
    if (!res.body || !res.body.getReader) return { status: res.status, bytes: 0 };
    const reader = res.body.getReader();
    const chunk = await reader.read();
    const bytes = chunk && chunk.value ? chunk.value.length : 0;
    try { await reader.cancel(); } catch (e) {}
    return { status: res.status, bytes };
  } catch (e) {
    return { status: 0, bytes: 0, error: e.name === "AbortError" ? "timeout" : e.message };
  } finally {
    clearTimeout(timer);
  }
}

async function probeOnce(channel) {
  const payload = encodeURIComponent(JSON.stringify({ streamUrl: channel.streamUrl, channelCode: channel.channelCode, name: channel.name }));
  let resolved = null;
  try {
    const res = await fetch(SERVICE + "/resolveLive?q=" + payload, { signal: AbortSignal.timeout(60000) });
    resolved = await res.json();
  } catch (e) {
    return { ok: false, definitive: false, reason: "resolve " + e.message };
  }
  if (!resolved || !resolved.proxyPath) {
    return { ok: false, definitive: true, reason: (resolved && resolved.errorText) || "sin proxy" };
  }
  const master = await getText(resolved.proxyPath);
  if (master.status !== 200) return { ok: false, definitive: isDefinitive(master.status), reason: "master " + (master.status || master.error) };
  const variantUrl = master.text.split(/\r?\n/).map(l => l.trim()).find(l => /^https?:\/\//.test(l));
  if (!variantUrl) return { ok: false, definitive: true, reason: "sin variante" };
  const variant = await getText(variantUrl);
  if (variant.status !== 200) return { ok: false, definitive: isDefinitive(variant.status), reason: "variante " + (variant.status || variant.error) };
  const segmentUrl = variant.text.split(/\r?\n/).map(l => l.trim()).find(l => /^https?:\/\//.test(l));
  if (!segmentUrl) return { ok: false, definitive: true, reason: "sin segmentos" };
  const segment = await getFirstBytes(segmentUrl);
  if (segment.status !== 200 || !segment.bytes) {
    return { ok: false, definitive: isDefinitive(segment.status), reason: "segmento " + (segment.status || segment.error) };
  }
  return { ok: true, definitive: true, reason: "" };
}

async function probe(channel) {
  let result = await probeOnce(channel);
  if (!result.ok && !result.definitive) {
    await new Promise(r => setTimeout(r, 600));
    result = await probeOnce(channel);
  }
  return result;
}

(async () => {
  const res = await fetch(SERVICE + "/plutoChannels?q=%7B%7D", { signal: AbortSignal.timeout(120000) });
  const json = await res.json();
  let channels = json.channels || [];
  console.log("canales Pluto:", channels.length);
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
      const result = await probe(channel);
      results[index] = Object.assign({ id: channel.id, name: channel.name }, result);
      done++;
      if (done % 20 === 0) console.log(done + "/" + channels.length + " · " + Math.round((Date.now() - started) / 1000) + " s · vivos " + results.filter(r => r && r.ok).length);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const alive = results.filter(r => r && r.ok);
  const unknown = results.filter(r => r && !r.ok && !r.definitive);
  const dead = results.filter(r => r && !r.ok && r.definitive);
  console.log("\nvivos:", alive.length, "· desconocidos:", unknown.length, "· sin señal:", dead.length);
  if (LIMIT > 0) {
    console.log(JSON.stringify(results.slice(0, 15), null, 2));
    return;
  }
  const keep = alive.concat(unknown).map(r => r.id);
  fs.writeFileSync(OUT_FILE, JSON.stringify(keep, null, 2), "utf8");
  fs.writeFileSync(REPORT_FILE, JSON.stringify({ at: new Date().toISOString(), total: channels.length, alive: alive.length, unknown: unknown.length, dead: dead.length, deadList: dead.map(r => ({ id: r.id, name: r.name, reason: r.reason })) }, null, 2), "utf8");
  console.log("lista blanca:", OUT_FILE, "(" + keep.length + " canales)");
})();
