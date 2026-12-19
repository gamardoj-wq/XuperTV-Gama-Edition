(function () {
  "use strict";
  /* Depura el historial guardado de títulos excluidos. Debe ejecutarse ANTES
     de app.js para que la app arranque con el perfil ya limpio.
     Los patrones replican los valores por defecto de
     service/content-blocklist.js (La hija del Mariachi). */
  var KEY = "xuper_local_profile_v1";
  var BLOCK = [/^la hija del mariachi\b/i, /^hija del mariachi\b/i];
  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }
  function isBlocked(title) {
    var text = normalize(title);
    if (!text) return false;
    for (var i = 0; i < BLOCK.length; i++) if (BLOCK[i].test(text)) return true;
    return false;
  }
  function prune() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.history)) return;
      var before = data.history.length;
      data.history = data.history.filter(function (entry) {
        return !isBlocked(entry && entry.title);
      });
      if (data.history.length !== before) {
        localStorage.setItem(KEY, JSON.stringify(data));
        try { console.log("[content-filter] historial depurado: " + (before - data.history.length)); } catch (_) {}
      }
    } catch (_) {}
  }
  prune();
  window.addEventListener("focus", prune);
  document.addEventListener("visibilitychange", prune);
})();
