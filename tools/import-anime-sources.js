/* Importa el catálogo de DoramasYT (novelas/doramas) al catálogo de la app.
   Genera ui/data/anime-sources.js, que se carga después de portal.js y añade
   los títulos con su enlace de origen.
   TioAnime fue retirado del catálogo a petición del usuario (ya no se importa).
   Uso: node tools/import-anime-sources.js */
const fs = require("fs");
const path = require("path");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const OUT = path.join(__dirname, "..", "v2.0.0", "data", "resources", "app", "ui", "data", "anime-sources.js");
const LIMIT = 24;

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,*/*" }, redirect: "follow", signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error("HTTP " + res.status + " en " + url);
  return res.text();
}

function decode(text) {
  return String(text || "")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function abs(base, value) {
  try { return new URL(value, base).href; } catch (e) { return ""; }
}

async function doramasYt() {
  const html = await get("https://www.doramasyt.com/doramas");
  const items = [];
  const re = /<a href="(https:\/\/www\.doramasyt\.com\/dorama\/[^"]+)">[\s\S]*?<img[^>]*data-src="([^"]+)"[^>]*>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>/g;
  let m;
  while ((m = re.exec(html)) !== null && items.length < LIMIT) {
    const link = m[1];
    const slug = (link.match(/\/dorama\/([^/?#]+)/) || [])[1] || String(items.length);
    const title = decode(m[3].replace(/<[^>]+>/g, "")).trim();
    /* Se enlaza el primer episodio para que el reproductor interno pueda
       resolverlo; si el dorama no tiene episodios, no se importa. */
    let episodeUrl = "";
    try {
      const detail = await get(link);
      const first = /href="(https:\/\/www\.doramasyt\.com\/ver\/[^"]*episodio-1)"/i.exec(detail) ||
        /href="(https:\/\/www\.doramasyt\.com\/ver\/[^"]+)"/i.exec(detail) ||
        /href="(\/ver\/[^"]+)"/i.exec(detail);
      if (first) episodeUrl = abs("https://www.doramasyt.com", first[1]);
    } catch (e) {}
    items.push({
      id: "au_dor_" + slug,
      title: title,
      category: "serie,novela",
      kind: "película",
      score: "—",
      year: "—",
      duration: "—",
      genres: ["Telenovela", "Romance"],
      director: "DoramasYT",
      actors: "",
      synopsis: "Dorama de DoramasYT. Al abrir se muestra la ficha en el navegador.",
      poster: abs("https://www.doramasyt.com", m[2]),
      landscape: "",
      backdrop: "",
      type: "movie",
      alias: title,
      row: "Novelas · DoramasYT",
      streamUrl: "",
      externalUrl: episodeUrl || link,
      sourcePage: link,
      external: true,
      portal: false
    });
  }
  return items;
}

(async () => {
  const dor = await doramasYt().catch((e) => { console.log("DoramasYT:", e.message); return []; });
  console.log("DoramasYT:", dor.length);
  const EXCLUDED = /^(?:Demons' Crest|Dark Machine)/i;
  const items = dor.filter((item) => {
    if (!item) return false;
    if (/^au_tio_/i.test(String(item.id || ""))) return false;
    if (/tioanime/i.test(String(item.director || "")) || /tioanime/i.test(String(item.row || ""))) return false;
    return !EXCLUDED.test(String(item.title || item.alias || ""));
  });
  const code = "/* Generado por tools/import-anime-sources.js */\n(function () {\n" +
    "  var extra = " + JSON.stringify(items, null, 0) + ";\n" +
    "  /* TioAnime retirado del catálogo a petición del usuario: nunca se muestra. */\n" +
    "  extra = extra.filter(function (item) {\n" +
    "    if (!item) return false;\n" +
    "    var id = String(item.id || '');\n" +
    "    var director = String(item.director || '');\n" +
    "    var row = String(item.row || '');\n" +
    "    if (/^au_tio_/i.test(id) || /tioanime/i.test(director) || /tioanime/i.test(row)) return false;\n" +
    "    var title = String(item.title || item.alias || '');\n" +
    "    return !/^(?:Demons' Crest|Dark Machine)/i.test(title);\n" +
    "  });\n" +
    "  if (!window.XUPERTV_PORTAL || !Array.isArray(window.XUPERTV_PORTAL.items)) return;\n" +
    "  var ids = {};\n" +
    "  extra.forEach(function (item) { if (item && item.id) ids[String(item.id)] = true; });\n" +
    "  var base = window.XUPERTV_PORTAL.items.filter(function (item) { return !(item && ids[String(item.id)]); });\n" +
    "  window.XUPERTV_PORTAL.items = extra.concat(base);\n" +
    "})();\n";
  fs.writeFileSync(OUT, code, "utf8");
  console.log("escrito:", OUT, "· ítems:", items.length);
})();
