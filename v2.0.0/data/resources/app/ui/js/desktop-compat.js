(function () {
  "use strict";
  window.__XUPER_DESKTOP__ = true;
  var info = {
    modelName: "Windows PC",
    manufacturer: "PC",
    platformVersionMajor: 10,
    screenWidth: (window.screen && window.screen.width) || window.innerWidth || 1920,
    screenHeight: (window.screen && window.screen.height) || window.innerHeight || 1080,
    uhd: ((window.screen && window.screen.width) || 0) >= 3800
  };
  window.PalmSystem = {
    identifier: "XuperTV-PC",
    deviceInfo: JSON.stringify(info),
    platformBack: function () {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", keyCode: 27, which: 27, bubbles: true }));
    }
  };
  window.webOSTV = { platformBack: window.PalmSystem.platformBack };
  window.webOS = {
    systemInfo: { version: "Windows 10/11", modelName: "Windows PC" },
    deviceInfo: function (callback) {
      if (typeof callback === "function") callback({
        version: "10.0", versionMajor: 10, sdkVersion: "10.0",
        modelName: "Windows PC", manufacturer: "PC", uhd: info.uhd
      });
    },
    platformBack: window.PalmSystem.platformBack
  };

  // app.js usa firstFocusable() en los fallbacks de foco de los dialogos,
  // pero la funcion no viene definida en el bundle. Sin esto, al abrir/cerrar
  // un dialogo sin elemento seleccionado se lanza un ReferenceError.
  function isVisible(node) {
    if (!node || !node.isConnected) return false;
    var style = window.getComputedStyle(node);
    if (!style || style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
    var rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  window.firstFocusable = function firstFocusable() {
    var nodes = document.querySelectorAll(".focusable, button, [tabindex]");
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.disabled || node.getAttribute("aria-hidden") === "true") continue;
      if (!isVisible(node)) continue;
      return node;
    }
    return null;
  };
})();
