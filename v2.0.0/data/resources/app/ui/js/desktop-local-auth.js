(function () {
  "use strict";
  /* Añade el token local a las peticiones a la API del servicio en
     127.0.0.1:8915. El token lo entrega el proceso principal a través de
     preload (xuperDesktopInfo.localApiToken). */
  var token = window.xuperDesktopInfo && window.xuperDesktopInfo.localApiToken || "";
  if (!token) return;
  var LOCAL = /^http:\/\/127\.0\.0\.1:8915(?:\/|$)/i;

  var originalFetch = window.fetch;
  if (typeof originalFetch === "function") {
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        if (LOCAL.test(url)) {
          init = init || {};
          var headers = new Headers(init.headers || (input && input.headers) || {});
          headers.set("X-Xuper-Token", token);
          init.headers = headers;
        }
      } catch (_) {}
      return originalFetch.call(this, input, init);
    };
  }

  if (window.XMLHttpRequest && XMLHttpRequest.prototype && XMLHttpRequest.prototype.open) {
    var originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
      var result = originalOpen.apply(this, arguments);
      try {
        if (LOCAL.test(String(url || ""))) this.setRequestHeader("X-Xuper-Token", token);
      } catch (_) {}
      return result;
    };
  }
})();
