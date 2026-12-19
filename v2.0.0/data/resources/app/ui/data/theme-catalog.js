(function () {
  "use strict";
  /* Aplica las filas estacionales del backend reubicando títulos existentes
     al frente del catálogo. No elimina nada: solo cambia su fila mientras el
     tema está activo. */
  var SERVICE = "http://127.0.0.1:8915";
  var xhr = new XMLHttpRequest();
  xhr.open("GET", SERVICE + "/themeApi?q=" + encodeURIComponent(JSON.stringify({ op: "catalogHome" })), false);
  try {
    xhr.send(null);
  } catch (e) {
    return;
  }
  if (xhr.status !== 200) return;
  var data = null;
  try { data = JSON.parse(xhr.responseText || "null"); } catch (e) { return; }
  var rails = data && data.seasonalRails || [];
  if (!rails.length) return;
  /* Se aplican también después de arrancar, sobre la lista final. */
  window.__XUPER_SEASONAL_RAILS = rails;
  if (!window.XUPERTV_PORTAL || !Array.isArray(window.XUPERTV_PORTAL.items)) return;
  var list = window.XUPERTV_PORTAL.items;
  var moved = {};
  var pending = [];
  rails.forEach(function (rail) {
    (rail.items || []).forEach(function (ref) {
      var id = String(ref && ref.id || "");
      if (!id || moved[id]) return;
      moved[id] = true;
      pending.push({ id: id, row: rail.title, badge: rail.badge });
    });
  });
  function normalize(value) {
    var text = String(value || "").toLowerCase();
    try { return text.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) { return text; }
  }
  function mark(item, target) {
    item.row = target.row;
    var categories = String(item.category || "").split(",").filter(Boolean);
    if (categories.indexOf("destacado") < 0) categories.push("destacado");
    item.category = categories.join(",");
    if (target.badge) item.badge = target.badge;
  }
  /* De atrás hacia delante para que el orden final sea el de los raíles. */
  for (var p = pending.length - 1; p >= 0; p--) {
    var target = pending[p];
    var index = -1;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i] && list[i].id) === target.id) { index = i; break; }
    }
    if (index < 0) continue;
    var item = list.splice(index, 1)[0];
    mark(item, target);
    /* El catálogo deduplica por título: se marca también cada variante para
       que la fila estacional sobreviva a la deduplicación. */
    var key = normalize(item.title);
    if (key) {
      for (var j = 0; j < list.length; j++) {
        if (list[j] && normalize(list[j].title) === key) mark(list[j], target);
      }
    }
    list.unshift(item);
  }
})();
