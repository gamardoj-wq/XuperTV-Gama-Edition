/* Partículas ligeras en Canvas 2D, pensadas para no competir con el vídeo:
   densidad configurable, DPR limitado, tope de FPS, pausa al ocultar la
   pestaña y desactivación con prefers-reduced-motion o equipos de bajos recursos. */
let current = null;

export function stopParticles() {
  if (!current) return;
  current.stop();
  current = null;
}

export function startParticles(canvas, options = {}) {
  stopParticles();
  if (!canvas) return null;
  const kind = options.kind || "snow";
  const density = Math.max(0, Math.min(200, Math.round(Number(options.density) || 0)));
  if (!density) return null;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const factor = lowEnd && options.disableOnLowEnd ? 0.35 : 1;
  const count = Math.max(1, Math.round(density * factor));
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return null;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const maxFps = Math.min(120, Math.max(15, Number(options.maxFps) || 60));
  const frameInterval = 1000 / maxFps;
  const particles = [];
  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let running = true;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticle() {
    const base = { x: Math.random() * width, y: Math.random() * height, alpha: 0.3 + Math.random() * 0.6, phase: Math.random() * Math.PI * 2 };
    if (kind === "confetti") {
      return Object.assign(base, { w: 3 + Math.random() * 5, h: 6 + Math.random() * 8, vy: 0.6 + Math.random() * 1.4, vx: -0.4 + Math.random() * 0.8, rot: Math.random() * Math.PI, vr: -0.03 + Math.random() * 0.06, color: ["#f4c430", "#e50914", "#2ec4b6", "#ff7b00"][Math.floor(Math.random() * 4)] });
    }
    if (kind === "stars") {
      return Object.assign(base, { r: 0.6 + Math.random() * 1.6, vy: 0.05 + Math.random() * 0.15 });
    }
    return Object.assign(base, { r: 1 + Math.random() * 2.6, vy: 0.35 + Math.random() * 1.1, vx: -0.25 + Math.random() * 0.5 });
  }

  for (let i = 0; i < count; i++) particles.push(makeParticle());

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const particle of particles) {
      particle.y += particle.vy;
      particle.x += particle.vx || 0;
      particle.phase += 0.02;
      if (particle.y > height + 12) { particle.y = -12; particle.x = Math.random() * width; }
      if (particle.x < -12) particle.x = width + 12;
      if (particle.x > width + 12) particle.x = -12;
      if (kind === "confetti") {
        particle.rot += particle.vr;
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rot);
        ctx.globalAlpha = particle.alpha;
        ctx.fillStyle = particle.color;
        ctx.fillRect(-particle.w / 2, -particle.h / 2, particle.w, particle.h);
        ctx.restore();
      } else if (kind === "stars") {
        ctx.globalAlpha = 0.35 + Math.abs(Math.sin(particle.phase)) * 0.6;
        ctx.fillStyle = "#fff7d6";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = particle.alpha;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(timestamp) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    if (timestamp - last < frameInterval) return;
    last = timestamp;
    draw();
  }

  function onVisibility() {
    if (!document.hidden) last = 0;
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(loop);

  current = {
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, width, height);
    }
  };
  return current;
}
