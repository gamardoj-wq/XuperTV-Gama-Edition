(function () {
  "use strict";
  /* Partículas ligeras para el tema estacional (Canvas 2D). */
  var current = null;

  function stop() {
    if (!current) return;
    current.stop();
    current = null;
  }

  function start(canvas, options) {
    stop();
    options = options || {};
    if (!canvas) return null;
    var density = Math.max(0, Math.min(200, Math.round(Number(options.density) || 0)));
    if (!density) return null;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    var lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    var count = Math.max(1, Math.round(density * (lowEnd && options.disableOnLowEnd ? 0.35 : 1)));
    var kind = options.kind || "snow";
    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var maxFps = Math.min(120, Math.max(15, Number(options.maxFps) || 60));
    var frameInterval = 1000 / maxFps;
    var width = 0, height = 0, raf = 0, last = 0, running = true;
    var particles = [];

    function resize() {
      width = 1920;
      height = 1080;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function make() {
      var base = { x: Math.random() * width, y: Math.random() * height, alpha: 0.3 + Math.random() * 0.6, phase: Math.random() * Math.PI * 2 };
      if (kind === "confetti") {
        return Object.assign(base, { w: 3 + Math.random() * 5, h: 6 + Math.random() * 8, vy: 0.6 + Math.random() * 1.4, vx: -0.4 + Math.random() * 0.8, rot: Math.random() * Math.PI, vr: -0.03 + Math.random() * 0.06, color: ["#f4c430", "#e50914", "#2ec4b6", "#ff7b00"][Math.floor(Math.random() * 4)] });
      }
      if (kind === "stars") return Object.assign(base, { r: 0.6 + Math.random() * 1.6, vy: 0.05 + Math.random() * 0.15 });
      return Object.assign(base, { r: 1 + Math.random() * 2.6, vy: 0.35 + Math.random() * 1.1, vx: -0.25 + Math.random() * 0.5 });
    }

    for (var i = 0; i < count; i++) particles.push(make());

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y += p.vy;
        p.x += p.vx || 0;
        p.phase += 0.02;
        if (p.y > height + 12) { p.y = -12; p.x = Math.random() * width; }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (kind === "confetti") {
          p.rot += p.vr;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        } else if (kind === "stars") {
          ctx.globalAlpha = 0.35 + Math.abs(Math.sin(p.phase)) * 0.6;
          ctx.fillStyle = "#fff7d6";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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

    resize();
    raf = requestAnimationFrame(loop);
    current = {
      stop: function () {
        running = false;
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, width, height);
      }
    };
    return current;
  }

  window.ThemeParticles = { start: start, stop: stop };
})();
