"use strict";

/*
 * Fuentes de anime/dorama para XuperTV.
 * - TioAnime: catálogo, episodios y resolvedor de hosts (YourUpload).
 * - DoramasYT: catálogo de doramas (enlaces de origen).
 * Los enlaces de vídeo se resuelven al reproducir; nunca se guardan en el catálogo.
 */

var http = require("http");
var https = require("https");
var urlmod = require("url");
var zlib = require("zlib");

var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function requestText(target, headers, cb, redirects) {
  redirects = redirects || 0;
  if (redirects > 4) return cb(new Error("demasiadas redirecciones"));
  var parsed = urlmod.parse(target);
  var mod = parsed.protocol === "https:" ? https : http;
  var options = {
    headers: Object.assign({ "User-Agent": UA, Accept: "text/html,*/*", "Accept-Encoding": "gzip" }, headers || {})
  };
  var req = mod.get(target, options, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      return requestText(urlmod.resolve(target, res.headers.location), headers, cb, redirects + 1);
    }
    if (res.statusCode !== 200) {
      res.resume();
      return cb(new Error("HTTP " + res.statusCode + " en " + parsed.hostname));
    }
    var chunks = [];
    res.on("data", function (d) { chunks.push(d); });
    res.on("end", function () {
      var buf = Buffer.concat(chunks);
      var enc = String(res.headers["content-encoding"] || "").toLowerCase();
      try {
        if (enc === "gzip") buf = zlib.gunzipSync(buf);
        else if (enc === "deflate") buf = zlib.inflateSync(buf);
      } catch (e) {}
      cb(null, buf.toString("utf8"));
    });
  });
  req.on("error", cb);
  req.setTimeout(25000, function () {
    try { req.destroy(); } catch (e) {}
    cb(new Error("tiempo agotado conectando con " + parsed.hostname));
  });
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function absolute(base, value) {
  try { return new URL(value, base).href; } catch (e) { return ""; }
}

