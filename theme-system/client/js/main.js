import { loadThemeConfig } from "./theme-loader.js";
import { startParticles, stopParticles } from "./particles.js";
import { loadLottieOverlay } from "./lottie-loader.js";
import { fetchCatalog, readCatalogCache, renderCatalog, renderSkeleton, resolvePlayback } from "./catalog.js";

const catalogEl = document.getElementById("catalog");
const statusEl = document.getElementById("catalog-status");
const canvas = document.getElementById("particles");
const lottieContainer = document.getElementById("lottie-overlay");
const modal = document.getElementById("playback-modal");
const modalTitle = document.getElementById("playback-title");
const modalInfo = document.getElementById("playback-info");
const video = document.getElementById("playback-video");
const closeButton = document.getElementById("playback-close");

let hlsInstance = null;

function setupAnimation(theme) {
  const animation = (theme && theme.animation) || {};
  stopParticles();
  if (animation.type === "particles") {
    startParticles(canvas, {
      kind: animation.particleKind,
      density: animation.particleDensity,
      maxFps: animation.maxFps,
      disableOnLowEnd: animation.disableOnLowEnd
    });
  } else if (animation.type === "lottie" && animation.lottieOverlayUrl) {
    const run = () => loadLottieOverlay(lottieContainer, animation.lottieOverlayUrl, { loop: animation.lottieLoop });
    (window.requestIdleCallback || ((fn) => setTimeout(fn, 1)))(run);
  }
}

function closeModal() {
  modal.hidden = true;
  if (hlsInstance) {
    hlsInstance.destroy();
    hlsInstance = null;
  }
  video.removeAttribute("src");
  try { video.load(); } catch (error) {}
}

async function ensureHls() {
  if (window.Hls && window.Hls.isSupported()) return window.Hls;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("No se pudo cargar HLS.js"));
    document.head.appendChild(script);
  });
  return window.Hls;
}

async function onPlay(item) {
  modal.hidden = false;
  modalTitle.textContent = item.title || "Reproducción";
  modalInfo.textContent = "Resolviendo enlace bajo demanda…";
  video.removeAttribute("src");
  try {
    const data = await resolvePlayback(item.id);
    const lines = [];
    const urlLine = document.createElement("div");
    const label = document.createElement("strong");
    label.textContent = "URL resuelta: ";
    urlLine.appendChild(label);
    urlLine.appendChild(document.createTextNode(data.url));
    lines.push(urlLine);
    const exp = document.createElement("div");
    exp.textContent = "Protocolo: " + data.protocol + " · caduca: " + data.expiresAt;
    lines.push(exp);
    if (data.audioTracks && data.audioTracks.length) {
      const audio = document.createElement("div");
      audio.textContent = "Audio: " + data.audioTracks.map((track) => track.label + (track.default ? " (por defecto)" : "")).join(", ");
      lines.push(audio);
    }
    modalInfo.replaceChildren(...lines);
    if (data.protocol === "mp4") {
      video.src = data.url;
    } else if (data.protocol === "hls") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = data.url;
      } else {
        const Hls = await ensureHls();
        if (Hls && Hls.isSupported()) {
          hlsInstance = new Hls();
          hlsInstance.loadSource(data.url);
          hlsInstance.attachMedia(video);
        }
      }
    }
    video.play().catch(() => {});
  } catch (error) {
    modalInfo.textContent = "No se pudo resolver el enlace: " + error.message;
  }
}

async function init() {
  renderSkeleton(catalogEl);
  const cached = readCatalogCache();
  if (cached) {
    renderCatalog(catalogEl, cached, { onPlay });
    statusEl.textContent = "Catálogo en caché" + (cached.revision ? " · revisión " + cached.revision : "");
  }
  const [themeResult, catalogResult] = await Promise.allSettled([loadThemeConfig(), fetchCatalog()]);
  const themeOutcome = themeResult.status === "fulfilled" ? themeResult.value : null;
  const config = themeOutcome && themeOutcome.config;
  const theme = config && config.theme;
  setupAnimation(theme);
  if (catalogResult.status === "fulfilled") {
    renderCatalog(catalogEl, catalogResult.value, { onPlay });
    statusEl.textContent = "Catálogo actualizado · " + (catalogResult.value.categories || []).length + " categorías · " + (catalogResult.value.seasonalRails || []).length + " filas estacionales";
    catalogEl.setAttribute("aria-busy", "false");
  } else if (!cached) {
    statusEl.textContent = "No se pudo cargar el catálogo";
    catalogEl.replaceChildren();
    const message = document.createElement("p");
    message.className = "catalog-error";
    message.textContent = "No se pudo cargar el catálogo: " + (catalogResult.reason && catalogResult.reason.message || "error de red");
    catalogEl.appendChild(message);
  }
}

closeButton.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) closeModal(); });

init();
