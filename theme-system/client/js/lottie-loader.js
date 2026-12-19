/* Carga perezosa de Lottie: solo si el tema lo pide y en tiempo libre. */
const LOTTIE_CDN = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";
let scriptPromise = null;

function loadScript(src) {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("No se pudo cargar Lottie"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function loadLottieOverlay(container, url, options = {}) {
  if (!container || !url) return Promise.resolve(null);
  return loadScript(LOTTIE_CDN)
    .then(() => {
      if (!window.lottie) return null;
      return window.lottie.loadAnimation({
        container,
        renderer: "svg",
        loop: options.loop !== false,
        autoplay: true,
        path: url
      });
    })
    .catch(() => null);
}
