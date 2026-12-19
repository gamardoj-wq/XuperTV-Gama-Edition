(function () {
  "use strict";
  /* Botón para ocultar/mostrar el menú lateral izquierdo del inicio.
     El estado se guarda en localStorage y se aplica con una clase en
     #screen-home, de modo que los re-enfoques de app.js no vuelvan a abrirlo. */
  var KEY = "xuper_sidebar_hidden_v1";
  var ICON_VISIBLE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h22M5 16h22M5 24h22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  var ICON_HIDDEN = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5l12 11-12 11z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';
  var btn = null;
  var hidden = false;

  function read() {
    try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function write(value) {
    try { localStorage.setItem(KEY, value ? "1" : "0"); } catch (e) {}
  }
  function firstVisible(selector) {
    var list = document.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.width > 2 && r.height > 2) return list[i];
    }
    return null;
  }
  function apply(value, focusButton) {
    hidden = !!value;
    var home = document.getElementById("screen-home");
    if (home) home.classList.toggle("sidebar-hidden", hidden);
    if (btn) {
      btn.setAttribute("aria-pressed", hidden ? "true" : "false");
      btn.setAttribute("aria-label", hidden ? "Mostrar menú lateral" : "Ocultar menú lateral");
      var icon = btn.querySelector(".toggle-icon");
      var label = btn.querySelector(".toggle-label");
      if (icon) icon.innerHTML = hidden ? ICON_HIDDEN : ICON_VISIBLE;
      if (label) label.textContent = hidden ? "Mostrar" : "Ocultar";
    }
    if (focusButton && window.__xuper && typeof window.__xuper.focus === "function") {
      try { window.__xuper.focus(btn); } catch (e) {}
    }
  }
  function toggle() {
    write(!hidden);
    apply(!hidden, true);
  }
  function ensure() {
    var home = document.getElementById("screen-home");
    if (!home || document.getElementById("sidebar-toggle")) {
      if (btn) apply(read(), false);
      return;
    }
    btn = document.createElement("button");
    btn.id = "sidebar-toggle";
    btn.className = "sidebar-toggle focusable";
    btn.type = "button";
    btn.innerHTML = '<span class="toggle-icon">' + ICON_VISIBLE + '</span><span class="toggle-label">Ocultar</span>';
    btn._activate = toggle;
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
    btn._onMove = function (direction) {
      var target = null;
      if (direction === "right") target = firstVisible("#home-notify .focusable");
      else if (direction === "down") target = hidden ? firstVisible(".home-page.is-current .focusable") : firstVisible("#home-tabs .tab-item");
      if (target && window.__xuper && typeof window.__xuper.focus === "function") {
        try { window.__xuper.focus(target); return true; } catch (e) {}
      }
      return true;
    };
    home.appendChild(btn);
    apply(read(), false);
  }

  window.__xuperSidebarToggle = {
    get: function () { return { hidden: hidden }; },
    set: function (value) { write(!!value); apply(!!value, false); },
    toggle: toggle
  };

  var attempts = 0;
  (function retry() {
    ensure();
    if (document.getElementById("sidebar-toggle")) return;
    if (attempts++ < 60) setTimeout(retry, 250);
  })();
})();
