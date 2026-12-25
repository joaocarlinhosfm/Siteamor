import { getData } from './store.js';
import { escapeHtml, buildWhatsAppUrl } from './utils.js';

export function initScratchCards() {
  const gridEl = document.getElementById('scratch-grid');
  if (!gridEl) return { refresh: () => {}, setEditHandler: () => {} };

  let editHandler = null;
  const revealedSet = new Set();

  function paintGoldFoil(canvas, categoryText) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width || 300));
    const height = Math.max(150, Math.round(rect.height || 176));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Película metálica dourada
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#9E7339');
    grad.addColorStop(0.32, '#DFB474');
    grad.addColorStop(0.55, '#F2D39E');
    grad.addColorStop(0.78, '#C89854');
    grad.addColorStop(1, '#8C622C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Textura subtil de brilho metálico
    ctx.fillStyle = 'rgba(255, 248, 232, 0.16)';
    for (let i = 0; i < 42; i += 1) {
      const sx = ((i * 73) % width);
      const sy = ((i * 47) % height);
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.7 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moldura interior fina
    ctx.strokeStyle = 'rgba(24, 16, 6, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    // Etiqueta e instrução
    ctx.fillStyle = 'rgba(22, 16, 8, 0.74)';
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(categoryText || 'SURPRESA').toUpperCase(), width / 2, height / 2 - 14);

    ctx.fillStyle = '#140E06';
    ctx.font = '600 19px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Raspa com o dedo para descobrir', width / 2, height / 2 + 12);

    return { ctx, width, height };
  }

  function mountScratchInteraction(cardEl, item) {
    const canvas = cardEl.querySelector('.scratch-canvas');
    const quickRevealBtn = cardEl.querySelector('.scratch-a11y-btn');
    const recoverBtn = cardEl.querySelector('[data-recover-scratch]');
    if (!canvas) return;

    let foil = paintGoldFoil(canvas, item.category);
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    let scratchedDist = 0;
    let done = revealedSet.has(item.id);

    if (done) {
      cardEl.classList.add('is-revealed');
    }

    function completeReveal() {
      if (done) return;
      done = true;
      revealedSet.add(item.id);
      cardEl.classList.add('is-revealed');
      if (navigator.vibrate) {
        try {
          navigator.vibrate(18);
        } catch {
          // Ignora caso não suportado
        }
      }
    }

    function scratchAt(clientX, clientY, isStart = false) {
      if (done) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const { ctx, width, height } = foil;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      if (isStart) {
        ctx.arc(x, y, 17, 0, Math.PI * 2);
        ctx.fill();
        scratchedDist += 28;
      } else {
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
        scratchedDist += Math.hypot(x - lastX, y - lastY);
      }

      lastX = x;
      lastY = y;

      const threshold = Math.max(360, (width * height) / 105);
      if (scratchedDist >= threshold) {
        completeReveal();
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (done || editHandler) return;
      drawing = true;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignora
      }
      scratchAt(e.clientX, e.clientY, true);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing || done || editHandler) return;
      scratchAt(e.clientX, e.clientY, false);
    });

    const stopDraw = () => {
      drawing = false;
    };
    canvas.addEventListener('pointerup', stopDraw);
    canvas.addEventListener('pointercancel', stopDraw);

    if (quickRevealBtn) {
      quickRevealBtn.addEventListener('click', () => completeReveal());
    }

    if (recoverBtn) {
      recoverBtn.addEventListener('click', () => {
        done = false;
        scratchedDist = 0;
        revealedSet.delete(item.id);
        cardEl.classList.remove('is-revealed');
        foil = paintGoldFoil(canvas, item.category);
      });
    }
  }

  function render() {
    const data = getData();
    const cards = data.scratchCards || [];
    const phone = data.whatsapp?.phone || '';
    const isEditing = Boolean(editHandler);

    if (isEditing) {
      gridEl.innerHTML = cards
        .map(
          (item) => `
            <button class="scratch-card is-edit-card" type="button" data-edit-scratch="${escapeHtml(item.id)}">
              <div class="scratch-prize">
                <span class="scratch-cat">${escapeHtml(item.category || 'Encontro')} · Toca para editar</span>
                <h3 class="scratch-title">${escapeHtml(item.title)}</h3>
                <p class="scratch-detail">${escapeHtml(item.detail)}</p>
              </div>
            </button>
          `
        )
        .join('');
      return;
    }

    gridEl.innerHTML = cards
      .map((item) => {
        const waMsg = `Amor, acabei de raspar o cartão «${item.title}» no nosso site e quero marcar este encontro contigo!`;
        const waHref = buildWhatsAppUrl(waMsg, phone);
        return `
          <article class="scratch-card" data-scratch-id="${escapeHtml(item.id)}">
            <div class="scratch-prize">
              <span class="scratch-cat">${escapeHtml(item.category || 'Encontro Surpresa')}</span>
              <h3 class="scratch-title">${escapeHtml(item.title)}</h3>
              <p class="scratch-detail">${escapeHtml(item.detail)}</p>
              <div class="scratch-actions">
                <a class="btn-ghost scratch-wa-btn" href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">Marcar no WhatsApp</a>
                <button class="scratch-recover-btn" type="button" data-recover-scratch="${escapeHtml(item.id)}">Voltar a cobrir</button>
              </div>
            </div>
            <canvas class="scratch-canvas" aria-hidden="true"></canvas>
            <button class="scratch-a11y-btn" type="button">Revelar raspadinha: ${escapeHtml(item.title)}</button>
          </article>
        `;
      })
      .join('');

    requestAnimationFrame(() => {
      cards.forEach((item) => {
        const el = gridEl.querySelector(`[data-scratch-id="${CSS.escape(item.id)}"]`);
        if (el) mountScratchInteraction(el, item);
      });
    });
  }

  gridEl.addEventListener('click', (e) => {
    if (typeof editHandler !== 'function') return;
    const btn = e.target.closest('[data-edit-scratch]');
    if (btn) editHandler(btn.dataset.editScratch);
  });

  render();

  return {
    refresh: render,
    setEditHandler: (fn) => {
      editHandler = fn;
      render();
    }
  };
}
