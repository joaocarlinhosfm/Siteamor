import { prefersReducedMotion } from './utils.js';

const MAX_STARS = 90;

function seededUnit(seed) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Estrelas semeadas por ID estável em coordenadas normalizadas [0..1] (D3motion §7)
// para nunca saltarem quando a barra de endereço mobile redimensiona o viewport.
const STAR_CATALOG = Array.from({ length: MAX_STARS }, (_, id) => ({
  id,
  u: seededUnit(id * 17 + 3),
  v: seededUnit(id * 31 + 11),
  r: seededUnit(id * 47 + 19) * 1.35 + 0.45,
  alpha: seededUnit(id * 61 + 29) * 0.52 + 0.22,
  speed: seededUnit(id * 79 + 37) * 0.0022 + 0.001,
  phase: seededUnit(id * 97 + 43) * Math.PI * 2
}));

export function initStarfield() {
  const canvas = document.getElementById('starfield-canvas');
  const heroEl = document.getElementById('hero') || canvas?.parentElement;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const pointer = { x: -999, y: -999, active: false };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let activeCount = 60;
  let inView = true;
  let rafId = 0;

  function resize() {
    const nextW = Math.max(1, Math.round(canvas.clientWidth));
    const nextH = Math.max(1, Math.round(canvas.clientHeight));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 3);

    if (nextW === width && nextH === height && nextDpr === dpr) return;

    width = nextW;
    height = nextH;
    dpr = nextDpr;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    activeCount = Math.min(
      MAX_STARS,
      Math.max(45, Math.floor((width * height) / 7500))
    );
    paintFrame(performance.now());
  }

  function paintFrame(time) {
    if (!width || !height) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    const reduced = prefersReducedMotion();

    for (let i = 0; i < activeCount; i += 1) {
      const star = STAR_CATALOG[i];
      const sx = star.u * width;
      const sy = star.v * height;
      const twinkle = reduced ? 0 : Math.sin(time * star.speed + star.phase) * 0.22;
      let dx = 0;
      let dy = 0;

      if (pointer.active && !reduced) {
        const distX = sx - pointer.x;
        const distY = sy - pointer.y;
        const dist = Math.hypot(distX, distY);
        if (dist < 110 && dist > 0) {
          const push = (1 - dist / 110) * 12;
          dx = (distX / dist) * push;
          dy = (distY / dist) * push;
        }
      }

      ctx.beginPath();
      ctx.arc(sx + dx, sy + dy, star.r, 0, Math.PI * 2);
      const a = Math.max(0.1, Math.min(0.95, star.alpha + twinkle));
      ctx.fillStyle = `rgba(245, 242, 235, ${a.toFixed(3)})`;
      ctx.fill();
    }
  }

  function shouldAnimate() {
    return inView && !document.hidden && !prefersReducedMotion();
  }

  function tick(time) {
    rafId = 0;
    paintFrame(time);
    if (shouldAnimate()) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function syncLoop() {
    if (shouldAnimate()) {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      paintFrame(performance.now());
    }
  }

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
  }

  canvas.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
  canvas.addEventListener('pointerdown', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  if (typeof IntersectionObserver === 'function' && heroEl) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting;
        });
        syncLoop();
      },
      { rootMargin: '120px' }
    );
    observer.observe(heroEl);
  }

  document.addEventListener('visibilitychange', syncLoop);
  window.addEventListener('resize', resize);

  resize();
  syncLoop();
}
