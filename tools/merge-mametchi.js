/* Une las listas sueltas de mametchikitty/Listas-IPTV en una sola lista de
   extras (las dos grandes ya están instaladas aparte).
   Genera service/m3u-curadas/mametchi-extras.m3u */
const fs = require("fs");
const path = require("path");

const RAW = "https://raw.githubusercontent.com/mametchikitty/Listas-IPTV/main/";
const FILES = [
  "animal-crossing.m3u",
  "appleott/Winnie the Pooh (2011).m3u",
  "jefe-en-pañales.m3u",
  "peliculas.m3u",
  "super-mario-bros-la-pelicula.m3u",
  "test.m3u"
];
const OUT = path.join(__dirname, "..", "v2.0.0", "data", "resources", "app", "service", "m3u-curadas", "mametchi-extras.m3u");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function rewrite(url) {
  return String(url).replace(/^https?:\/\/ia\d+\.us\.archive\.org\/(\d+)\/items\//i, "https://archive.org/download/");
}
function key(url) {
  return String(url).replace(/^https?:\/\//i, "").replace(/^www\./i, "");
}

(async () => {
  const seen = new Set();
  const entries = [];
  for (const file of FILES) {
    const res = await fetch(RAW + encodeURI(file), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) { console.log("✗", file, res.status); continue; }
    const text = await res.text();
    let extinf = null;
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^#EXTINF/i.test(line)) { extinf = line; continue; }
      if (line.startsWith("#")) continue;
      if (!extinf || !/^https?:\/\//i.test(line)) { extinf = null; continue; }
      const url = rewrite(line);
      if (!seen.has(key(url))) {
        seen.add(key(url));
        const name = extinf.slice(extinf.lastIndexOf(",") + 1).trim();
        const logo = (extinf.match(/tvg-logo="([^"]*)"/i) || [])[1] || "";
        entries.push({ name, url, logo });
      }
      extinf = null;
    }
    console.log("·", file, "leída");
  }
  const lines = ["#EXTM3U"];
  for (const entry of entries) {
    lines.push("#EXTINF:-1" + (entry.logo ? ' tvg-logo="' + entry.logo + '"' : "") + ' group-title="Extras · MametchiKitty",' + entry.name);
    lines.push(entry.url);
  }
  fs.writeFileSync(OUT, lines.join("\n") + "\n", "utf8");
  console.log("\nExtras únicos:", entries.length, "→", OUT);
  entries.forEach(e => console.log("-", e.name));
})().catch((e) => { console.error(e); process.exitCode = 1; });
