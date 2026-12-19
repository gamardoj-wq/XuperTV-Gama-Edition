/* Genera los SVG de ejemplo (tema navideño, logo por defecto y carátulas). */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");

function write(relative, content) {
  const file = path.join(ASSETS, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.trim() + "\n", "utf8");
  console.log("·", relative);
}

const navidadLogo = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 90" role="img" aria-label="Xuper TV Navidad">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe9a8"/><stop offset="0.5" stop-color="#f4c430"/><stop offset="1" stop-color="#e50914"/>
    </linearGradient>
  </defs>
  <g transform="translate(6 12)">
    <path d="M26 6l6 12 13 2-9.5 9 2.3 13L26 36l-11.8 6 2.3-13L7 20l13-2z" fill="url(#g)"/>
    <path d="M18 54h16l-8 16z" fill="#0b6e4f"/>
  </g>
  <text x="66" y="42" fill="#ffffff" font-family="Segoe UI, Arial" font-size="34" font-weight="800" letter-spacing="2">XUPER</text>
  <text x="66" y="68" fill="#f4c430" font-family="Segoe UI, Arial" font-size="15" font-weight="700" letter-spacing="4">GAMA EDITION · NAVIDAD</text>
</svg>`;

const defaultLogo = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" role="img" aria-label="Xuper TV">
  <text x="0" y="42" fill="#ffffff" font-family="Segoe UI, Arial" font-size="36" font-weight="800" letter-spacing="2">XUPER</text>
  <text x="0" y="66" fill="#e50914" font-family="Segoe UI, Arial" font-size="14" font-weight="700" letter-spacing="4">GAMA EDITION</text>
</svg>`;

const navidadSplash = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" role="img" aria-label="Especial de Navidad">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3a0d12"/><stop offset="0.55" stop-color="#0b2a20"/><stop offset="1" stop-color="#0a0d10"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.8" cy="0.1" r="0.7">
      <stop offset="0" stop-color="#f4c430" stop-opacity="0.55"/><stop offset="1" stop-color="#f4c430" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="420" fill="url(#bg)"/>
  <rect width="1200" height="420" fill="url(#glow)"/>
  <g fill="#ffffff" opacity="0.8">
    <circle cx="140" cy="90" r="3"/><circle cx="320" cy="160" r="2"/><circle cx="520" cy="70" r="2.5"/>
    <circle cx="760" cy="140" r="2"/><circle cx="980" cy="80" r="3"/><circle cx="1090" cy="200" r="2"/>
    <circle cx="220" cy="280" r="2"/><circle cx="640" cy="300" r="2.5"/><circle cx="880" cy="260" r="2"/>
  </g>
  <text x="70" y="170" fill="#ffffff" font-family="Segoe UI, Arial" font-size="64" font-weight="800">Feliz Navidad</text>
  <text x="72" y="220" fill="#f4c430" font-family="Segoe UI, Arial" font-size="26" font-weight="600">Catálogo de invierno · Xuper TV Gama Edition</text>
  <text x="72" y="262" fill="#b9b3a6" font-family="Segoe UI, Arial" font-size="18">Estrenos, clásicos y cine en familia para toda la temporada.</text>
  <g transform="translate(980 250)">
    <path d="M0 40h80l-12 80H12z" fill="#0b6e4f"/>
    <path d="M8 52h64l-4 26H12z" fill="#c1121f"/>
    <circle cx="40" cy="40" r="10" fill="#f4c430"/>
  </g>
</svg>`;

const navidadBackground = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" role="img" aria-hidden="true">
  <defs>
    <radialGradient id="a" cx="0.8" cy="0.1" r="0.7"><stop offset="0" stop-color="#c1121f" stop-opacity="0.5"/><stop offset="1" stop-color="#c1121f" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="0.1" cy="0.9" r="0.6"><stop offset="0" stop-color="#0b6e4f" stop-opacity="0.5"/><stop offset="1" stop-color="#0b6e4f" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="#080b0e"/>
  <rect width="1920" height="1080" fill="url(#a)"/>
  <rect width="1920" height="1080" fill="url(#b)"/>
  <g fill="#ffffff" opacity="0.5">
    <circle cx="160" cy="140" r="3"/><circle cx="420" cy="90" r="2"/><circle cx="760" cy="220" r="2.5"/>
    <circle cx="1100" cy="120" r="2"/><circle cx="1450" cy="260" r="3"/><circle cx="1780" cy="160" r="2"/>
    <circle cx="240" cy="620" r="2"/><circle cx="900" cy="720" r="2.5"/><circle cx="1600" cy="640" r="2"/>
    <circle cx="560" cy="920" r="2"/><circle cx="1320" cy="940" r="3"/>
  </g>
</svg>`;

