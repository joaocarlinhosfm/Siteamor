import { getData } from './store.js';
import { escapeHtml, buildWhatsAppUrl, whatsappIconSvg } from './utils.js';

export function initScratchCards() {
  const gridEl = document.getElementById('scratch-grid');
  if (!gridEl) return { refresh: () => {}, setEditHandler: () => {} };

  let editHandler = null;
  const revealedSet = new Set();
  let activeObservers = [];

  function disconnectObservers() {
    activeObservers.forEach((obs) => obs.disconnect());
    activeObservers = [];
  }

  function paintGoldFoil(canvas, categoryText) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(220, Math.round(rect.width || 300));
    const height = Math.max(150, Math.round(rect.height || 184));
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

    // Moldura interior subtil
    ctx.strokeStyle = 'rgba(24, 16, 6, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // Categoria e ação direta (sem caixa alta gritante)
    ctx.fillStyle = 'rgba(20, 14, 6, 0.72)';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(categoryText || 'Encontro surpresa'), width / 2, height / 2 - 12);

    ctx.fillStyle = '#140E06';
    ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Raspa para descobrir', width / 2, height / 2 + 13);

    return { ctx, width, height };
  }

  function mountScratchInteraction(cardEl, item) {
    const canvas = cardEl.querySelector('.scratch-canvas');
    const quickRevealBtn = cardEl.querySelector('.scratch-a11y-btn');
    const recoverBtn = cardEl.querySelector('[data-recover-scratch]');
    if (!canvas) return;

    let foil = paintGoldFoil(canvas, item.category);
    let lastSizeKey = `${foil.width}x${foil.height}`;
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    let scratchedDist = 0;
    let done = revealedSet.has(item.id);

    if (done) {
      cardEl.classList.add('is-revealed');
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!done && scratchedDist === 0 && canvas.isConnected) {
          foil = paintGoldFoil(canvas, item.category);
          lastSizeKey = `${foil.width}x${foil.height}`;
        }
      });
    }

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (done || scratchedDist > 0 || !canvas.isConnected) return;
        const rect = canvas.getBoundingClientRect();
        const nextKey = `${Math.round(rect.width)}x${Math.round(rect.height)}`;
        if (rect.width > 0 && nextKey !== lastSizeKey) {
          foil = paintGoldFoil(canvas, item.category);
          lastSizeKey = `${foil.width}x${foil.height}`;
        }
      });
      ro.observe(cardEl);
      activeObservers.push(ro);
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

      const threshold = Math.max(340, (width * height) / 105);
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
        lastSizeKey = `${foil.width}x${foil.height}`;
      });
    }
  }

  function render() {
    disconnectObservers();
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
                <div class="scratch-cat-row">
                  <span class="scratch-cat">${escapeHtml(item.category || 'Encontro')}</span>
                  <span class="dream-edit-pill">Editar</span>
                </div>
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
              <span class="scratch-cat">${escapeHtml(item.category || 'Encontro surpresa')}</span>
              <h3 class="scratch-title">${escapeHtml(item.title)}</h3>
              <p class="scratch-detail">${escapeHtml(item.detail)}</p>
              <div class="scratch-actions">
                <a class="btn-ghost scratch-wa-btn" href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">
                  ${whatsappIconSvg()}
                  <span>Marcar no WhatsApp</span>
                </a>
                <button class="scratch-recover-btn" type="button" data-recover-scratch="${escapeHtml(item.id)}">Cobrir</button>
              </div>
            </div>
            <canvas class="scratch-canvas" aria-hidden="true"></canvas>
            <button class="scratch-a11y-btn" type="button">Revelar: ${escapeHtml(item.title)}</button>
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