function tioCatalog(page, cb, query) {
  page = Math.max(1, Number(page) || 1);
  var q = String(query || "").trim();
  var params = [];
  if (q) params.push("q=" + encodeURIComponent(q));
  if (page > 1) params.push("page=" + page);
  requestText("https://tioanime.com/directorio" + (params.length ? "?" + params.join("&") : ""), null, function (err, html) {
    if (err) return cb(err);
    var items = [];
    var re = /<article class="anime">\s*<a href="([^"]+)">[\s\S]*?<img src="([^"]+)"[\s\S]*?<h3 class="title">([\s\S]*?)<\/h3>/g;
    var m;
    while ((m = re.exec(html)) !== null) {
      var link = absolute("https://tioanime.com", m[1]);
      var slug = (link.match(/\/anime\/([^/?#]+)/) || [])[1] || String(items.length);
      var title = decodeEntities(m[3]);
      items.push({
        id: "au_tio_" + slug,
        title: title,
        poster: absolute("https://tioanime.com", m[2]),
        url: link,
        source: "tioanime",
        kind: "serie",
        year: "-",
        score: "-"
      });
    }
    cb(null, { page: page, items: items });
  });
}

function tioEpisodes(animeUrl, cb) {
  requestText(animeUrl, null, function (err, html) {
    if (err) return cb(err);
    var info = /var anime_info\s*=\s*\[([\s\S]*?)\];/.exec(html);
    var eps = /var episodes\s*=\s*\[([^\]]*)\]/.exec(html);
    if (!info || !eps) return cb(new Error("TioAnime no devolvió la lista de episodios"));
    var meta = info[1].split(",").map(function (part) { return part.trim().replace(/^"|"$/g, ""); });
    var slug = meta[1] || "";
    var title = meta[2] || "";
    if (!slug) return cb(new Error("TioAnime sin identificador de serie"));
    var numbers = eps[1].split(",").map(function (n) { return Number(String(n).trim()); }).filter(function (n) { return n > 0; });
    var items = numbers.map(function (number) {
      return {
        number: number,
        title: title + " · Episodio " + number,
        url: "https://tioanime.com/ver/" + slug + "-" + number
      };
    });
    cb(null, { title: title, slug: slug, episodes: items });
  });
}

function tioServers(episodeUrl, cb) {
  requestText(episodeUrl, null, function (err, html) {
    if (err) return cb(err);
    var match = /var videos\s*=\s*(\[[\s\S]*?\]);/.exec(html);
    if (!match) return cb(new Error("El episodio no tiene servidores"));
    var list = [];
    try {
      list = JSON.parse(match[1].replace(/\\\//g, "/"));
    } catch (e) {
      return cb(new Error("No se pudieron leer los servidores"));
    }
    cb(null, list.map(function (entry) {
      return { server: String(entry[0] || ""), url: String(entry[1] || "") };
    }).filter(function (entry) { return /^https?:\/\//i.test(entry.url); }));
  });
}

function resolveYourUpload(embedUrl, cb) {
  requestText(embedUrl, { Referer: "https://www.yourupload.com/" }, function (err, html) {
    if (err) return cb(err);
    var match = /file\s*:\s*["'](https?:\/\/[^"']+\.mp4[^"']*)["']/i.exec(html) || /(https?:\/\/[^"'\s]+\.mp4[^"'\s]*)/i.exec(html);
    if (!match) return cb(new Error("YourUpload no expuso el vídeo"));
    cb(null, {
      url: match[1],
      mime: "video/mp4",
      headers: { Referer: "https://www.yourupload.com/", "User-Agent": UA }
    });
  });
}

function resolveVoe(embedUrl, cb) {
  /* Voe ofusca el m3u8; queda pendiente. */
  cb(new Error("Voe todavía no está soportado"));
}

function resolveHost(server, embedUrl, cb) {
  var name = String(server || "").toLowerCase();
  if (name.indexOf("yourupload") >= 0) return resolveYourUpload(embedUrl, cb);
  if (name.indexOf("voe") >= 0) return resolveVoe(embedUrl, cb);
  cb(new Error("Host no soportado: " + server));
}

function tioResolve(episodeUrl, cb) {
  tioServers(episodeUrl, function (err, servers) {
    if (err) return cb(err);
    var index = 0;
    (function next(lastError) {
      if (index >= servers.length) return cb(lastError || new Error("Sin servidores reproducibles"));
      var server = servers[index++];
      resolveHost(server.server, server.url, function (hostError, stream) {
        if (hostError) return next(hostError);
        stream.server = server.server;
        cb(null, stream);
      });
    })();
  });
}

function doramaResolve(targetUrl, cb) {
  var episodeUrl = String(targetUrl || "");
  if (!/^https:\/\/(?:www\.)?doramasyt\.com\/(?:ver|dorama)\//i.test(episodeUrl)) {
    return cb(new Error("Enlace de DoramasYT no válido"));
  }
  requestText(episodeUrl, null, function (err, html) {
    if (err) return cb(err);
    if (/\/dorama\//i.test(episodeUrl)) {
      var first = /href="(https:\/\/www\.doramasyt\.com\/ver\/[^"]*episodio-1)"/i.exec(html) ||
        /href="(https:\/\/www\.doramasyt\.com\/ver\/[^"]+)"/i.exec(html) ||
        /href="(\/ver\/[^"]+)"/i.exec(html);
      if (!first) return cb(new Error("El dorama no tiene episodios"));
      var nextUrl = /^https?:/i.test(first[1]) ? first[1] : "https://www.doramasyt.com" + first[1];
      return doramaResolve(nextUrl, cb);
    }
    var players = [];
    var re = /data-player="([^"]+)"/g;
    var match;
    while ((match = re.exec(html)) !== null) players.push(match[1]);
    if (!players.length) return cb(new Error("El episodio no tiene reproductores"));
    var index = 0;
    (function next(lastError) {
      if (index >= players.length) return cb(lastError || new Error("Sin reproductor disponible"));
      var value = players[index++];
      requestText("https://www.doramasyt.com/reproductor?video=" + encodeURIComponent(value), { Referer: episodeUrl }, function (playerError, page) {
        if (playerError) return next(playerError);
        var iframe = /<iframe[^>]+src="([^"]+)"/i.exec(page);
        if (!iframe) return next();
        var embed = iframe[1];
        cb(null, {
          embedUrl: embed,
          server: /mega/i.test(embed) ? "Mega" : (/gofile/i.test(embed) ? "GoFile" : "Embed"),
          sourceUrl: episodeUrl
        });
      });
    })();
  });
}

function jkSearchItems(html) {
  var titles = {};
  var titleRe = /<h5>\s*<a[^>]+href="https:\/\/jkanime\.net\/([a-z0-9-]+)\/"[^>]*>([\s\S]*?)<\/a>\s*<\/h5>/g;
  var tm;
  while ((tm = titleRe.exec(html)) !== null) titles[tm[1]] = decodeEntities(tm[2]);
  var items = [], seen = {};
  var re = /<a[^>]+href="https:\/\/jkanime\.net\/([a-z0-9-]+)\/"[^>]*>\s*<div[^>]*data-setbg="([^"]+)"/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    var slug = m[1];
    if (seen[slug]) continue;
    seen[slug] = true;
    items.push({
      id: "au_jk_" + slug,
      title: titles[slug] || slug,
      poster: m[2].replace(/&quot;/g, ""),
      url: "https://jkanime.net/" + slug + "/",
      source: "jkanime",
      kind: "serie",
      year: "-",
      score: "-"
    });
  }
  return items;
}

