/* Descarga las 9 listas de TecnoTV, quita radios/emisoras y canales repetidos.
   Genera service/m3u-curadas/tecnotv-curada.m3u */
const fs = require("fs");
const path = require("path");

const BASE = "https://tecnotv.club/zthb/";
const FILES = ["listamaster.m3u", "listadeportiva.m3u", "lista1.m3u", "lista2.m3u", "lista3.m3u", "lista4.m3u", "lista5.m3u", "lista6.m3u", "lista7.m3u"];
const OUT = path.join(__dirname, "..", "v2.0.0", "data", "resources", "app", "service", "m3u-curadas", "tecnotv-curada.m3u");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function normalize(value) {
  let text = String(value || "").toLowerCase();
  try { text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
  return text.replace(/\b(fhd|uhd|hd|sd|4k|720p|1080p|2160p)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
}

function isRadio(entry) {
  const group = String(entry.group || "");
  const name = String(entry.name || "");
  if (/(^|[^a-z])radio(s)?([^a-z]|$)|emisora/i.test(group)) return true;
  if (/(^|[^a-z])radio(s)?([^a-z]|$)|emisora/i.test(name)) return true;
  return false;
}

async function main() {
  const all = [];
  for (const file of FILES) {
    const res = await fetch(BASE + file, { headers: { "User-Agent": UA, Referer: "https://spinoff.link/" }, signal: AbortSignal.timeout(60000) });
    if (!res.ok) { console.log("✗", file, res.status); continue; }
    const text = await res.text();
    const lines = text.split(/\r?\n/);
    let extinf = null;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (/^#EXTINF/i.test(line)) { extinf = line; continue; }
      if (line.startsWith("#")) continue;
      if (!extinf || !/^https?:\/\//i.test(line)) { extinf = null; continue; }
      const name = extinf.slice(extinf.lastIndexOf(",") + 1).trim();
      const group = (extinf.match(/group-title="([^"]*)"/i) || [])[1] || "";
      const logo = (extinf.match(/tvg-logo="([^"]*)"/i) || [])[1] || "";
      all.push({ file, extinf, url: line, name, group, logo });
      extinf = null;
    }
    console.log("·", file, "leída");
  }
  const radios = all.filter(isRadio);
  const tv = all.filter((entry) => !isRadio(entry));
  const seenUrl = new Set();
  const seenName = new Set();
  const kept = [];
  let dupUrl = 0;
  let dupName = 0;
  for (const entry of tv) {
    const urlKey = entry.url.replace(/\s+/g, "");
    const nameKey = normalize(entry.name);
    if (seenUrl.has(urlKey)) { dupUrl++; continue; }
    if (nameKey && seenName.has(nameKey)) { dupName++; continue; }
    seenUrl.add(urlKey);
    if (nameKey) seenName.add(nameKey);
    kept.push(entry);
  }
  const lines = ["#EXTM3U"];
  for (const entry of kept) {
    lines.push(entry.extinf);
    lines.push(entry.url);
  }
  fs.writeFileSync(OUT, lines.join("\n") + "\n", "utf8");
  console.log("\nTotal:", all.length, "· radios eliminadas:", radios.length, "· duplicados por URL:", dupUrl, "· duplicados por nombre:", dupName, "· final:", kept.length);
  console.log("Archivo:", OUT);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
