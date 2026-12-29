import { getData } from './store.js';
import {
  escapeHtml,
  prefersReducedMotion,
  openOverlayModal,
  closeOverlayModal
} from './utils.js';

const SLIDE_DURATION_MS = 6500;

const startFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function getStatsSnapshot() {
  const data = getData();
  const start = new Date(data.startDate || '2025-10-31T00:00:00');
  const validStart = Number.isNaN(start.getTime()) ? new Date('2025-10-31T00:00:00') : start;
  const now = new Date();
  const totalSec = Math.max(0, Math.floor((now - validStart) / 1000));
  const totalDays = Math.floor(totalSec / 86400);
  const totalHours = Math.floor(totalSec / 3600);
  const heartbeatsM = (((totalSec / 60) * 72) / 1_000_000).toFixed(1);

  const places = data.places || [];
  const dreams = data.dreams || [];
  const doneDreams = dreams.filter((d) => d.done);
  const chapters = data.chapters || [];
  const reasons = data.reasons || [];
  const wrapped = data.wrapped || {};

  return {
    title: data.hero?.title || 'João & Amanda',
    formattedStart: startFormatter.format(validStart),
    totalDays,
    totalHours,
    heartbeatsM,
    places,
    doneDreams,
    totalDreams: dreams.length,
    chaptersCount: chapters.length,
    reasons,
    badge: wrapped.badge || 'A Nossa Retrospetiva',
    buttonLabel: wrapped.buttonLabel || 'Ver o Nosso Wrapped',
    highlightTitle: wrapped.highlightTitle || 'Momentos dignos de filme',
    highlightBody: wrapped.highlightBody || '',
    nextWish: wrapped.nextWish || ''
  };
}

let isExportingPng = false;

async function ensureCanvasFontsLoaded() {
  if (!document.fonts) return;
  try {
    if (typeof document.fonts.load === 'function') {
      await Promise.allSettled([
        document.fonts.load('600 104px "Cormorant Garamond"'),
        document.fonts.load('italic 500 44px "Cormorant Garamond"'),
        document.fonts.load('600 68px "Plus Jakarta Sans"'),
        document.fonts.load('500 30px "Plus Jakarta Sans"'),
        document.fonts.load('400 32px "Plus Jakarta Sans"')
      ]);
    }
    if (document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Segue com fontes de fallback caso indisponível offline
  }
}

async function downloadStoryCardPng(stats) {
  if (isExportingPng) return;
  isExportingPng = true;

  try {
    await ensureCanvasFontsLoaded();

    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Fundo noturno
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, W, H);

    // Brilho radial âmbar
    const glow = ctx.createRadialGradient(W / 2, H * 0.36, 40, W / 2, H * 0.36, 680);
    glow.addColorStop(0, 'rgba(229, 180, 116, 0.22)');
    glow.addColorStop(0.55, 'rgba(26, 36, 60, 0.24)');
    glow.addColorStop(1, 'rgba(7, 9, 14, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Estrelas determinísticas
    for (let i = 0; i < 110; i += 1) {
      const sx = ((i * 197 + 83) % (W - 140)) + 70;
      const sy = ((i * 313 + 127) % (H - 160)) + 80;
      const sr = (i % 3) * 0.9 + 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = i % 5 === 0 ? 'rgba(229, 180, 116, 0.72)' : 'rgba(245, 242, 235, 0.45)';
      ctx.fill();
    }

    // Moldura editorial dupla alinhada ao pixel
    ctx.strokeStyle = 'rgba(229, 180, 116, 0.38)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.strokeStyle = 'rgba(245, 242, 235, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(74.5, 74.5, W - 149, H - 149);

    // Topo
    ctx.fillStyle = '#E5B474';
    ctx.textAlign = 'center';
    ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(stats.badge, W / 2, 210);

    ctx.fillStyle = '#F5F2EB';
    ctx.font = '600 104px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(stats.title, W / 2, 340);

    ctx.fillStyle = '#9EA6B8';
    ctx.font = '400 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Desde ${stats.formattedStart}`, W / 2, 410);

    // 3 Caixas de estatísticas
    const metrics = [
      { val: stats.totalDays.toLocaleString('pt-PT'), label: 'dias lado a lado' },
      { val: String(stats.places.length), label: 'lugares especiais no mapa' },
      { val: String(stats.doneDreams.length), label: 'sonhos já cumpridos' }
    ];

    const boxW = W - 220;
    const boxH = 195;
    let curY = 500;

    metrics.forEach((m) => {
      ctx.fillStyle = 'rgba(16, 20, 31, 0.86)';
      ctx.strokeStyle = 'rgba(229, 180, 116, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(110, curY, boxW, boxH, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E5B474';
      ctx.font = '600 68px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(m.val, W / 2, curY + 98);

      ctx.fillStyle = '#F5F2EB';
      ctx.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(m.label, W / 2, curY + 150);

      curY += boxH + 34;
    });

    // Lugares visitados
    const placeNames = stats.places.map((p) => p.name).join(', ');
    ctx.fillStyle = '#9EA6B8';
    ctx.font = '400 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const placeLines = wrapCanvasText(ctx, placeNames, W - 240).slice(0, 2);
    placeLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 1255 + i * 38);
    });

    // Desejo para o futuro
    ctx.fillStyle = '#E5B474';
    ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Para os próximos capítulos', W / 2, 1410);

    ctx.fillStyle = '#F5F2EB';
    ctx.font = 'italic 500 44px "Cormorant Garamond", Georgia, serif';
    const wishLines = wrapCanvasText(ctx, `“${stats.nextWish}”`, W - 220).slice(0, 4);
    wishLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 1480 + i * 58);
    });

    // Assinatura final
    ctx.fillStyle = '#9EA6B8';
    ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Feito pelo João para a Amanda', W / 2, H - 115);

    ctx.restore();

    await new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'joao-e-amanda-wrapped.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        }
        resolve();
      }, 'image/png');
    });
  } finally {
    isExportingPng = false;
  }
}

