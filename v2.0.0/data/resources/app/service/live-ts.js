"use strict";
/* /liveTs: transcode a live channel to MPEG-TS with FFmpeg.
   - Headers are sent only when FFmpeg produces its first bytes, so an
     upstream failure (403, dead channel, timeout) becomes a real HTTP 502
     instead of an empty 200 response that the player reports as "código 4".
   - Optional `alt` URL: if the first source yields no output, FFmpeg is
     retried once with the alternative.
   - `audio=N` maps the Nth audio stream of the source.
   - `sid=...` lets the UI ask which audio tracks the running stream has
     (tracksFor) without opening a second connection to the provider.
   - Recording tees the transcoded output to a file while the stream plays
     (startRecording/stopRecording), so it never uses an extra provider slot.
   - FFmpeg is killed when the client closes or after 25 s without output. */
var cp = require("child_process");
var fs = require("fs");
var os = require("os");
var path = require("path");

var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
var trackSessions = {};
var TRACK_TTL = 2 * 60 * 60 * 1000;
var recording = null;
var activeToken = null;

function isHttp(url) {
  return /^https?:\/\//i.test(String(url || ""));
}
function validSource(url) {
  var s = String(url || "").trim();
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^\\\\/.test(s) || /^[A-Za-z]:[\\/]/.test(s);
}
/* Windows can open SMB shares through UNC paths with the file protocol. */
function normalizeSource(url) {
  var s = String(url || "").trim();
  if (/^file:\/\//i.test(s) && process.platform === "win32") {
    try {
      var f = new URL(s);
      var p = decodeURIComponent(f.pathname || "");
      if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1);
      if (p) s = p.replace(/\//g, "\\");
    } catch (_) {}
  }
  if (!/^smb:\/\//i.test(s)) return s;
  try {
    var u = new URL(s);
    var rest = decodeURIComponent(u.pathname || "").replace(/^\/+/, "").replace(/\//g, "\\");
    if (u.hostname) return "\\\\" + u.hostname + (rest ? "\\" + rest : "");
  } catch (_) {}
  return s;
}

function ffmpegArgs(src, audioIndex) {
  var args = ["-hide_banner", "-loglevel", "info", "-nostats"];
  if (isHttp(src)) {
    args.push("-user_agent", UA);
    args.push("-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "2");
    /* Reconecta en errores de red (sin cortar fuentes lentas). */
    args.push("-reconnect_on_network_error", "1");
  }
  if (/^rtsp:/i.test(src)) args.push("-rtsp_transport", "tcp");
  args.push(
    "-fflags",
    "+genpts+discardcorrupt",
    "-probesize",
    "2M",
    "-analyzeduration",
    "2M"
  );
  if (/\.m3u8(?:$|[?#])/i.test(String(src))) args.push("-extension_picky", "0");
  args.push("-i", src);
  if (Number.isInteger(audioIndex) && audioIndex >= 0) {
    args.push("-map", "0:v:0?", "-map", "0:a:" + audioIndex + "?");
  }
  args.push(
    "-vf",
    "yadif=0:-1:1,scale=w='min(1920,iw)':h='min(1080,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-tune",
    "zerolatency",
    "-g",
    "50",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-b:a",
    "128k",
    /* Sin retardo de muxing ni búfer de paquetes: el directo sale al momento. */
    "-muxdelay",
    "0",
    "-muxpreload",
    "0",
    "-flush_packets",
    "1",
    /* PAT/PMT periodicos y cola de muxing amplia: el reproductor MPEG-TS
       puede resincronizar tras un corte o un zap sin reiniciar el canal. */
    "-mpegts_flags",
    "+resend_headers",
    "-max_muxing_queue_size",
    "1024",
    "-f",
    "mpegts",
    "pipe:1"
  );
  return args;
}

function parseAudioStream(line, map) {
  var m = /Stream #0:(\d+)(?:\[[^\]]*\])?(?:\(([^)]*)\))?: Audio: ([^,]+)(?:,\s*(\d+) Hz)?(?:,\s*([^,]+))?/.exec(line);
  if (!m) return false;
  var gid = Number(m[1]);
  map[gid] = {
    stream: gid,
    lang: String(m[2] || "").trim(),
    codec: String(m[3] || "").trim(),
    channels: String(m[5] || "").trim(),
  };
  return true;
}
function tracksFromMap(map) {
  return Object.keys(map)
    .map(Number)
    .sort(function (a, b) { return a - b; })
    .map(function (gid, index) {
      var v = map[gid];
      return { index: index, stream: v.stream, lang: v.lang, codec: v.codec, channels: v.channels };
    });
}
function pruneSessions() {
  var now = Date.now();
  Object.keys(trackSessions).forEach(function (k) {
    if (!trackSessions[k] || now - trackSessions[k].at > TRACK_TTL) delete trackSessions[k];
  });
}
function trackSession(sid) {
  if (!sid) return null;
  pruneSessions();
  var s = trackSessions[sid];
  if (!s) s = trackSessions[sid] = { tracks: [], at: Date.now(), map: {} };
  s.at = Date.now();
  s.map = {};
  return s;
}
function tracksFor(sid) {
  var s = sid && trackSessions[sid];
  return s ? { tracks: s.tracks || [], at: s.at } : null;
}

function recordingsDir() {
  return path.join(process.env.XUPER_USERDATA_DIR || os.tmpdir(), "recordings");
}
function sanitizeName(name) {
  return String(name || "canal").replace(/[^\wÁÉÍÓÚÜÑáéíóúüñ .-]+/g, "_").slice(0, 70).trim() || "canal";
}
function pickDir(dir) {
  var fallback = recordingsDir();
  var wanted = String(dir || "").trim();
  try {
    if (!wanted) throw new Error("default");
    if (!fs.existsSync(wanted)) fs.mkdirSync(wanted, { recursive: true });
    if (!fs.statSync(wanted).isDirectory()) throw new Error("no es carpeta");
    return wanted;
  } catch (e) {
    try { fs.mkdirSync(fallback, { recursive: true }); } catch (_) {}
    return fallback;
  }
}
function recorderArgs(tmp, resolution, fps) {
  var args = ["-hide_banner", "-loglevel", "error", "-fflags", "+genpts", "-f", "mpegts", "-i", "pipe:0", "-map", "0:v:0?", "-map", "0:a:0?"];
  var filters = [];
  if (/^\d+$/.test(String(resolution))) {
    var h = Number(resolution);
    filters.push("scale=w='min(" + h + ",iw)':h='min(" + h + ",ih)':force_original_aspect_ratio=decrease:force_divisible_by=2");
  }
  if (/^\d+$/.test(String(fps))) filters.push("fps=" + Number(fps));
  if (filters.length) {
    args.push("-vf", filters.join(","), "-c:v", "libx264", "-preset", "ultrafast", "-crf", "23", "-g", "25", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000");
  } else {
    args.push("-c", "copy", "-bsf:a", "aac_adtstoasc");
  }
  args.push("-flush_packets", "1", "-movflags", "frag_keyframe+empty_moov+default_base_moof", "-f", "mp4", tmp);
  return args;
}
function startRecording(opts) {
  opts = opts || {};
  if (recording) return { ok: false, error: "Ya hay una grabación en curso", file: recording.file };
  var dir = pickDir(opts.dir);
  var name = sanitizeName(opts.name);
  var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  var file = path.join(dir, name + "-" + stamp + ".mp4");
  var tmp = file + ".part";
  var resolution = String(opts.resolution || "original");
  var fps = String(opts.fps || "original");
  var durationMin = Math.max(0, Number(opts.durationMin) || 0);
  var proc = cp.spawn(process.env.XUPER_FFMPEG_PATH || "ffmpeg", recorderArgs(tmp, resolution, fps), { stdio: ["pipe", "ignore", "pipe"], windowsHide: true });
  proc.stdin.on("error", function () {});
  var rec = {
    file: file, tmp: tmp, proc: proc, startedAt: Date.now(), bytes: 0,
    name: String(opts.name || ""), owner: null, error: "", durationTimer: null,
    options: { resolution: resolution, fps: fps, durationMin: durationMin, dir: dir }
  };
  proc.stderr.on("data", function (d) { rec.error = String(d).slice(-500); });
  proc.on("error", function (e) { rec.error = e.message; });
  proc.on("close", function () {
    try { if (fs.statSync(tmp).size > 0) fs.renameSync(tmp, file); } catch (_) {}
  });
  if (durationMin > 0) rec.durationTimer = setTimeout(function () { try { stopRecording(); } catch (_) {} }, durationMin * 60000);
  recording = rec;
  return { ok: true, file: file, options: rec.options };
}
function stopRecording() {
  if (!recording) return { ok: false, active: false };
  var r = recording;
  recording = null;
  if (r.durationTimer) clearTimeout(r.durationTimer);
  try { r.proc.stdin.end(); } catch (_) {}
  return { ok: true, file: r.file, bytes: r.bytes, seconds: Math.round((Date.now() - r.startedAt) / 1000) };
}
function recordingStatus() {
  if (!recording) return { active: false };
  return {
    active: true,
    file: recording.file,
    bytes: recording.bytes,
    seconds: Math.round((Date.now() - recording.startedAt) / 1000),
    name: recording.name,
    options: recording.options,
    error: recording.error || "",
  };
}
function writeRecording(chunk, token) {
  if (!recording) return;
  if (activeToken && activeToken !== token) return;
  if (!recording.owner) recording.owner = token;
  if (recording.owner !== token) return;
  try {
    recording.proc.stdin.write(chunk);
    recording.bytes += chunk.length;
  } catch (_) {}
}

function handle(payload, res, req) {
  var src = normalizeSource(payload && payload.src);
  var alt = normalizeSource(payload && payload.alt);
  var audioIndex = payload && payload.audio !== undefined && payload.audio !== null && payload.audio !== ""
    ? Math.max(0, Number(payload.audio) || 0)
    : -1;
  var sid = String((payload && payload.sid) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  if (!validSource(src)) {
    try {
      res.writeHead(400, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      });
      res.end(JSON.stringify({ returnValue: false, errorText: "src requerido" }));
    } catch (_) {}
    return;
  }
  var token = {};
  activeToken = token;
  var tsess = trackSession(sid);
  var closed = false;
  var started = false;
  var finished = false;
  var proc = null;
  var watchdog = null;
  var attempt = 0;
  var stderrText = "";

  function clearWatchdog() {
    if (watchdog) {
      clearTimeout(watchdog);
      watchdog = null;
    }
  }
  function killProc() {
    clearWatchdog();
    try {
      if (proc) proc.kill("SIGKILL");
    } catch (_) {}
  }
  function cleanup() {
    if (closed) return;
    closed = true;
    killProc();
    if (activeToken === token) activeToken = null;
    if (recording && recording.owner === token) stopRecording();
  }
  function fail() {
    if (closed || started || finished) return;
    finished = true;
    var message = /403|forbidden|access denied/i.test(stderrText)
      ? "El proveedor rechazó la conexión (403). Puede ser el límite de conexiones de la cuenta."
      : /404|not found/i.test(stderrText)
        ? "El canal ya no existe en el proveedor (404)."
        : "No se pudo abrir el canal.";
    try {
      res.writeHead(502, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ returnValue: false, errorText: message }));
    } catch (_) {}
  }
  function nextOrFail() {
    if (closed || started || finished) return;
    if (attempt === 1 && validSource(alt)) {
      start(alt);
      return;
    }
    fail();
  }
  function start(url) {
    if (closed || finished) return;
    attempt++;
    stderrText = "";
    var child = cp.spawn(process.env.XUPER_FFMPEG_PATH || "ffmpeg", ffmpegArgs(url, audioIndex), {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    proc = child;
    watchdog = setTimeout(function () {
      watchdog = null;
      try { child.kill("SIGKILL"); } catch (_) {}
    }, 25000);
    var errBuf = "";
    var seenOutput = false;
    child.stderr.on("data", function (chunk) {
      errBuf += String(chunk);
      var lines = errBuf.split(/\r?\n/);
      errBuf = lines.pop();
      lines.forEach(function (line) {
        if (/^Output #/.test(line)) seenOutput = true;
        if (!seenOutput && tsess && parseAudioStream(line, tsess.map)) {
          tsess.tracks = tracksFromMap(tsess.map);
          tsess.at = Date.now();
        }
        var s = String(line).trim();
        if (!s) return;
        if (/Error|error|failed|Invalid|invalid|403|404|Forbidden/.test(s)) {
          stderrText += s + "\n";
          if (stderrText.length > 4000) stderrText = stderrText.slice(-4000);
        }
      });
    });
    child.stdout.on("data", function (chunk) {
      if (closed) return;
      if (!started) {
        started = true;
        clearWatchdog();
        try {
          res.writeHead(200, {
            "Content-Type": "video/mp2t",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-store",
          });
        } catch (_) {}
      }
      writeRecording(chunk, token);
      try { res.write(chunk); } catch (_) {}
    });
    child.on("error", function () {
      if (child !== proc || closed) return;
      clearWatchdog();
      nextOrFail();
    });
    child.on("close", function () {
      if (child !== proc || closed) return;
      clearWatchdog();
      if (started) {
        try { res.end(); } catch (_) {}
        return;
      }
      nextOrFail();
    });
  }

  req.on("close", cleanup);
  res.on("close", cleanup);
  res.on("error", cleanup);
  start(src);
}

module.exports = {
  handle: handle,
  tracksFor: tracksFor,
  startRecording: startRecording,
  stopRecording: stopRecording,
  recordingStatus: recordingStatus,
};
