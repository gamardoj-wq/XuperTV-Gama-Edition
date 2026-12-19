(function () {
  "use strict";
  /* Marca de la pantalla de inicio:
     - Etiqueta visible bajo cada icono de la barra superior.
     - Firma al pie del menú lateral (XuPer Tv Gama Edition 2.0 + crédito). */
  var LABELS = {
    search: "Buscar",
    filter: "Filtrar",
    history: "Historial",
    favorite: "Favoritos",
    allchannels: "Canales",
    catalogall: "IPTV",
    personal: "Opciones"
  };

  function labelFor(item) {
    if (item.id === "xt-entry") return "Xtream";
    for (var key in LABELS) {
      if (Object.prototype.hasOwnProperty.call(LABELS, key) && item.classList.contains(key)) return LABELS[key];
    }
    return item.getAttribute("aria-label") || "";
  }

  function labelNotify() {
    var notify = document.getElementById("home-notify");
    if (!notify) return;
    Array.prototype.forEach.call(notify.querySelectorAll(".notify-item"), function (item) {
      if (item.querySelector(".n-label")) return;
      var text = labelFor(item);
      if (!text) return;
      var span = document.createElement("span");
      span.className = "n-label";
      span.textContent = text;
      item.appendChild(span);
    });
  }

  function addTopCredit() {
    var credit = document.querySelector(".home-port-credit");
    if (!credit || credit.querySelector(".port-credit-author")) return;
    var line = document.createElement("span");
    line.className = "port-credit-author";
    line.textContent = "Creado por Javier Gamardo · 100% gratis";
    credit.appendChild(line);
  }

  function watch(id, run) {
    var node = document.getElementById(id);
    if (!node) return;
    run();
    if (!window.MutationObserver) return;
    var scheduled = false;
    new window.MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        run();
      }, 80);
    }).observe(node, { childList: true });
  }

  watch("home-notify", labelNotify);
  addTopCredit();
})();
