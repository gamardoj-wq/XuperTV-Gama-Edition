(function () {
  "use strict";
  /* Gestor visual de canales IPTV: editar, ocultar, eliminar y restaurar.
     Los cambios los guarda el servicio en iptv-overrides.json; aquí solo se
     pinta la tabla y se envían las acciones. */

  var SERVICE = (window.XUPERTV_API && window.XUPERTV_API.devServiceUrl) || "http://127.0.0.1:8915";
  var state = { open: false, page: 1, pageSize: 30, query: "", filter: "all", columnId: "76182", total: 0, hasMore: false, stats: null, channels: [], loading: false };
  var overlay = null;
  var els = {};
  var xtreamById = {};

  /* Cuentas Xtream/M3U que la app guarda en localStorage (solo lectura: el
     gestor no modifica esa lista). */
  function readXtreamAddons() {
    try {
      var list = JSON.parse(localStorage.getItem("xuper_m3u_addons") || "[]");
      if (!Array.isArray(list)) return [];
      return list.filter(function (a) { return a && a.xtream && a.xtream.server; }).map(function (a, i) {
        return { id: String(a.id || ("xt" + i)), name: String(a.name || ("Xtream " + (a.xtream.user || ""))), xtream: a.xtream };
      });
    } catch (_) { return []; }
  }

  /* Favoritos: comparten el perfil de favoritos en vivo de la app
     (xuper_local_profile_v1). El Catálogo IPTV solo carga favoritos. */
  var PROFILE_KEY = "xuper_local_profile_v1";
  function favKey(ch) {
    return String((ch && (ch.channelCode || ch.streamUrl || ch.id || ch.index || ch.name)) || "");
  }
  function readFavProfile() {
    try {
      var p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      if (p && typeof p === "object") {
        if (!p.liveFavorites || typeof p.liveFavorites !== "object") p.liveFavorites = {};
        if (!p.liveFavoriteData || typeof p.liveFavoriteData !== "object") p.liveFavoriteData = {};
        return p;
      }
    } catch (_) {}
    return { liveFavorites: {}, liveFavoriteData: {} };
  }
  function favUrlOf(profile, key) {
    var d = profile.liveFavoriteData && profile.liveFavoriteData[key];
    var u = String((d && (d.streamUrl || d.url)) || "");
    if (!u && /^https?:\/\//i.test(key)) u = key;
    return u;
  }
  function favKeyMatchesChannel(p, key, ch) {
    if (!key || !p.liveFavorites[key]) return false;
    var cu = String((ch && (ch.streamUrl || ch.url)) || "").trim();
    var fu = favUrlOf(p, key);
    if (fu && cu) return fu === cu;
    return true;
  }
  function isFavoriteFallback(ch) {
    var p = readFavProfile(), key = favKey(ch);
    if (favKeyMatchesChannel(p, key, ch)) return true;
    var url = String((ch && (ch.streamUrl || ch.url)) || "").trim();
    if (!url) return false;
    for (var k in p.liveFavorites) {
      if (Object.prototype.hasOwnProperty.call(p.liveFavorites, k) && p.liveFavorites[k] && (k === url || favUrlOf(p, k) === url)) return true;
    }
    return false;
  }
  function favoriteSnapshot(ch) {
    var out = {};
    ["name", "logo", "group", "category", "streamUrl", "channelCode", "channelNumber", "isAddon", "now", "next", "time", "source", "index"].forEach(function (k) {
      if (ch && ch[k] !== undefined && ch[k] !== null) out[k] = ch[k];
    });
    if (!out.group && out.category) out.group = out.category;
    if (!out.category && out.group) out.category = out.group;
    return out;
  }
  function toggleFavoriteFallback(ch) {
    var p = readFavProfile(), key = favKey(ch);
    var url = String((ch && (ch.streamUrl || ch.url)) || "").trim(), matches = [];
    for (var k in p.liveFavorites) {
      if (!Object.prototype.hasOwnProperty.call(p.liveFavorites, k) || !p.liveFavorites[k]) continue;
      if (k === key) {
        if (favKeyMatchesChannel(p, k, ch)) matches.push(k);
      } else if (url && favUrlOf(p, k) === url) {
        matches.push(k);
      }
    }
    var on;
    if (matches.length) {
      matches.forEach(function (m) { delete p.liveFavorites[m]; delete p.liveFavoriteData[m]; });
      on = false;
    } else if (key) {
      p.liveFavorites[key] = true;
      p.liveFavoriteData[key] = favoriteSnapshot(ch);
      on = true;
    } else {
      on = false;
    }
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_) {}
    if (window.X) {
      try { window.X.liveFavorites = p.liveFavorites; window.X.liveFavoriteData = p.liveFavoriteData; } catch (_) {}
    }
    return on;
  }
  function isFavorite(ch) {
    var api = window.__xuper;
    if (api && typeof api.isFavorite === "function") {
      try { return !!api.isFavorite(ch); } catch (_) {}
    }
    return isFavoriteFallback(ch);
  }
  function toggleFavorite(ch) {
    var api = window.__xuper;
    if (api && typeof api.toggleFavorite === "function") {
      try { return !!api.toggleFavorite(ch); } catch (_) {}
    }
    return toggleFavoriteFallback(ch);
  }
  function favoriteCount() {
    var api = window.__xuper;
    var st = api && api.state;
    if (st && st.liveFavorites && typeof st.liveFavorites === "object") {
      var n = 0;
      for (var k in st.liveFavorites) if (Object.prototype.hasOwnProperty.call(st.liveFavorites, k) && st.liveFavorites[k]) n++;
      return n;
    }
    var p = readFavProfile(), c = 0;
    for (var k2 in p.liveFavorites) if (Object.prototype.hasOwnProperty.call(p.liveFavorites, k2) && p.liveFavorites[k2]) c++;
    return c;
  }

  function svc(method, payload) {
    return fetch(SERVICE + "/" + method + "?q=" + encodeURIComponent(JSON.stringify(payload || {})))
      .then(function (r) { return r.json(); });
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function snapshot(ch) {
    return { name: ch.name || "", category: ch.category || "", logo: ch.logo || "", streamUrl: ch.streamUrl || "", channelCode: ch.channelCode || "" };
  }

  function build() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.id = "iptvm-overlay";
    overlay.className = "iptvm-overlay";
    overlay.innerHTML =
      '<div class="iptvm-shell">' +
        '<div class="iptvm-head">' +
          '<div class="iptvm-title-wrap"><div class="iptvm-title">Gestor de canales IPTV</div><div class="iptvm-count" id="iptvm-count">Cargando canales.</div></div>' +
          '<select id="iptvm-column" class="iptvm-select" aria-label="Lista de canales"></select>' +
          '<div class="iptvm-tabs" id="iptvm-tabs">' +
            '<button type="button" class="iptvm-tab is-active" data-filter="all">Todos</button>' +
            '<button type="button" class="iptvm-tab" data-filter="edited">Editados</button>' +
            '<button type="button" class="iptvm-tab" data-filter="hidden">Ocultos y eliminados</button>' +
          '</div>' +
          '<input type="search" id="iptvm-search" class="iptvm-search" placeholder="Buscar por nombre, categoría, código o URL" autocomplete="off">' +
          '<button type="button" id="iptvm-close" class="iptvm-close" title="Cerrar (Esc)">×</button>' +
        '</div>' +
        '<div class="iptvm-body" id="iptvm-body"></div>' +
        '<div class="iptvm-foot">' +
          '<button type="button" class="iptvm-page-btn" id="iptvm-prev">‹ Anterior</button>' +
          '<span class="iptvm-page-info" id="iptvm-page">Página 1</span>' +
          '<button type="button" class="iptvm-page-btn" id="iptvm-next">Siguiente ›</button>' +
        '</div>' +
      '</div>' +
      '<div class="iptvm-dialog" id="iptvm-edit">' +
        '<div class="iptvm-dialog-box">' +
          '<div class="iptvm-dialog-title">Editar canal</div>' +
          '<label class="iptvm-field">Nombre<input id="iptvm-f-name" type="text" maxlength="120"></label>' +
          '<label class="iptvm-field">Categoría<input id="iptvm-f-category" type="text" maxlength="80"></label>' +
          '<label class="iptvm-field">Logo (URL)<input id="iptvm-f-logo" type="text" maxlength="500"></label>' +
          '<label class="iptvm-field">URL del stream<input id="iptvm-f-url" type="text" maxlength="1000"></label>' +
          '<div class="iptvm-dialog-actions">' +
            '<button type="button" class="iptvm-btn" id="iptvm-edit-cancel">Cancelar</button>' +
            '<button type="button" class="iptvm-btn is-primary" id="iptvm-edit-save">Guardar</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="iptvm-dialog" id="iptvm-confirm">' +
        '<div class="iptvm-dialog-box is-small">' +
          '<div class="iptvm-dialog-title" id="iptvm-confirm-title">Confirmar</div>' +
          '<div class="iptvm-dialog-text" id="iptvm-confirm-text"></div>' +
          '<div class="iptvm-dialog-actions">' +
            '<button type="button" class="iptvm-btn" id="iptvm-confirm-cancel">Cancelar</button>' +
            '<button type="button" class="iptvm-btn is-danger" id="iptvm-confirm-ok">Aceptar</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById("app").appendChild(overlay);

    els.body = document.getElementById("iptvm-body");
    els.count = document.getElementById("iptvm-count");
    els.page = document.getElementById("iptvm-page");
    els.prev = document.getElementById("iptvm-prev");
    els.next = document.getElementById("iptvm-next");
    els.search = document.getElementById("iptvm-search");
    els.column = document.getElementById("iptvm-column");
    els.tabs = document.getElementById("iptvm-tabs");
    els.edit = document.getElementById("iptvm-edit");
    els.confirm = document.getElementById("iptvm-confirm");

    document.getElementById("iptvm-close").addEventListener("click", close);
    els.prev.addEventListener("click", function () { if (state.page > 1) loadPage(state.page - 1); });
    els.next.addEventListener("click", function () { if (state.hasMore) loadPage(state.page + 1); });
    els.column.addEventListener("change", function () {
      state.columnId = els.column.value || "76182";
      state.query = "";
      els.search.value = "";
      loadPage(1);
    });
    var searchTimer = null;
    els.search.addEventListener("input", function () {
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.query = els.search.value || ""; loadPage(1); }, 350);
    });
    els.tabs.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest(".iptvm-tab");
      if (!btn) return;
      var all = els.tabs.querySelectorAll(".iptvm-tab");
      for (var i = 0; i < all.length; i++) all[i].classList.remove("is-active");
      btn.classList.add("is-active");
      state.filter = btn.getAttribute("data-filter") || "all";
      loadPage(1);
    });
    els.body.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest("[data-act]");
      if (!btn) return;
      var row = btn.closest(".iptvm-row");
      if (!row) return;
      var ch = (state.channels || []).filter(function (x) { return x._key === row.getAttribute("data-key"); })[0] || {};
      var act = btn.getAttribute("data-act");
      if (act === "fav") toggleFavoriteRow(ch, row);
      else if (act === "edit") openEdit(ch);
      else if (act === "hide") openConfirm("hide", ch);
      else if (act === "delete") openConfirm("delete", ch);
      else if (act === "restore") restore(ch);
    });
    document.getElementById("iptvm-edit-cancel").addEventListener("click", function () { els.edit.classList.remove("is-open"); });
    document.getElementById("iptvm-edit-save").addEventListener("click", saveEdit);
    document.getElementById("iptvm-confirm-cancel").addEventListener("click", function () { els.confirm.classList.remove("is-open"); });
    document.getElementById("iptvm-confirm-ok").addEventListener("click", doConfirmed);
    overlay.addEventListener("keydown", function (ev) {
      ev.stopPropagation();
      if (ev.key === "Escape") {
        if (els.edit.classList.contains("is-open")) els.edit.classList.remove("is-open");
        else if (els.confirm.classList.contains("is-open")) els.confirm.classList.remove("is-open");
        else close();
      }
    }, true);
    window.addEventListener("keydown", function (ev) {
      if (!state.open) return;
      if (ev.key === "Escape") {
        if (els.edit.classList.contains("is-open")) els.edit.classList.remove("is-open");
        else if (els.confirm.classList.contains("is-open")) els.confirm.classList.remove("is-open");
        else close();
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    }, true);
  }

  function open() {
    build();
    state.open = true;
    overlay.classList.add("is-open");
    loadCategories(true);
  }
  function close() {
    state.open = false;
    if (overlay) {
      els.edit.classList.remove("is-open");
      els.confirm.classList.remove("is-open");
      overlay.classList.remove("is-open");
    }
    /* Si el panel de canales de la TV estaba abierto, recargar su lista para
       que refleje los cambios hechos en el gestor. */
    try {
      var panel = document.getElementById("player-channels");
      var pill = document.querySelector("#player-channels .pc-cat-pill.is-selected");
      if (panel && panel.classList.contains("is-active") && pill) {
        if (typeof pill._activate === "function") pill._activate();
        else pill.click();
      }
    } catch (_) {}
  }

  /* Carga las listas/columnas disponibles (portal y fuentes M3U propias) y
     abre el gestor en la misma que esté seleccionada en el panel de canales. */
  function loadCategories(reset) {
    svc("liveCategories", {}).then(function (res) {
      var cats = (res && res.categories) || [];
      var html = "", seen = {};
      cats.forEach(function (cat) {
        var id = String(cat && (cat.id || cat.code) || "");
        if (!id || seen[id]) return;
        seen[id] = 1;
        html += '<option value="' + esc(id) + '">' + esc(cat.name || id) + '</option>';
      });
      xtreamById = {};
      readXtreamAddons().forEach(function (addon) {
        var value = "xtream:" + addon.id;
        if (seen[value]) return;
        seen[value] = 1;
        xtreamById[value] = addon;
        html += '<option value="' + esc(value) + '">★ ' + esc(addon.name) + ' (Xtream)</option>';
      });
      if (!seen[state.columnId]) html = '<option value="' + esc(state.columnId) + '">Todos</option>' + html;
      els.column.innerHTML = html;
      if (reset) {
        var pill = document.querySelector("#player-channels .pc-cat-pill.is-selected");
        var catObj = pill && pill._cat;
        if (catObj && typeof catObj === "object" && (catObj.id || catObj.code)) {
          state.columnId = String(catObj.id || catObj.code);
        } else {
          var idx = pill && pill._idx !== undefined ? Number(pill._idx) : -1;
          if (idx >= 0 && cats[idx] && (cats[idx].id || cats[idx].code)) {
            state.columnId = String(cats[idx].id || cats[idx].code);
          } else {
            var txt = pill ? String(pill.textContent || "").trim() : "";
            var match = txt ? cats.filter(function (cat) { return String(cat && cat.name || "").trim() === txt; })[0] : null;
            if (match && (match.id || match.code)) state.columnId = String(match.id || match.code);
          }
        }
        /* Si el panel de Xtream está abierto, manda la cuenta que se está
           viendo allí, aunque el panel de canales de la TV esté en "Todos". */
        try {
          var xs = window.__xuperXtream && typeof window.__xuperXtream.get === "function" ? window.__xuperXtream.get() : null;
          if (xs && xs.open && xs.account) {
            var addon = readXtreamAddons().filter(function (a) { return a.name === xs.account; })[0];
            if (addon) state.columnId = "xtream:" + addon.id;
          }
        } catch (_) {}
      }
      if (!seen[state.columnId]) {
        var extra = document.createElement("option");
        extra.value = state.columnId;
        extra.textContent = "Lista seleccionada (" + state.columnId + ")";
        els.column.appendChild(extra);
      }
      els.column.value = state.columnId;
      if (els.column.value !== state.columnId && els.column.options.length) {
        state.columnId = els.column.options[0].value;
        els.column.value = state.columnId;
      }
      loadPage(1);
    }).catch(function () { loadPage(1); });
  }

  function loadPage(page) {
    if (!overlay) return;
    state.page = Math.max(1, page || 1);
    state.loading = true;
    els.body.innerHTML = '<div class="iptvm-loading">Cargando canales.</div>';
    var payload = { page: state.page, pageSize: state.pageSize, query: state.query, filter: state.filter };
    if (/^xtream:/.test(state.columnId)) {
      var addon = xtreamById[state.columnId];
      if (!addon) {
        els.body.innerHTML = '<div class="iptvm-loading">La cuenta Xtream ya no está disponible.</div>';
        return;
      }
      payload.xtream = addon.xtream;
    } else {
      payload.columnId = state.columnId;
    }
    svc("iptvChannels", payload)
      .then(function (res) {
        state.loading = false;
        if (!res || res.returnValue === false) {
          els.body.innerHTML = '<div class="iptvm-loading">No se pudo cargar: ' + esc((res && res.errorText) || "error del servicio") + '</div>';
          return;
        }
        state.channels = res.channels || [];
        state.total = Number(res.total || 0);
        state.hasMore = !!res.hasMore;
        state.stats = res.stats || null;
        state._res = res;
        renderRows();
        renderCount(res);
        els.page.textContent = state.filter === "hidden" ? state.total + " en la papelera" : "Página " + state.page + " · " + state.total + " canales";
        els.prev.disabled = state.page <= 1;
        els.next.disabled = !state.hasMore;
      })
      .catch(function (err) {
        state.loading = false;
        els.body.innerHTML = '<div class="iptvm-loading">Error de conexión: ' + esc(err && err.message || err) + '</div>';
      });
  }

  function renderCount(res) {
    var st = state.stats || {};
    if (state.filter === "hidden") {
      els.count.textContent = (st.hidden || 0) + " ocultos · " + (st.deleted || 0) + " eliminados · " + (st.edited || 0) + " editados";
      return;
    }
    els.count.textContent = (res.sourceTotal || 0) + " canales en la fuente · " + (st.edited || 0) + " editados · " + (st.hidden || 0) + " ocultos · " + (st.deleted || 0) + " eliminados · " + favoriteCount() + " favoritos";
  }

  function renderRows() {
    if (!state.channels.length) {
      els.body.innerHTML = '<div class="iptvm-loading">Sin canales para este filtro.</div>';
      return;
    }
    var frag = document.createDocumentFragment();
    state.channels.forEach(function (ch) {
      ch._fav = isFavorite(ch);
      var row = document.createElement("div");
      row.className = "iptvm-row";
      row.setAttribute("data-key", ch._key || "");
      var badges = "";
      if (ch._fav) badges += '<span class="iptvm-badge is-fav">FAVORITO</span>';
      if (ch._ov && ch._ov.edited) badges += '<span class="iptvm-badge is-edited">EDITADO</span>';
      if (ch._ov && ch._ov.hidden) badges += '<span class="iptvm-badge is-hidden">OCULTO</span>';
      if (ch._ov && ch._ov.deleted) badges += '<span class="iptvm-badge is-deleted">ELIMINADO</span>';
      var actions = state.filter === "hidden"
        ? '<button type="button" class="iptvm-act" data-act="restore">Restaurar</button>'
        : '<button type="button" class="iptvm-act iptvm-fav' + (ch._fav ? " is-fav" : "") + '" data-act="fav" aria-pressed="' + (ch._fav ? "true" : "false") + '" title="' + (ch._fav ? "Quitar de favoritos" : "Agregar a favoritos") + '">' + (ch._fav ? "★ Favorito" : "☆ Añadir a favoritos") + '</button>' +
          '<button type="button" class="iptvm-act" data-act="edit">Editar</button>' +
          '<button type="button" class="iptvm-act" data-act="hide">Ocultar</button>' +
          '<button type="button" class="iptvm-act is-danger" data-act="delete">Eliminar</button>';
      row.innerHTML =
        '<div class="iptvm-logo-wrap"><img class="iptvm-logo" alt="" loading="lazy" src="' + esc(ch.logo || "") + '" onerror="this.style.visibility=\'hidden\'"></div>' +
        '<div class="iptvm-info"><div class="iptvm-name">' + esc(ch.name || "Canal sin nombre") + '</div>' +
          '<div class="iptvm-sub">' + esc(ch.category || "Sin categoría") + (ch.channelCode ? ' · ' + esc(ch.channelCode) : "") + '</div></div>' +
        '<div class="iptvm-badges">' + badges + '</div>' +
        '<div class="iptvm-actions">' + actions + '</div>';
      frag.appendChild(row);
    });
    els.body.innerHTML = "";
    els.body.appendChild(frag);
  }

  var editing = null;
  function openEdit(ch) {
    editing = ch;
    document.getElementById("iptvm-f-name").value = ch.name || "";
    document.getElementById("iptvm-f-category").value = ch.category || "";
    document.getElementById("iptvm-f-logo").value = ch.logo || "";
    document.getElementById("iptvm-f-url").value = ch.streamUrl || "";
    els.edit.classList.add("is-open");
  }
  function saveEdit() {
    if (!editing) return;
    var patch = {
      name: document.getElementById("iptvm-f-name").value.trim(),
      category: document.getElementById("iptvm-f-category").value.trim(),
      logo: document.getElementById("iptvm-f-logo").value.trim(),
      streamUrl: document.getElementById("iptvm-f-url").value.trim()
    };
    svc("iptvUpdateChannel", { key: editing._key, patch: patch, snapshot: snapshot(editing) }).then(function () {
      els.edit.classList.remove("is-open");
      loadPage(state.page);
    });
  }

  var pendingAction = null;
  function openConfirm(kind, ch) {
    pendingAction = { kind: kind, ch: ch };
    document.getElementById("iptvm-confirm-title").textContent = kind === "delete" ? "Eliminar canal" : "Ocultar canal";
    document.getElementById("iptvm-confirm-text").textContent = kind === "delete"
      ? 'Se quitará "' + (ch.name || "") + '" de la lista. Podrás restaurarlo desde "Ocultos y eliminados".'
      : 'Se ocultará "' + (ch.name || "") + '". Podrás restaurarlo desde "Ocultos y eliminados".';
    var ok = document.getElementById("iptvm-confirm-ok");
    ok.className = "iptvm-btn " + (kind === "delete" ? "is-danger" : "is-primary");
    els.confirm.classList.add("is-open");
  }
  function doConfirmed() {
    if (!pendingAction) return;
    var act = pendingAction.kind === "delete" ? "iptvDeleteChannel" : "iptvHideChannel";
    var ch = pendingAction.ch;
    pendingAction = null;
    svc(act, { key: ch._key, snapshot: snapshot(ch) }).then(function () {
      els.confirm.classList.remove("is-open");
      loadPage(state.page);
    });
  }
  function restore(ch) {
    svc("iptvRestoreChannel", { key: ch._key }).then(function () { loadPage(state.page); });
  }
  function toggleFavoriteRow(ch, row) {
    var on = toggleFavorite(ch);
    ch._fav = on;
    var btn = row.querySelector('[data-act="fav"]');
    if (btn) {
      btn.classList.toggle("is-fav", on);
      btn.textContent = on ? "★ Favorito" : "☆ Añadir a favoritos";
      btn.title = on ? "Quitar de favoritos" : "Agregar a favoritos";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    var badges = row.querySelector(".iptvm-badges");
    if (badges) {
      var badge = badges.querySelector(".iptvm-badge.is-fav");
      if (on && !badge) {
        badge = document.createElement("span");
        badge.className = "iptvm-badge is-fav";
        badge.textContent = "FAVORITO";
        badges.appendChild(badge);
      } else if (!on && badge) {
        badge.parentNode.removeChild(badge);
      }
    }
    if (state._res) renderCount(state._res);
  }

  /* Botón de acceso dentro de Ajustes → Agregar API / M3U. */
  function mountLauncher() {
    var panel = document.querySelector("#screen-settings .addons-panel");
    if (!panel || document.getElementById("iptvm-launch")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "iptvm-launch";
    btn.className = "account-action-btn focusable";
    btn.innerHTML = "<span>Gestionar canales IPTV</span>";
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      open();
    });
    var box = panel.querySelector(".custom-src-box");
    if (box && box.parentNode === panel) panel.insertBefore(btn, box.nextSibling);
    else panel.insertBefore(btn, panel.firstChild);
  }

  /* Botón flotante en la pantalla de inicio para que el gestor sea visible
     sin tener que entrar en Ajustes. */
  function mountHomeFab() {
    var home = document.getElementById("screen-home");
    if (!home || document.getElementById("iptvm-fab")) return;
    var fab = document.createElement("button");
    fab.type = "button";
    fab.id = "iptvm-fab";
    fab.className = "desktop-catalog-fab iptvm-fab";
    fab.textContent = "Gestionar canales IPTV";
    fab.addEventListener("click", function (ev) {
      ev.stopPropagation();
      open();
    });
    home.appendChild(fab);
  }
  function mountAll() {
    mountHomeFab();
    mountLauncher();
  }
  setInterval(mountAll, 2000);
  document.addEventListener("DOMContentLoaded", mountAll);
  if (document.readyState !== "loading") mountAll();

  window.__xuperIptvManager = { open: open, close: close };
})();
