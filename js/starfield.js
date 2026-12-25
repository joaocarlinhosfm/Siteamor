export function initStarfield() {
  const canvas = document.getElementById('starfield-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: -999, y: -999, active: false };
  let stars = [];
  let width = 0;
  let height = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(90, Math.max(45, Math.floor((width * height) / 7500)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.4 + 0.4,
      alpha: Math.random() * 0.55 + 0.2,
      speed: Math.random() * 0.008 + 0.003,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);

    for (const star of stars) {
      const twinkle = reducedMotion ? 0 : Math.sin(time * star.speed + star.phase) * 0.25;
      let dx = 0;
      let dy = 0;

      if (pointer.active && !reducedMotion) {
        const distX = star.x - pointer.x;
        const distY = star.y - pointer.y;
        const dist = Math.hypot(distX, distY);
        if (dist < 110 && dist > 0) {
          const push = (1 - dist / 110) * 14;
          dx = (distX / dist) * push;
          dy = (distY / dist) * push;
        }
      }

      ctx.beginPath();
      ctx.arc(star.x + dx, star.y + dy, star.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 242, 235, ${Math.max(0.1, Math.min(0.95, star.alpha + twinkle))})`;
      ctx.fill();
    }

    if (!reducedMotion) {
      requestAnimationFrame(draw);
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

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
}
