(function () {
  "use strict";
  /* Correcciones de catálogo:
     - Los episodios de TioAnime cuentan como anime (no como películas).
     - La fila «Se acerca Halloween» pasa a «Horror» durante todo el año.
     - El CDN de imágenes cambió de host: se reescribe el antiguo al actual.
     - Si una carátula falla igualmente, se muestra un marcador SVG local. */
  var HOST_REWRITES = {
    "dio3ka.lpsyujwj.xyz": "rsoinrbinevu.sk2udp5ku.com"
  };
  var IMAGE_HOSTS = /sk2udp5ku\.com|lpsyujwj\.xyz/i;
  var HORROR_ROW = "Horror";

  function escapeXml(value) {
    return String(value || "").replace(/[<>&"']/g, function (c) {
      return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c];
    });
  }

  function placeholder(item) {
    var title = String(item && item.title || "?").trim();
    var letter = title.charAt(0).toUpperCase() || "?";
    var hash = 0;
    for (var i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
    var hue = hash % 360;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + hue + ',45%,16%)"/>' +
      '<stop offset="1" stop-color="hsl(' + ((hue + 42) % 360) + ',55%,30%)"/>' +
      '</linearGradient></defs>' +
      '<rect width="300" height="450" fill="url(#g)"/>' +
      '<circle cx="150" cy="190" r="86" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/>' +
      '<text x="150" y="240" text-anchor="middle" font-family="Segoe UI, Arial" font-size="150" font-weight="800" fill="rgba(255,255,255,.88)">' + escapeXml(letter) + '</text>' +
      '<text x="150" y="330" text-anchor="middle" font-family="Segoe UI, Arial" font-size="19" fill="rgba(255,255,255,.72)">' + escapeXml(title.slice(0, 24)) + '</text>' +
      '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function rewrite(value) {
    var out = String(value || "");
    Object.keys(HOST_REWRITES).forEach(function (oldHost) {
      if (out.indexOf(oldHost) >= 0) out = out.split(oldHost).join(HOST_REWRITES[oldHost]);
    });
    return out;
  }

  function mutate(item) {
    if (!item) return;
    if (/^au_tio_/i.test(String(item.id || ""))) {
      item.kind = "anime";
      item.type = "anime";
    }
    if (/se acerca (el )?halloween|halloween|se acerca el horror/i.test(String(item.row || ""))) {
      item.row = HORROR_ROW;
    }
    ["poster", "landscape", "backdrop"].forEach(function (key) {
      if (item[key]) item[key] = rewrite(item[key]);
    });
  }

  function run() {
    if (window.__xuper && typeof window.__xuper.applyCatalog === "function") {
      window.__xuper.applyCatalog(mutate);
    }
  }

  /* Respaldo para carátulas que aun así fallen (403/404 del CDN). */
  document.addEventListener("error", function (event) {
    var img = event.target;
    if (!img || img.tagName !== "IMG" || img.__xpFallback) return;
    var src = String(img.getAttribute("src") || "");
    if (!IMAGE_HOSTS.test(src)) return;
    img.__xpFallback = true;
    img.src = placeholder({ title: img.getAttribute("alt") || "XuPer Tv Gama Edition 2.0" });
  }, true);

  window.addEventListener("xuper-catalog-refreshed", function () { setTimeout(run, 150); });
  setTimeout(run, 2500);
})();