const navidadFrame = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" preserveAspectRatio="none" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f4c430"/><stop offset="0.5" stop-color="#fff3c4"/><stop offset="1" stop-color="#c1121f"/>
    </linearGradient>
  </defs>
  <rect x="3" y="3" width="294" height="444" rx="14" fill="none" stroke="url(#gold)" stroke-width="2.5" opacity="0.85"/>
  <g fill="#f4c430">
    <circle cx="16" cy="16" r="5"/><circle cx="284" cy="16" r="5"/><circle cx="16" cy="434" r="5"/><circle cx="284" cy="434" r="5"/>
  </g>
  <g stroke="#f4c430" stroke-width="2" stroke-linecap="round" opacity="0.9">
    <path d="M16 30v18M30 16h18"/><path d="M284 30v18M270 16h-18"/>
    <path d="M16 420v-18M30 434h18"/><path d="M284 420v-18M270 434h-18"/>
  </g>
</svg>`;

const navidadBadge = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Navidad">
  <circle cx="32" cy="32" r="30" fill="#c1121f" stroke="#f4c430" stroke-width="3"/>
  <path d="M32 12l5.5 11.4L50 25l-9 8.8 2.1 12.2L32 40.3 20.9 46l2.1-12.2-9-8.8 12.5-1.6z" fill="#f4c430"/>
</svg>`;

const palettes = [
  ["#3a0d12", "#c1121f"], ["#0b2a20", "#0b6e4f"], ["#101b33", "#1f6feb"], ["#2b0f33", "#8b2fc9"],
  ["#33260f", "#f4a261"], ["#0f2f33", "#2ec4b6"], ["#33101a", "#e5383b"], ["#22220f", "#a3b18a"]
];

for (let i = 0; i < palettes.length; i++) {
  const [dark, bright] = palettes[i];
  const n = i + 1;
  write("posters/poster-" + n + ".svg", `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" role="img" aria-label="Póster de ejemplo ${n}">
  <defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${bright}"/></linearGradient></defs>
  <rect width="300" height="450" fill="url(#p)"/>
  <g opacity="0.22" fill="#ffffff">
    <circle cx="40" cy="60" r="2"/><circle cx="260" cy="120" r="2"/><circle cx="90" cy="390" r="2"/><circle cx="230" cy="330" r="2"/>
  </g>
  <rect x="18" y="18" width="264" height="414" rx="12" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
  <g transform="translate(150 190)">
    <rect x="-56" y="-34" width="112" height="68" rx="12" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="4"/>
    <path d="M-14 -14l34 14-34 14z" fill="rgba(255,255,255,0.9)"/>
    <path d="M-40 -52v-16M0 -52v-16M40 -52v-16" stroke="rgba(255,255,255,0.7)" stroke-width="4"/>
  </g>
  <text x="150" y="300" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Arial" font-size="26" font-weight="800">XUPER DEMO</text>
  <text x="150" y="330" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-family="Segoe UI, Arial" font-size="15">Título de ejemplo ${n}</text>
</svg>`);

  write("posters/backdrop-" + n + ".svg", `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="Fondo de ejemplo ${n}">
  <defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${bright}"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#b)"/>
  <g opacity="0.2" fill="#ffffff"><circle cx="80" cy="70" r="2"/><circle cx="520" cy="120" r="2"/><circle cx="300" cy="300" r="2"/></g>
  <text x="40" y="300" fill="#ffffff" font-family="Segoe UI, Arial" font-size="34" font-weight="800">XUPER DEMO ${n}</text>
</svg>`);
}

write("themes/navidad/logo.svg", navidadLogo);
write("themes/navidad/splash.svg", navidadSplash);
write("themes/navidad/background.svg", navidadBackground);
write("themes/navidad/card-frame.svg", navidadFrame);
write("themes/navidad/badge.svg", navidadBadge);
write("themes/default/logo.svg", defaultLogo);
console.log("Assets generados en", ASSETS);
