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

  function paintGoldFoil(canvas, categoryText, previousStrokes = []) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(220, Math.round(rect.width || 300));
    const height = Math.max(150, Math.round(rect.height || 184));
    // Suporta nitidez total 3x em ecrãs Retina modernos (D3motion §8)
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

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

    // Moldura interior alinhada ao pixel físico (D3motion §8: snap stationary hairlines)
    ctx.strokeStyle = 'rgba(24, 16, 6, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(12.5, 12.5, width - 25, height - 25);

    // Categoria e ação direta
    ctx.fillStyle = 'rgba(20, 14, 6, 0.74)';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(categoryText || 'Encontro surpresa'), width / 2, height / 2 - 12);

    ctx.fillStyle = '#140E06';
    ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Raspa para descobrir', width / 2, height / 2 + 13);

    // Reproduz traços normalizados já raspados caso o viewport redimensione a meio da interação
    if (previousStrokes.length > 0) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of previousStrokes) {
        ctx.beginPath();
        if (stroke.type === 'dot') {
          ctx.arc(stroke.ux * width, stroke.uy * height, 17, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.moveTo(stroke.ux0 * width, stroke.uy0 * height);
          ctx.lineTo(stroke.ux1 * width, stroke.uy1 * height);
          ctx.stroke();
        }
      }
    }

    return { ctx, width, height, dpr };
  }

  function mountScratchInteraction(cardEl, item) {
    const canvas = cardEl.querySelector('.scratch-canvas');
    const quickRevealBtn = cardEl.querySelector('.scratch-a11y-btn');
    const recoverBtn = cardEl.querySelector('[data-recover-scratch]');
    if (!canvas) return;

    const strokes = [];
    let foil = paintGoldFoil(canvas, item.category, strokes);
    let lastSizeKey = `${foil.width}x${foil.height}@${foil.dpr}`;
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
        if (!done && canvas.isConnected) {
          foil = paintGoldFoil(canvas, item.category, strokes);
          lastSizeKey = `${foil.width}x${foil.height}@${foil.dpr}`;
        }
      });
    }

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (done || !canvas.isConnected) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const nextKey = `${Math.round(rect.width)}x${Math.round(rect.height)}@${dpr}`;
        if (rect.width > 0 && nextKey !== lastSizeKey) {
          foil = paintGoldFoil(canvas, item.category, strokes);
          lastSizeKey = `${foil.width}x${foil.height}@${foil.dpr}`;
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
      if (!rect.width || !rect.height) return;

      const { ctx, width, height } = foil;
      // Conversão explícita para coordenadas lógicas da cena (D3motion §6)
      const x = ((clientX - rect.left) * width) / rect.width;
      const y = ((clientY - rect.top) * height) / rect.height;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      if (isStart) {
        ctx.arc(x, y, 17, 0, Math.PI * 2);
        ctx.fill();
        strokes.push({ type: 'dot', ux: x / width, uy: y / height });
        scratchedDist += 28;
      } else {
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
        strokes.push({
          type: 'seg',
          ux0: lastX / width,
          uy0: lastY / height,
          ux1: x / width,
          uy1: y / height
        });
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

    const stopDraw = (e) => {
      if (drawing && e && e.pointerId !== undefined) {
        try {
          if (canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignora
        }
      }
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
        strokes.length = 0;
        revealedSet.delete(item.id);
        cardEl.classList.remove('is-revealed');
        foil = paintGoldFoil(canvas, item.category, strokes);
        lastSizeKey = `${foil.width}x${foil.height}@${foil.dpr}`;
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