function jkCatalog(page, cb, query) {
  page = Math.max(1, Number(page) || 1);
  var q = String(query || "").trim();
  if (q) {
    requestText("https://jkanime.net/buscar?q=" + encodeURIComponent(q), null, function (err, html) {
      if (err) return cb(err);
      cb(null, { page: 1, items: jkSearchItems(html), lastPage: 1 });
    });
    return;
  }
  requestText("https://jkanime.net/directorio?p=" + page, null, function (err, html) {
    if (err) return cb(err);
    /* El directorio incrusta el paginador completo como JSON:
       var animes = {"current_page":1,"data":[{id,title,image,slug,...}],...}; */
    var match = /var animes\s*=\s*(\{.*\});/.exec(html);
    if (!match) return cb(new Error("JKAnime no expuso el directorio"));
    var data;
    try {
      data = JSON.parse(match[1]);
    } catch (e) {
      return cb(new Error("No se pudo leer el directorio de JKAnime"));
    }
    var items = (data.data || []).map(function (anime) {
      var slug = String(anime.slug || "");
      return {
        id: "au_jk_" + slug,
        title: anime.title || slug,
        poster: anime.image || "",
        url: anime.url || ("https://jkanime.net/" + slug + "/"),
        source: "jkanime",
        kind: "serie",
        synopsis: anime.synopsis || "",
        year: "-",
        score: "-"
      };
    }).filter(function (item) { return item.id !== "au_jk_"; });
    cb(null, { page: page, items: items, lastPage: Number(data.last_page || 1) });
  });
}

function jkEpisodes(slug, cb) {
  slug = String(slug || "").replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9-]+$/i.test(slug)) return cb(new Error("Serie de JKAnime no válida"));
  requestText("https://jkanime.net/" + slug + "/", null, function (err, html) {
    if (err) return cb(err);
    var title = decodeEntities((/property="og:title"\s+content="([^"]+)"/.exec(html) || [])[1] || slug).replace(/\s*-\s*anime\b[\s\S]*$/i, "").trim() || slug;
    /* "Último episodio" enlaza al máximo: /serie/12/ */
    var last = /href="https:\/\/jkanime\.net\/[^"]+?\/(\d+)\/?"\s+id="uep"/.exec(html) ||
      /id="uep"[\s\S]{0,300}?href="https:\/\/jkanime\.net\/[^"]+?\/(\d+)\/?"/.exec(html);
    var max = last ? Number(last[1]) : 0;
    if (!max) {
      /* Sin enlace de "Último episodio": puede ser una película con un solo vídeo. */
      var single = /video\[0\]/.test(html);
      if (!single) return cb(new Error("JKAnime no expuso episodios de " + slug));
      max = 1;
    }
    var episodes = [];
    for (var n = 1; n <= max; n++) {
      episodes.push({ number: n, title: title + " - Episodio " + n, id: "au_jk_ep_" + slug + "_" + n });
    }
    cb(null, { title: title, slug: slug, seasons: [1], episodes: episodes });
  });
}

function jkResolve(slug, number, cb) {
  slug = String(slug || "").replace(/^\/+|\/+$/g, "");
  number = Math.max(1, Number(number) || 1);
  var episodeUrl = "https://jkanime.net/" + slug + "/" + number + "/";
  requestText(episodeUrl, null, function (err, html) {
    if (err) return cb(err);
    /* Cada reproductor es un iframe jkplayer/<host>?u=...; se prueban en orden. */
    var players = [];
    var re = /video\[\d+\]\s*=\s*'([^']+)'/g;
    var match;
    while ((match = re.exec(html)) !== null) {
      var src = (/src="([^"]+)"/.exec(match[1]) || [])[1];
      if (src) players.push(src.replace(/&amp;/g, "&"));
    }
    if (!players.length) return cb(new Error("El episodio no tiene reproductores"));
    var index = 0;
    (function next(lastError) {
      if (index >= players.length) return cb(lastError || new Error("Sin servidores reproducibles"));
      var playerUrl = players[index++];
      requestText(playerUrl, { Referer: episodeUrl }, function (playerError, page) {
        if (playerError) return next(playerError);
        var flat = String(page || "").replace(/\\\//g, "/");
        var video = /(https?:\/\/[^"'\s<>]+?\.(?:m3u8|mp4)[^"'\s<>]*)/i.exec(flat);
        if (!video) return next(new Error("El servidor no expuso el video"));
        var streamUrl = video[1];
        cb(null, {
          url: streamUrl,
          mime: /\.m3u8(?:$|[?#])/i.test(streamUrl) ? "application/x-mpegurl" : "video/mp4",
          headers: { Referer: playerUrl },
          server: "JKAnime",
          sourceUrl: episodeUrl
        });
      });
    })();
  });
}

module.exports = {
  tioCatalog: tioCatalog,
  tioEpisodes: tioEpisodes,
  tioServers: tioServers,
  tioResolve: tioResolve,
  jkCatalog: jkCatalog,
  jkEpisodes: jkEpisodes,
  jkResolve: jkResolve,
  doramaResolve: doramaResolve,
  resolveHost: resolveHost
};
