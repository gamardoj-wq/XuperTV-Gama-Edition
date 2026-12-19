(function () {
  "use strict";
  /* Transparent HTMLMediaElement bridge so webOS 3.1.97 app.js works natively
     in Chromium/Electron using hls.js (.m3u8) and mpegts.js (.ts), stripping
     LG Starfish ';mediaOption=...' suffixes and disabling TV dropped-frame kills. */
  var origLoad = HTMLMediaElement.prototype.load;
  var origPlay = HTMLMediaElement.prototype.play;
  var origSetAttr = Element.prototype.setAttribute;
  var origRemoveAttr = Element.prototype.removeAttribute;
  var srcDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src");

  try {
    var origQuality = HTMLVideoElement.prototype.getVideoPlaybackQuality;
    HTMLVideoElement.prototype.getVideoPlaybackQuality = function () {
      var q = origQuality ? origQuality.call(this) : { creationTime: performance.now(), totalVideoFrames: 0, droppedVideoFrames: 0 };
      return {
        creationTime: q.creationTime || performance.now(),
        totalVideoFrames: q.totalVideoFrames || 0,
        droppedVideoFrames: 0,
        corruptedVideoFrames: 0
      };
    };
    Object.defineProperty(HTMLVideoElement.prototype, "webkitDroppedFrameCount", {
      configurable: true,
      get: function () { return 0; }
    });
  } catch (_) {}

  function stripWebOsMediaOption(raw) {
    var s = String(raw == null ? "" : raw).trim();
    var idx = s.indexOf(";mediaOption=");
    return idx >= 0 ? s.slice(0, idx) : s;
  }
  function isHlsUrl(url) {
    var u = stripWebOsMediaOption(url);
    return /\.m3u8(?:$|[?#])/i.test(u) || /\/hls\//i.test(u);
  }
  function isTsUrl(url) {
    var u = stripWebOsMediaOption(url);
    return /\.(?:ts|m2ts)(?:$|[?#])/i.test(u);
  }
  function isGatewayUrl(url) {
    var u = stripWebOsMediaOption(url);
    return /^(?:rtsp|rtsps|rtmp|rtmps|ftp|sftp|smb|file):/i.test(u) || /^\\\\/.test(u) || /\.mpd(?:$|[?#])/i.test(u);
  }
  function isLocalServiceUrl(url) {
    return /^https?:\/\/127\.0\.0\.1(?::\d+)?(?:\/|$)/i.test(String(url || ""));
  }
  function isVodNativeUrl(url) {
    var u = stripWebOsMediaOption(url);
    if (!/^https?:\/\//i.test(u)) return false;
    try { return !!(window.X && window.X.playerMode === "vod"); } catch (_) { return false; }
  }
  function isBlobUrl(url) {
    return /^blob:/i.test(String(url || ""));
  }
  function extractSourceUrl(el) {
    var s = el.getAttribute("src") || "";
    if (s && isBlobUrl(s)) s = "";
    if (!s && el.querySelector) {
      var child = el.querySelector("source[src]");
      if (child) s = child.getAttribute("src") || "";
    }
    return stripWebOsMediaOption(s);
  }
  function dispatchDesktopLoad(el, rawUrl) {
    var url = stripWebOsMediaOption(rawUrl);
    el.__xtPendingUrl = "";
    el.__xtInDesktopLoad = true;
    var hlsFlag = isHlsUrl(url);
    var mime = hlsFlag
      ? "application/x-mpegurl"
      : (/\.(?:ts|m2ts)(?:$|[?#])/i.test(url) || /\/liveTs\?/i.test(url))
        ? "video/mp2t"
        : (/\.mp4(?:$|[?#])/i.test(url) || /:8795\/[st]\//.test(url))
          ? "video/mp4"
          : "";
    var titleEl = document.getElementById("vod-infobar-title") || document.querySelector(".live-info-name");
    var title = (titleEl && titleEl.textContent && titleEl.textContent.trim()) || "XuperTV 3.1.97";
    var liveBar = document.getElementById("player-infobar");
    var isLiveNow = !!(liveBar && liveBar.classList.contains("is-active"));
    var forceDirect = false;
    var isXtream = false;
    var sourceHint = "";
    try {
      var currentChannel = window.__xuper && window.__xuper.channels && window.X ? window.__xuper.channels[window.X.channel] : null;
      var playerItem = window.X && window.X.playerItem;
      sourceHint = String(
        (playerItem && playerItem.streamUrl) ||
        (currentChannel && (currentChannel.streamUrl || currentChannel.url)) ||
        ""
      );
      forceDirect = /^plex:/i.test(sourceHint);
      isXtream = !!((playerItem && playerItem.xtream) || (currentChannel && currentChannel.xtream));
    } catch (e) {}
    window.__xuperDesktopPlayback = {
      url: url,
      title: title,
      isLive: isLiveNow,
      isHls: hlsFlag,
      forceDirect: forceDirect,
      updatedAt: Date.now()
    };
    try {
      window.XuperDesktopMedia.load(el, url, {
        isHls: hlsFlag,
        isLive: isLiveNow,
        forceDirect: forceDirect,
        sourceUrl: sourceHint,
        xtream: isXtream,
        mime: mime
      });
    } finally {
      el.__xtInDesktopLoad = false;
    }
  }

  Element.prototype.setAttribute = function (name, val) {
    if ((this instanceof HTMLMediaElement || this instanceof HTMLSourceElement) && String(name).toLowerCase() === "src") {
      val = stripWebOsMediaOption(val);
    }
    return origSetAttr.call(this, name, val);
  };

  if (srcDesc && srcDesc.set) {
    Object.defineProperty(HTMLMediaElement.prototype, "src", {
      configurable: true,
      enumerable: true,
      get: function () {
        return this.__xtRawSrc || srcDesc.get.call(this);
      },
      set: function (val) {
        var raw = String(val == null ? "" : val).trim();
        if (isBlobUrl(raw) || this.__xtInternalReset) {
          return srcDesc.set.call(this, raw);
        }
        if (this.__xuperMediaAttachGuard) {
          this.__xtRawSrc = raw;
          return srcDesc.set.call(this, raw);
        }
        var str = stripWebOsMediaOption(raw);
        this.__xtRawSrc = str;
        if (isLocalServiceUrl(str)) {
          try { if (this.crossOrigin !== "anonymous") this.crossOrigin = "anonymous"; } catch (_) {}
        }
        if (this.__xtInDesktopLoad) {
          this.__xtPendingUrl = "";
          return srcDesc.set.call(this, str);
        }
        if (!str) {
          this.__xtPendingUrl = "";
          if (window.XuperDesktopMedia) window.XuperDesktopMedia.stop(this);
          return srcDesc.set.call(this, "");
        }
        if (isHlsUrl(str) || isTsUrl(str) || isGatewayUrl(str) || isVodNativeUrl(str)) {
          this.__xtPendingUrl = str;
          return;
        }
        this.__xtPendingUrl = "";
        if (window.XuperDesktopMedia) window.XuperDesktopMedia.stop(this);
        var liveBar = document.getElementById("player-infobar");
        window.__xuperDesktopPlayback = {
          url: str,
          title: "XuperTV 3.1.97",
          isLive: !!(liveBar && liveBar.classList.contains("is-active")),
          isHls: false,
          updatedAt: Date.now()
        };
        return srcDesc.set.call(this, str);
      }
    });
  }

  Element.prototype.removeAttribute = function (name) {
    if (!this.__xtInternalReset && !this.__xuperMediaAttachGuard && this instanceof HTMLMediaElement && String(name).toLowerCase() === "src") {
      this.__xtRawSrc = "";
      this.__xtPendingUrl = "";
      if (window.XuperDesktopMedia) window.XuperDesktopMedia.stop(this);
    }
    return origRemoveAttr.apply(this, arguments);
  };

  HTMLMediaElement.prototype.load = function () {
    if (this.__xtInDesktopLoad || this.__xuperMediaAttachGuard) return origLoad.apply(this, arguments);
    var url = this.__xtPendingUrl || extractSourceUrl(this);
    if (url && (isHlsUrl(url) || isTsUrl(url) || isGatewayUrl(url) || isVodNativeUrl(url)) && window.XuperDesktopMedia) {
      dispatchDesktopLoad(this, url);
      return;
    }
    return origLoad.apply(this, arguments);
  };

  HTMLMediaElement.prototype.play = function () {
    if (this.__xtPendingUrl && window.XuperDesktopMedia && !this.__xtInDesktopLoad && !this.__xuperMediaAttachGuard) {
      dispatchDesktopLoad(this, this.__xtPendingUrl);
    }
    return origPlay.apply(this, arguments);
  };
})();
