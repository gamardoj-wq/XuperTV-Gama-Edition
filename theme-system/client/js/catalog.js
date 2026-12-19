const CACHE_KEY = "xuper.catalog.v1";
const CATALOG_URL = "/api/v1/catalog/home";

export function readCatalogCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeCatalogCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (error) {}
}

export async function fetchCatalog(category) {
  const url = category ? CATALOG_URL + "?category=" + encodeURIComponent(category) : CATALOG_URL;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!category) writeCatalogCache(data);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolvePlayback(id) {
  const res = await fetch("/api/v1/playback/" + encodeURIComponent(id), { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function metaText(item) {
  const bits = [];
  if (item.year) bits.push(String(item.year));
  if (item.rating) bits.push("★ " + Number(item.rating).toFixed(1));
  if (item.seasons) bits.push(item.seasons + " temp.");
  if (item.episodes) bits.push(item.episodes + " ep.");
  return bits.join(" · ");
}

function card(item, rail, onPlay) {
  const node = el("article", "card");
  node.dataset.id = item.id;
  node.dataset.cardType = rail.cardType || "poster_vertical";
  node.tabIndex = 0;

  const media = el("div", "card-media");
  const image = document.createElement("img");
  image.loading = "lazy";
  image.decoding = "async";
  image.alt = item.title || "";
  image.src = rail.cardType === "poster_vertical" ? (item.poster || item.backdrop || "") : (item.backdrop || item.poster || "");
  image.onerror = () => { image.style.display = "none"; };
  media.appendChild(image);
  media.appendChild(el("div", "card-frame"));

  const badge = item.badge || rail.badge;
  if (badge) {
    const badgeNode = el("div", "card-badge");
    badgeNode.title = badge;
    media.appendChild(badgeNode);
  }

  const play = el("button", "card-play", "▶");
  play.type = "button";
  play.setAttribute("aria-label", "Ver " + (item.title || ""));
  play.addEventListener("click", (event) => {
    event.stopPropagation();
    onPlay(item);
  });
  media.appendChild(play);
  node.appendChild(media);

  const body = el("div", "card-body");
  body.appendChild(el("h3", "card-title", item.title || ""));
  const meta = metaText(item);
  if (meta) body.appendChild(el("div", "card-meta", meta));
  node.appendChild(body);

  node.addEventListener("click", () => onPlay(item));
  node.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPlay(item);
    }
  });
  return node;
}

function railNode(rail, onPlay, seasonal) {
  const section = el("section", "rail" + (seasonal ? " rail-seasonal" : ""));
  const header = el("div", "rail-header");
  header.appendChild(el("h2", "rail-title", rail.title || rail.id));
  if (rail.badge) header.appendChild(el("span", "rail-badge", rail.badge));
  section.appendChild(header);
  const scroller = el("div", "rail-scroller");
  for (const item of rail.items || []) scroller.appendChild(card(item, rail, onPlay));
  section.appendChild(scroller);
  return section;
}

export function renderCatalog(root, data, options = {}) {
  if (!root) return;
  const onPlay = options.onPlay || (() => {});
  root.innerHTML = "";
  if (!data) return;
  const seasonal = (data.seasonalRails || []).slice().sort((a, b) => (a.priority || 0) - (b.priority || 0));
  const categories = (data.categories || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  for (const rail of seasonal) root.appendChild(railNode(rail, onPlay, true));
  for (const rail of categories) root.appendChild(railNode(rail, onPlay, false));
}

export function renderSkeleton(root, rails = 3, cards = 6) {
  if (!root) return;
  root.innerHTML = "";
  for (let r = 0; r < rails; r++) {
    const section = el("section", "rail skeleton");
    const header = el("div", "rail-header");
    const title = el("h2", "rail-title", "\u00a0");
    title.style.width = "180px";
    title.style.background = "#1a2129";
    title.style.borderRadius = "6px";
    header.appendChild(title);
    section.appendChild(header);
    const scroller = el("div", "rail-scroller");
    for (let c = 0; c < cards; c++) {
      const node = el("article", "card");
      const media = el("div", "card-media");
      media.appendChild(el("div", "card-frame"));
      node.appendChild(media);
      const body = el("div", "card-body");
      body.appendChild(el("h3", "card-title"));
      node.appendChild(body);
      scroller.appendChild(node);
    }
    section.appendChild(scroller);
    root.appendChild(section);
  }
}
