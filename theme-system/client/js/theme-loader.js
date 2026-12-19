const CACHE_KEY = "xuper.theme.v1";
const CONFIG_URL = "/api/v1/app-config";

/* Mapa camelCase del JSON → variable CSS global. */
const COLOR_VARS = {
  primary: "--primary-color",
  secondary: "--secondary-color",
  accent: "--accent-color",
  surface: "--surface-color",
  surfaceAlt: "--surface-alt",
  text: "--text-color",
  textMuted: "--text-muted",
  cardBorder: "--card-border",
  bgGradient: "--bg-gradient",
  heroGradient: "--hero-gradient"
};

export function readCachedTheme() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export function applyTheme(config) {
  const theme = config && config.theme;
  if (!theme) return null;
  const root = document.documentElement;
  const colors = theme.colors || {};
  for (const [key, cssVar] of Object.entries(COLOR_VARS)) {
    if (colors[key]) root.style.setProperty(cssVar, colors[key]);
  }
  const assets = theme.assets || {};
  const logo = document.getElementById("app-logo");
  if (logo && assets.logoUrl) logo.src = assets.logoUrl;
  const splash = document.getElementById("splash");
  const splashImage = document.getElementById("splash-banner");
  if (splash && splashImage) {
    if (assets.splashBannerUrl) {
      splashImage.src = assets.splashBannerUrl;
      splash.hidden = false;
    } else {
      splash.hidden = true;
    }
  }
  root.style.setProperty("--theme-background-image", assets.backgroundUrl ? 'url("' + assets.backgroundUrl + '")' : "none");
  root.style.setProperty("--theme-background-opacity", String(assets.backgroundOpacity != null ? assets.backgroundOpacity : 0.12));
  root.style.setProperty("--card-frame-image", assets.cardFrameUrl ? 'url("' + assets.cardFrameUrl + '")' : "none");
  root.style.setProperty("--badge-image", assets.badgeIconUrl ? 'url("' + assets.badgeIconUrl + '")' : "none");
  const pill = document.getElementById("theme-pill");
  if (pill) pill.textContent = theme.name || theme.themeId || "Tema";
  root.dataset.themeId = theme.themeId || "";
  return theme;
}

/* Aplica la caché al instante y luego actualiza desde el servidor. Nunca
   bloquea el render: si la red falla se queda lo cacheado. */
export async function loadThemeConfig() {
  const cached = readCachedTheme();
  if (cached) applyTheme(cached);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(CONFIG_URL, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const config = await res.json();
    applyTheme(config);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(config)); } catch (error) {}
    return { config, fromCache: false };
  } catch (error) {
    return { config: cached, fromCache: true, error };
  } finally {
    clearTimeout(timer);
  }
}
