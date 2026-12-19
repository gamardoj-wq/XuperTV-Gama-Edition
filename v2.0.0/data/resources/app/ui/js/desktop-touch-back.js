(function () {
  "use strict";
  /* ==========================================================================
     BOTÓN GLOBAL «← Volver» Y SOPORTE TÁCTIL
     - Muestra un botón «← Volver» accesible en Detalle, Búsqueda, Ajustes y TV
       en vivo (no hace falta la tecla ESC).
     - Detecta pantallas táctiles en Windows y activa la clase "stv-touch-device".
     - Permite arrastrar con el ratón/dedo la barra de secciones (#home-tabs).
     Portado de XuperTV-webOS-Desktop (Jeremy200045) y recortado a lo que usa
     esta app.
     ========================================================================== */

  var backBtn = null;

  function triggerBack() {
    /* Diálogo de Subtítulos/Audio abierto: lo cierra primero. */
    var dpsDlg = document.getElementById("dialog-playsettings");
    if (dpsDlg && dpsDlg.classList.contains("is-open")) {
      var exitDps = document.getElementById("dps-btn-exit");
      if (exitDps) { exitDps.click(); return; }
    }
    var psv = document.getElementById("player-playsetting-view");
    if (psv && psv.classList.contains("is-active")) {
      var psvExit = document.getElementById("psv-btn-exit") || document.getElementById("psv-btn-config");
      if (psvExit) { psvExit.click(); return; }
    }
    /* Escape estándar: app.js lo maneja en todas las pantallas. */
    var ev = new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true
    });
    document.dispatchEvent(ev);
  }

  function shouldShowGlobalBack() {
    var detail = document.getElementById("screen-detail");
    var search = document.getElementById("screen-search");
    var settings = document.getElementById("screen-settings");
    var player = document.getElementById("screen-player");
    if (detail && detail.classList.contains("is-active")) return true;
    if (search && search.classList.contains("is-active")) return true;
    if (settings && settings.classList.contains("is-active")) return true;
    if (player && player.classList.contains("is-active") && !player.classList.contains("is-mini")) return true;
    return false;
  }

  function syncBackButton() {
    if (!backBtn) return;
    backBtn.classList.toggle("is-visible", shouldShowGlobalBack());
  }

  function bindHorizontalDrag(selector) {
    var el = document.querySelector(selector);
    if (!el || el.dataset.stvDragBound === "1") return;
    el.dataset.stvDragBound = "1";
    var down = false, startX = 0, startLeft = 0, moved = false;
    el.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      down = true; moved = false;
      startX = ev.clientX;
      startLeft = el.scrollLeft;
      el.style.cursor = "grabbing";
    });
    window.addEventListener("pointermove", function (ev) {
      if (!down) return;
      var dx = ev.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      if (moved) el.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!down) return;
      down = false;
      el.style.cursor = "";
    });
    el.addEventListener("click", function (ev) {
      if (moved) {
        ev.preventDefault();
        ev.stopPropagation();
        moved = false;
      }
    }, true);
    el.addEventListener("wheel", function (ev) {
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
        el.scrollLeft += ev.deltaY;
        ev.preventDefault();
      }
    }, { passive: false });
  }

  function mount() {
    var app = document.getElementById("app") || document.body;
    if (!app || document.getElementById("stv-global-back")) return;
    var hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
    if (hasTouch) document.body.classList.add("stv-touch-device");
    window.addEventListener("pointerdown", function (ev) {
      if (ev && ev.pointerType === "touch") document.body.classList.add("stv-touch-device");
    }, { passive: true });

    backBtn = document.createElement("button");
    backBtn.id = "stv-global-back";
    backBtn.type = "button";
    backBtn.className = "stv-global-back";
    backBtn.innerHTML = '<span class="stv-gb-arrow">←</span><span>Volver</span>';
    backBtn.title = "Volver atrás";
    backBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      triggerBack();
    });
    app.appendChild(backBtn);

    setInterval(function () {
      var sp = document.getElementById("screen-player");
      var isFullVideo = !!(sp && sp.classList.contains("is-active") && !sp.classList.contains("is-mini"));
      document.body.classList.toggle("stv-video-fullscreen", isFullVideo);
      if (isFullVideo) return;
      syncBackButton();
      bindHorizontalDrag("#home-tabs");
    }, 300);
    syncBackButton();
    bindHorizontalDrag("#home-tabs");
  }

  window.__xuperTriggerBack = triggerBack;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
