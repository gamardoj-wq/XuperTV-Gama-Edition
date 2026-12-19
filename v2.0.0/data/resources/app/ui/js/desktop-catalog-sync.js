(function () {
  "use strict";
  /* Sincronización incremental del catálogo canónico (Fase 2):
     - Lee el manifiesto del servicio local.
     - Aplica delta o full según la revisión guardada.
     - Cachea en localStorage de forma atómica (una sola escritura).
     - Envía las fuentes Xtream/M3U instaladas (Stalker queda fuera) para que
       el servicio las indexe; si el catálogo es enorme guarda solo el resumen.
     - No toca la interfaz: expone window.__xuperCatalog. */
  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  var KEY = "xuper_catalog_cache_v1";
  var MAX_ITEMS = 15000;
  var state = { revision: "", items: [], summaryOnly: false, total: 0, syncing: false, error: "", at: 0 };

  function readCache() {
    try {
      var cached = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (cached && cached.schemaVersion === 1) return cached;
    } catch (e) {}
    return null;
  }

  function writeCache(revision, items, summaryOnly, total) {
    window.localStorage.setItem(KEY, JSON.stringify({
      schemaVersion: 1,
      revision: revision,
      at: Date.now(),
      summaryOnly: !!summaryOnly,
      total: Number(total) || items.length,
      items: items
    }));
  }

  function buildSources() {
    var out = [];
    try {
      var addons = JSON.parse(window.localStorage.getItem("xuper_m3u_addons") || "[]");
      addons.forEach(function (addon, index) {
        if (!addon) return;
        var id = String(addon.id || ("src" + index));
        if (addon.xtream && addon.xtream.server) {
          out.push({
            id: id,
            name: addon.name || id,
            kind: "xtream",
            xtream: {
              server: addon.xtream.server,
              port: addon.xtream.port,
              user: addon.xtream.user,
              pass: addon.xtream.pass || addon.xtream.password,
              country: addon.xtream.country
            }
          });
          return;
        }
        if (addon.url && /^https?:\/\//i.test(String(addon.url))) {
          /* Los canales Stalker se dejan como están: no entran al catálogo. */
          if (/\/stalker\//i.test(String(addon.url))) return;
          out.push({ id: id, name: addon.name || id, kind: "m3u", url: addon.url });
        }
      });
    } catch (e) {}
    return out;
  }

  function api(op, extra) {
    var payload = { op: op };
    if (extra) for (var key in extra) if (Object.prototype.hasOwnProperty.call(extra, key)) payload[key] = extra[key];
    return fetch(SERVICE + "/catalogApi?q=" + encodeURIComponent(JSON.stringify(payload)), { cache: "no-store" })
      .then(function (res) { return res.json(); });
  }

  function mergeItems(base, delta) {
    var map = {};
    (base || []).forEach(function (item) { if (item && item.id) map[item.id] = item; });
    (delta.added || []).concat(delta.updated || []).forEach(function (item) { if (item && item.id) map[item.id] = item; });
    (delta.removed || []).forEach(function (id) { delete map[id]; });
    return Object.keys(map).map(function (id) { return map[id]; });
  }

  function publish(revision, items, summaryOnly, total) {
    state.revision = revision;
    state.items = items;
    state.summaryOnly = !!summaryOnly;
    state.total = Number(total) || items.length;
    state.at = Date.now();
  }

  async function waitManifest(attempts) {
    for (var i = 0; i < (attempts || 8); i++) {
      var res = await fetch(SERVICE + "/catalog/manifest.json", { cache: "no-store" });
      if (res.ok) return res.json();
      await new Promise(function (resolve) { setTimeout(resolve, 1000); });
    }
    return null;
  }

  async function sync() {
    if (state.syncing) return { skipped: true };
    state.syncing = true;
    state.error = "";
    try {
      var cached = readCache();
      var res = await fetch(SERVICE + "/catalog/manifest.json", { cache: "no-store" });
      var manifest = res.ok ? await res.json() : null;
      var sources = buildSources();
      if (!manifest) {
        await api("rebuild", { sources: sources });
        manifest = await waitManifest(10);
      } else if (sources.length) {
        /* Solo se reindexa cuando cambia el conjunto de fuentes instaladas. */
        var signature = sources.map(function (source) {
          return source.id + ":" + (source.url || (source.xtream ? source.xtream.server + source.xtream.user : ""));
        }).sort().join("|");
        if (window.localStorage.getItem("xuper_catalog_sources_sig_v1") !== signature) {
          window.localStorage.setItem("xuper_catalog_sources_sig_v1", signature);
          api("rebuild", { sources: sources }).catch(function () {});
        }
      }
      if (!manifest || !manifest.revision) throw new Error("sin manifiesto");
      if (cached && cached.revision === manifest.revision) {
        publish(cached.revision, cached.items || [], cached.summaryOnly, cached.total);
        return { revision: cached.revision, updated: false };
      }
      if (manifest.counts && manifest.counts.total > MAX_ITEMS) {
        /* Catálogo grande: no se transfieren cientos de miles de ítems al
           renderer; se guarda el resumen y la búsqueda se hace en el servicio. */
        writeCache(manifest.revision, [], true, manifest.counts.total);
        publish(manifest.revision, [], true, manifest.counts.total);
        return { revision: manifest.revision, updated: true, summaryOnly: true, total: manifest.counts.total };
      }
      var fromRevision = cached && !cached.summaryOnly ? cached.revision : "";
      var data = await api("delta", { fromRevision: fromRevision });
      var items = null;
      if (data && Array.isArray(data.items)) items = data.items;
      else if (data && Array.isArray(data.added) && cached && !cached.summaryOnly) items = mergeItems(cached.items, data);
      if (!items) throw new Error("respuesta de catálogo no válida");
      if (items.length > MAX_ITEMS) {
        writeCache(manifest.revision, [], true, items.length);
        publish(manifest.revision, [], true, items.length);
      } else {
        writeCache(manifest.revision, items, false, items.length);
        publish(manifest.revision, items, false, items.length);
      }
      return { revision: manifest.revision, updated: true, items: items.length, summaryOnly: items.length > MAX_ITEMS };
    } catch (error) {
      state.error = String(error && error.message || error);
      var fallback = readCache();
      if (fallback) publish(fallback.revision, fallback.items || [], fallback.summaryOnly, fallback.total);
      return { error: state.error };
    } finally {
      state.syncing = false;
    }
  }

  window.__xuperCatalog = {
    sync: sync,
    get: function () {
      return {
        revision: state.revision,
        items: state.items.length,
        total: state.total,
        summaryOnly: state.summaryOnly,
        visible: state.items.filter(function (item) { return !item.hidden; }).length,
        syncing: state.syncing,
        error: state.error,
        at: state.at
      };
    },
    items: function (type) {
      return type ? state.items.filter(function (item) { return item.type === type; }) : state.items.slice();
    }
  };

  sync();
})();
