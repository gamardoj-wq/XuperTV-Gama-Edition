(function () {
  "use strict";
  /* Desplazamiento automático de las filas del catálogo al pasar el ratón:
     - Sin botones. La fila se desliza sola mientras el puntero está encima.
     - Por defecto avanza hacia la izquierda (el contenido sale por la izquierda
       y entra por la derecha) y, al llegar a un extremo, continúa por el otro.
     - Si el puntero está en el cuarto izquierdo de la fila, retrocede.
     - Solo ratón: no altera el foco ni la navegación de la app. */
  var hoverRail = null;
  var pointerX = 0;
  var raf = null;
  var SPEED = 2;

  function direction(rail) {
    var rect = rail.getBoundingClientRect();
    var ratio = rect.width ? (pointerX - rect.left) / rect.width : 0.5;
    return ratio < 0.25 ? -1 : 1;
  }
  function tick() {
    raf = null;
    if (!hoverRail || !hoverRail.isConnected || !eligible(hoverRail)) { hoverRail = null; return; }
    var rail = hoverRail;
    var max = rail.scrollWidth - rail.clientWidth;
    if (max > 8) {
      var next = rail.scrollLeft + direction(rail) * SPEED;
      if (next > max) next = 0;
      if (next < 0) next = max;
      rail.scrollLeft = next;
    }
    raf = window.requestAnimationFrame(tick);
  }
  function inHome(rail) {
    try { return !!(rail && rail.closest && rail.closest("#screen-home")); } catch (_) { return false; }
  }
  function eligible(rail) {
    if (!rail) return false;
    if (rail.classList && rail.classList.contains("detail-grid")) return true;
    return inHome(rail);
  }
  function start(rail) {
    if (!eligible(rail)) return;
    hoverRail = rail;
    if (!raf) raf = window.requestAnimationFrame(tick);
  }
  function stop() {
    hoverRail = null;
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = null;
    }
  }
  function bind(rail) {
    if (!rail || rail.__autoScrollBound || !eligible(rail)) return;
    rail.__autoScrollBound = true;
    rail.addEventListener("mouseenter", function (e) {
      pointerX = e.clientX;
      start(rail);
    });
    rail.addEventListener("mousemove", function (e) {
      pointerX = e.clientX;
      if (!hoverRail) start(rail);
    });
    rail.addEventListener("mouseleave", stop);
  }
  function scan() {
    var rails = document.querySelectorAll(".catalog-rail, .detail-grid");
    for (var i = 0; i < rails.length; i++) bind(rails[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan);
  else scan();
  if (window.MutationObserver) {
    try { new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); } catch (_) {}
  }
  window.addEventListener("blur", stop);
})();
