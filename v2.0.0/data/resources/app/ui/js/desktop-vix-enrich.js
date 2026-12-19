(function () {
  "use strict";
  /* Enriquece fichas del catálogo con metadatos públicos de ViX:
     solo rellena campos vacíos (póster, sinopsis, géneros). No toca la
     reproducción ni sobrescribe datos existentes. */
  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";

  function normalize(value) {
    var text = String(value || "").toLowerCase();
    try {
      return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    } catch (e) {
      return text;
    }
  }

  function baseKey(value) {
    return normalize(value)
      .replace(/\b(19|20)\d{2}\b/g, " ")
      .replace(/\b(t|temp|temporada|season)\s*\d+\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function loadMeta(cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", SERVICE + "/vixMeta?q=" + encodeURIComponent(JSON.stringify({})), true);
    xhr.timeout = 30000;
    xhr.onload = function () {
      var data = null;
      try { data = JSON.parse(xhr.responseText || "null"); } catch (e) {}
      cb(data && Array.isArray(data.items) ? data.items : []);
    };
    xhr.onerror = xhr.ontimeout = function () { cb([]); };
    xhr.send();
  }

  function apply(metaItems) {
    var map = {};
    metaItems.forEach(function (meta) {
      var key = normalize(meta.title);
      if (key && !map[key]) map[key] = meta;
      var base = baseKey(meta.title);
      if (base && !map["~" + base]) map["~" + base] = meta;
    });
    function find(title) {
      var key = normalize(title);
      if (!key) return null;
      if (map[key]) return map[key];
      var base = baseKey(title);
      return base ? map["~" + base] || null : null;
    }
    if (!window.__xuper || typeof window.__xuper.applyCatalog !== "function") return;
    window.__xuper.applyCatalog(function (item) {
      if (!item) return;
      var meta = find(item.title);
      if (!meta) return;
      var poster = String(item.poster || "");
      if (!poster || /^data:image\/svg/i.test(poster)) item.poster = meta.poster;
      if (!item.backdrop && meta.backdrop) item.backdrop = meta.backdrop;
      var synopsis = String(item.synopsis || "");
      if (!synopsis || /sin sinopsis|no disponible/i.test(synopsis)) item.synopsis = meta.description;
      if ((!item.genres || !item.genres.length) && meta.genres && meta.genres.length) item.genres = meta.genres;
    });
  }

  function run() {
    loadMeta(function (items) {
      if (items.length) apply(items);
    });
  }

  window.addEventListener("xuper-catalog-refreshed", function () { setTimeout(run, 250); });
  setTimeout(run, 4000);
})();