export function initWrapped() {
  const openBtn = document.getElementById('wrapped-open-btn');
  const openLabelEl = document.getElementById('wrapped-open-label');
  const modal = document.getElementById('wrapped-modal');
  const barsEl = document.getElementById('wrapped-bars');
  const stageEl = document.getElementById('wrapped-slide-stage');
  const prevBtn = document.getElementById('wrapped-prev');
  const nextBtn = document.getElementById('wrapped-next');
  const pauseBtn = document.getElementById('wrapped-pause');
  const closeBtn = document.getElementById('wrapped-close');

  if (!openBtn || !modal || !stageEl) return { refresh: () => {} };

  const pauseIcon = pauseBtn ? pauseBtn.querySelector('.wrapped-icon-pause') : null;
  const playIcon = pauseBtn ? pauseBtn.querySelector('.wrapped-icon-play') : null;

  const TOTAL_SLIDES = 5;
  let slideIdx = 0;
  let isOpen = false;
  let isPaused = false;
  let currentRatio = 0;
  let slideStart = 0;
  let rafId = 0;

  function syncTriggerLabel() {
    const { wrapped } = getData();
    if (openLabelEl) {
      openLabelEl.textContent = wrapped?.buttonLabel || 'Ver o Nosso Wrapped';
    }
  }

  function syncPauseBtnUI() {
    if (!pauseBtn) return;
    const autoRuns = !prefersReducedMotion() && slideIdx < TOTAL_SLIDES - 1;
    pauseBtn.hidden = !autoRuns;
    pauseBtn.setAttribute(
      'aria-label',
      isPaused ? 'Retomar avanço automático' : 'Pausar avanço automático'
    );
    if (pauseIcon) pauseIcon.hidden = isPaused;
    if (playIcon) playIcon.hidden = !isPaused;
  }

  function buildBars() {
    barsEl.innerHTML = Array.from({ length: TOTAL_SLIDES }, (_, i) => `
      <span class="wrapped-bar">
        <span class="wrapped-bar-fill" data-bar-fill="${i}"></span>
      </span>
    `).join('');
  }

  function updateBarsProgress(ratio = 0) {
    currentRatio = Math.max(0, Math.min(1, ratio));
    barsEl.querySelectorAll('[data-bar-fill]').forEach((fill, i) => {
      let scale = 0;
      if (i < slideIdx) scale = 1;
      else if (i === slideIdx) scale = currentRatio;
      fill.style.transform = `scaleX(${scale.toFixed(3)})`;
    });
  }

  function renderSlide() {
    const stats = getStatsSnapshot();

    if (slideIdx === 0) {
      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">${escapeHtml(stats.badge)}</span>
          <h3 class="wrapped-heading">${stats.totalDays.toLocaleString('pt-PT')} dias de nós</h3>
          <p class="wrapped-lead">Desde ${escapeHtml(stats.formattedStart)}, foram <strong>${stats.totalHours.toLocaleString('pt-PT')} horas</strong> lado a lado e cerca de <strong>${escapeHtml(stats.heartbeatsM)} milhões</strong> de batimentos cardíacos.</p>
        </div>
      `;
    } else if (slideIdx === 1) {
      const placesMarkup = stats.places
        .slice(0, 6)
        .map((p) => `<li class="wrapped-chip">${escapeHtml(p.name)}</li>`)
        .join('');
      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">O Nosso Mapa</span>
          <h3 class="wrapped-heading">${stats.places.length} ${stats.places.length === 1 ? 'lugar onde fomos felizes' : 'lugares onde fomos felizes'}</h3>
          <ul class="wrapped-chips" role="list">${placesMarkup}</ul>
          <p class="wrapped-lead">Cada quilómetro valeu a pena só pela tua companhia.</p>
        </div>
      `;
    } else if (slideIdx === 2) {
      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">${stats.doneDreams.length} sonhos já cumpridos</span>
          <h3 class="wrapped-heading">${escapeHtml(stats.highlightTitle)}</h3>
          <p class="wrapped-lead">${escapeHtml(stats.highlightBody)}</p>
        </div>
      `;
    } else if (slideIdx === 3) {
      const topReason = stats.reasons[0] || 'Por seres exatamente quem és.';
      const secondReason = stats.reasons[2] || '';
      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">O que mais guardo de ti</span>
          <blockquote class="wrapped-quote">“${escapeHtml(topReason)}”</blockquote>
          ${secondReason ? `<p class="wrapped-lead">${escapeHtml(secondReason)}</p>` : ''}
        </div>
      `;
    } else {
      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <div class="wrapped-summary-card">
            <span class="wrapped-kicker">${escapeHtml(stats.title)}</span>
            <div class="wrapped-mini-stats">
              <div><strong>${stats.totalDays}</strong><span>dias</span></div>
              <div><strong>${stats.places.length}</strong><span>lugares</span></div>
              <div><strong>${stats.doneDreams.length}</strong><span>sonhos</span></div>
            </div>
            <p class="wrapped-wish">“${escapeHtml(stats.nextWish)}”</p>
          </div>
          <button class="btn-primary wrapped-save-btn" id="wrapped-download-btn" type="button">Guardar cartão na galeria</button>
        </div>
      `;

      const dlBtn = stageEl.querySelector('#wrapped-download-btn');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          downloadStoryCardPng(stats);
        });
      }
    }

    if (prevBtn) prevBtn.disabled = slideIdx === 0;
    if (nextBtn) {
      nextBtn.textContent = slideIdx === TOTAL_SLIDES - 1 ? 'Concluir' : 'Seguinte';
    }
    syncPauseBtnUI();
  }

  function stepTimer(now) {
    rafId = 0;
    if (!isOpen || isPaused) return;
    if (prefersReducedMotion() || slideIdx === TOTAL_SLIDES - 1) {
      updateBarsProgress(1);
      return;
    }
    const elapsed = now - slideStart;
    const ratio = elapsed / SLIDE_DURATION_MS;
    if (ratio >= 1) {
      goToSlide(slideIdx + 1);
      return;
    }
    updateBarsProgress(ratio);
    rafId = requestAnimationFrame(stepTimer);
  }

  function togglePause() {
    if (!isOpen || prefersReducedMotion() || slideIdx === TOTAL_SLIDES - 1) return;
    isPaused = !isPaused;
    syncPauseBtnUI();
    if (isPaused) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      slideStart = performance.now() - currentRatio * SLIDE_DURATION_MS;
      rafId = requestAnimationFrame(stepTimer);
    }
  }

  function goToSlide(next) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (next >= TOTAL_SLIDES) {
      closeWrapped();
      return;
    }
    slideIdx = Math.max(0, next);
    renderSlide();
    slideStart = performance.now();
    updateBarsProgress(prefersReducedMotion() || slideIdx === TOTAL_SLIDES - 1 ? 1 : 0);
    if (!isPaused) {
      rafId = requestAnimationFrame(stepTimer);
    }
  }

  function openWrapped() {
    isOpen = true;
    isPaused = false;
    buildBars();
    openOverlayModal(modal, { focusTarget: closeBtn, originEl: openBtn });
    goToSlide(0);
  }

  function closeWrapped() {
    isOpen = false;
    isPaused = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    closeOverlayModal(modal);
  }

  openBtn.addEventListener('click', openWrapped);
  closeBtn.addEventListener('click', closeWrapped);
  if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
  prevBtn.addEventListener('click', () => goToSlide(slideIdx - 1));
  nextBtn.addEventListener('click', () => goToSlide(slideIdx + 1));

  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') closeWrapped();
    else if (e.key === 'ArrowRight') goToSlide(slideIdx + 1);
    else if (e.key === 'ArrowLeft' && slideIdx > 0) goToSlide(slideIdx - 1);
  });

  syncTriggerLabel();
  return { refresh: syncTriggerLabel };
}
