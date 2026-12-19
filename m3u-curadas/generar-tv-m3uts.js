/* Genera una lista M3U con los canales en vivo de tv.m3uts.xyz.
   Usa el endpoint /stream/secure/<token>/<id>.m3u8 de Magma Player.
   El token se obtiene de una sesión de Magma activada; si caduca hay que
   capturar uno nuevo (tcpdump en WSA mientras Magma reproduce un canal).
   Uso: node generar-tv-m3uts.js <token> [salida.m3u] */
const fs = require("fs");
const path = require("path");

const base = "http://tv.m3uts.xyz";
const cred = "username=m&password=m";
const UA = "Dalvik/2.1.0 (Linux; U; Android 13; WSA) Magma/1.0.9";
const token = process.argv[2] || "";
const outFile = process.argv[3] || path.join(__dirname, "tv-m3uts-live.m3u");

async function api(action) {
  for (let i = 0; i < 8; i++) {
    try {
      const res = await fetch(base + "/player_api.php?" + cred + "&action=" + action, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20000) });
      if (res.ok) {
        const text = await res.text();
        if (text.trim().startsWith("[") || text.trim().startsWith("{")) return JSON.parse(text);
      }
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 2500));
  }
  return null;
}

function parseAttrs(extinf) {
  const out = {};
  for (const m of extinf.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

async function main() {
  if (!token) {
    console.error("Falta el token. Uso: node generar-tv-m3uts.js <token> [salida.m3u]");
    process.exitCode = 1;
    return;
  }
  const channels = await api("get_live_streams");
  const categories = (await api("get_live_categories")) || [];
  if (!channels) {
    console.error("No se pudo descargar la lista de canales.");
    process.exitCode = 1;
    return;
  }
  const catName = {};
  for (const c of categories) catName[String(c.category_id)] = c.category_name || "";
  const lines = ["#EXTM3U"];
  let count = 0;
  for (const ch of channels) {
    const id = Number(ch.stream_id);
    if (!id) continue;
    const group = catName[String(ch.category_id)] || "TV en vivo";
    const name = String(ch.name || ("Canal " + id)).replace(/[\r\n]/g, " ").trim();
    const logo = /^https?:\/\//i.test(ch.stream_icon || "") ? ch.stream_icon : "";
    const extinf = '#EXTINF:-1 tvg-id="xt' + id + '"' + (logo ? ' tvg-logo="' + logo + '"' : "") +
      ' group-title="' + group.replace(/"/g, "'") + '",' + name;
    lines.push(extinf);
    lines.push(base + "/stream/secure/" + token + "/" + id + ".m3u8");
    count++;
  }
  fs.writeFileSync(outFile, lines.join("\n") + "\n", "utf8");
  console.log("Canales escritos: " + count);
  console.log("Archivo: " + outFile);
}

main();
