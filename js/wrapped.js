import { getData } from './store.js';
import { getChapterPhotos } from './timeline.js';
import { renderPortugalBaseMarkup } from './places.js';
import {
  escapeHtml,
  prefersReducedMotion,
  openOverlayModal,
  closeOverlayModal
} from './utils.js';

const SLIDE_DURATION_MS = 6200;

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

function resolveCssObjectPosition(pos = '') {
  const raw = String(pos || '').trim().toLowerCase();
  if (!raw || raw === 'center') return 'center 28%';
  return pos;
}

function resolveFocusPoint(pos = '', isPortrait = false) {
  const raw = String(pos || '').trim().toLowerCase();
  let fx = 0.5;
  let fy = isPortrait ? 0.28 : 0.5;
  if (raw.includes('top')) fy = 0.14;
  else if (raw.includes('bottom')) fy = 0.84;
  if (raw.includes('left')) fx = 0.2;
  else if (raw.includes('right')) fx = 0.8;
  return { fx, fy };
}

function pickHighlightPhotos(livedChapters, allPhotos, maxCount = 4) {
  if (!allPhotos.length) return [];

  const withPhotos = livedChapters.filter((c) => c.resolvedPhotos.length > 0);
  const picked = [];
  const usedUrls = new Set();

  if (withPhotos.length > 0) {
    const count = Math.min(maxCount, withPhotos.length);
    for (let i = 0; i < count; i += 1) {
      const idx =
        count === 1
          ? 0
          : Math.round((i * (withPhotos.length - 1)) / (count - 1));
      const photo = withPhotos[idx].resolvedPhotos[0];
      if (photo && photo.url && !usedUrls.has(photo.url)) {
        usedUrls.add(photo.url);
        picked.push({
          ...photo,
          chapterTitle: withPhotos[idx].title
        });
      }
    }
  }

  for (const p of allPhotos) {
    if (picked.length >= maxCount) break;
    if (p.url && !usedUrls.has(p.url)) {
      usedUrls.add(p.url);
      picked.push(p);
    }
  }

  return picked;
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
  const pendingDreams = dreams.filter((d) => !d.done);
  const rawChapters = data.chapters || [];
  const reasons = data.reasons || [];
  const wrapped = data.wrapped || {};

  const enrichedChapters = rawChapters.map((ch) => ({
    ...ch,
    resolvedPhotos: getChapterPhotos(ch)
  }));

  const livedChapters = enrichedChapters.filter((ch) => {
    if (ch.resolvedPhotos.length > 0) return true;
    if (ch.id === 'futuro') return false;
    return !/por escrever|ainda vem aí/i.test(`${ch.title || ''} ${ch.date || ''}`);
  });

  const allPhotos = [];
  livedChapters.forEach((ch) => {
    ch.resolvedPhotos.forEach((p) => {
      allPhotos.push({
        url: p.url,
        caption: p.caption || '',
        position: p.position || 'center',
        chapterTitle: ch.title || '',
        chapterDate: ch.date || '',
        chapterLocation: ch.location || ''
      });
    });
  });

  if (allPhotos.length === 0 && data.hero?.photoUrl) {
    allPhotos.push({
      url: data.hero.photoUrl,
      caption: data.hero.title || '',
      position: data.hero.photoPosition || 'center',
      chapterTitle: data.hero.title || ''
    });
  }

  const highlightPhotos = pickHighlightPhotos(livedChapters, allPhotos, 4);

  return {
    title: data.hero?.title || 'João & Amanda',
    formattedStart: startFormatter.format(validStart),
    totalDays,
    totalHours,
    heartbeatsM,
    places,
    doneDreams,
    pendingDreams,
    totalDreams: dreams.length,
    livedChapters,
    allPhotos,
    highlightPhotos,
    reasons,
    badge: wrapped.badge || 'A Nossa Retrospetiva',
    buttonLabel: wrapped.buttonLabel || 'Ver o Nosso Wrapped',
    highlightTitle: wrapped.highlightTitle || 'Momentos dignos de filme',
    highlightBody: wrapped.highlightBody || '',
    nextWish: wrapped.nextWish || ''
  };
}

function buildWrappedSlides(stats) {
  const slides = [];

  // 1. Capa com mosaico de abertura e métricas gerais
  slides.push({ type: 'cover' });

  // 2..N. Um slide visual por cada momento/capítulo vivido (priorizando os que têm fotos, até 7 slides)
  const sortedMoments = [
    ...stats.livedChapters.filter((c) => c.resolvedPhotos.length > 0),
    ...stats.livedChapters.filter((c) => c.resolvedPhotos.length === 0)
  ].slice(0, 7);

  // Mantém a ordem cronológica original de data.chapters
  const selectedIds = new Set(sortedMoments.map((c) => c.id));
  const chronologicalMoments = stats.livedChapters.filter((c) => selectedIds.has(c.id));

  chronologicalMoments.forEach((chapter, index) => {
    slides.push({
      type: 'moment',
      chapter,
      momentIndex: index + 1,
      momentTotal: chronologicalMoments.length
    });
  });

  // Mapa de Portugal & lugares visitados
  if (stats.places.length > 0) {
    slides.push({ type: 'map' });
  }

  // Sonhos cumpridos & razão especial da constelação
  if (stats.doneDreams.length > 0 || stats.reasons.length > 0) {
    slides.push({ type: 'dreams' });
  }

  // Cartão resumo final com mosaico e exportação PNG 1080x1920
  slides.push({ type: 'summary' });

  return slides;
}

function renderPhotoCell(photo, altFallback, extraBadge = '') {
  const pos = escapeHtml(resolveCssObjectPosition(photo.position));
  const alt = escapeHtml(photo.caption || altFallback || 'Fotografia do momento');
  return `
    <div class="wrapped-photo-cell">
      <img class="wrapped-photo-img" src="${escapeHtml(photo.url)}" alt="${alt}" style="object-position: ${pos};" decoding="async" />
      ${extraBadge}
    </div>
  `;
}

function renderMomentMedia(chapter) {
  const photos = chapter.resolvedPhotos || [];
  if (photos.length === 0) {
    const grad = escapeHtml(
      chapter.gradient || 'linear-gradient(140deg, #272238 0%, #101522 100%)'
    );
    return `
      <div class="wrapped-moment-fallback" style="background-image: ${grad};" aria-hidden="true">
        <span>${escapeHtml(chapter.location || chapter.date || '')}</span>
      </div>
    `;
  }

  if (photos.length === 1) {
    const p = photos[0];
    const alt = escapeHtml(p.caption || chapter.title || 'Memória');
    return `
      <figure class="wrapped-media-single">
        <img class="wrapped-img-single" src="${escapeHtml(p.url)}" alt="${alt}" decoding="async" />
        ${p.caption ? `<figcaption class="wrapped-img-caption">${escapeHtml(p.caption)}</figcaption>` : ''}
      </figure>
    `;
  }

  if (photos.length === 2) {
    return `
      <div class="wrapped-media-grid is-duo">
        ${photos.map((p, i) => renderPhotoCell(p, `${chapter.title} (${i + 1})`)).join('')}
      </div>
    `;
  }

  if (photos.length === 3) {
    return `
      <div class="wrapped-media-grid is-trio">
        ${photos.map((p, i) => renderPhotoCell(p, `${chapter.title} (${i + 1})`)).join('')}
      </div>
    `;
  }

  const visible = photos.slice(0, 4);
  const extra = photos.length - 4;
  return `
    <div class="wrapped-media-grid is-quad">
      ${visible
        .map((p, i) => {
          const badge =
            i === 3 && extra > 0
              ? `<span class="wrapped-photo-more">+${extra}</span>`
              : '';
          return renderPhotoCell(p, `${chapter.title} (${i + 1})`, badge);
        })
        .join('')}
    </div>
  `;
}

function renderMiniMapSvg(places) {
  const pts = places.map((p) => ({
    name: p.name,
    x: Number(p.x) || 100,
    y: Number(p.y) || 100
  }));
  const routePoints = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const routeMarkup =
    pts.length > 1
      ? `<polyline class="pt-map-route" points="${routePoints}" />`
      : '';
  const pinsMarkup = pts
    .map(
      (p) => `
        <g>
          <circle cx="${p.x}" cy="${p.y}" r="8" fill="rgba(229, 180, 116, 0.24)" />
          <circle cx="${p.x}" cy="${p.y}" r="3.8" fill="#E5B474" />
        </g>
      `
    )
    .join('');

  return `
    <svg class="wrapped-minimap-svg" viewBox="0 0 240 460" role="img" aria-label="Rota pelos lugares onde fomos felizes">
      ${renderPortugalBaseMarkup()}
      ${routeMarkup}
      ${pinsMarkup}
    </svg>
  `;
}

let isExportingPng = false;

async function ensureCanvasFontsLoaded() {
  if (!document.fonts) return;
  try {
    if (typeof document.fonts.load === 'function') {
      await Promise.allSettled([
        document.fonts.load('600 90px "Cormorant Garamond"'),
        document.fonts.load('italic 500 38px "Cormorant Garamond"'),
        document.fonts.load('600 44px "Plus Jakarta Sans"'),
        document.fonts.load('500 24px "Plus Jakarta Sans"'),
        document.fonts.load('400 26px "Plus Jakarta Sans"')
      ]);
    }
    if (document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Segue com fallback
  }
}

function loadCanvasImage(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!String(url).startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const done = (result) => resolve(result);
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // Ignora erro de decode se onload já concluiu
      }
      done(img);
    };
    img.onerror = () => done(null);
    img.src = url;
  });
}

function drawCoverImageRounded(ctx, img, x, y, w, h, radius, posHint = 'center') {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const isPortrait = ih > iw;
  const { fx, fy } = resolveFocusPoint(posHint, isPortrait);
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * fx));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * fy));

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(229, 180, 116, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

async function downloadStoryCardPng(stats, triggerBtn = null) {
  if (isExportingPng) return;
  isExportingPng = true;
  const originalText = triggerBtn ? triggerBtn.textContent : '';
  if (triggerBtn) {
    triggerBtn.disabled = true;
    triggerBtn.textContent = 'A preparar cartão…';
  }

  try {
    const [, loadedPhotos] = await Promise.all([
      ensureCanvasFontsLoaded(),
      Promise.all(
        (stats.highlightPhotos || []).slice(0, 4).map(async (p) => ({
          meta: p,
          img: await loadCanvasImage(p.url)
        }))
      )
    ]);

    const validPhotos = loadedPhotos.filter((entry) => entry.img);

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
    const glow = ctx.createRadialGradient(W / 2, H * 0.38, 40, W / 2, H * 0.38, 760);
    glow.addColorStop(0, 'rgba(229, 180, 116, 0.2)');
    glow.addColorStop(0.55, 'rgba(24, 34, 58, 0.25)');
    glow.addColorStop(1, 'rgba(7, 9, 14, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Estrelas determinísticas
    for (let i = 0; i < 95; i += 1) {
      const sx = ((i * 197 + 83) % (W - 140)) + 70;
      const sy = ((i * 313 + 127) % (H - 160)) + 80;
      const sr = (i % 3) * 0.85 + 1.05;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = i % 5 === 0 ? 'rgba(229, 180, 116, 0.68)' : 'rgba(245, 242, 235, 0.4)';
      ctx.fill();
    }

    // Moldura editorial dupla
    ctx.strokeStyle = 'rgba(229, 180, 116, 0.38)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = 'rgba(245, 242, 235, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(66.5, 66.5, W - 133, H - 133);

    // Cabeçalho
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E5B474';
    ctx.font = '500 25px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(stats.badge, W / 2, 134);

    ctx.fillStyle = '#F5F2EB';
    ctx.font = '600 92px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(stats.title, W / 2, 224);

    ctx.fillStyle = '#A4ADBF';
    ctx.font = '400 27px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Desde ${stats.formattedStart}`, W / 2, 274);

    let afterPhotosY = 330;

    // Mosaico das fotografias reais dos momentos (1, 2, 3 ou 4 fotos)
    if (validPhotos.length > 0) {
      const areaX = 104;
      const areaY = 322;
      const areaW = W - 208; // 872
      const areaH = 840;
      const gap = 20;

      if (validPhotos.length === 1) {
        drawCoverImageRounded(
          ctx,
          validPhotos[0].img,
          areaX + 96,
          areaY,
          areaW - 192,
          areaH,
          26,
          validPhotos[0].meta.position
        );
      } else if (validPhotos.length === 2) {
        const tileW = (areaW - gap) / 2;
        validPhotos.forEach((p, idx) => {
          drawCoverImageRounded(
            ctx,
            p.img,
            areaX + idx * (tileW + gap),
            areaY + 40,
            tileW,
            areaH - 80,
            24,
            p.meta.position
          );
        });
      } else if (validPhotos.length === 3) {
        const leftW = Math.round(areaW * 0.53);
        const rightW = areaW - leftW - gap;
        const halfH = (areaH - gap) / 2;
        drawCoverImageRounded(ctx, validPhotos[0].img, areaX, areaY, leftW, areaH, 24, validPhotos[0].meta.position);
        drawCoverImageRounded(ctx, validPhotos[1].img, areaX + leftW + gap, areaY, rightW, halfH, 24, validPhotos[1].meta.position);
        drawCoverImageRounded(ctx, validPhotos[2].img, areaX + leftW + gap, areaY + halfH + gap, rightW, halfH, 24, validPhotos[2].meta.position);
      } else {
        const tileW = (areaW - gap) / 2;
        const tileH = (areaH - gap) / 2;
        validPhotos.slice(0, 4).forEach((p, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          drawCoverImageRounded(
            ctx,
            p.img,
            areaX + col * (tileW + gap),
            areaY + row * (tileH + gap),
            tileW,
            tileH,
            22,
            p.meta.position
          );
        });
      }
      afterPhotosY = areaY + areaH + 44; // 1206
    } else {
      afterPhotosY = 460;
    }

    // Faixa única de 4 métricas (sem caixas repetidas empilhadas)
    const statsBoxX = 104;
    const statsBoxW = W - 208;
    const statsBoxH = 160;
    ctx.fillStyle = 'rgba(16, 20, 31, 0.9)';
    ctx.strokeStyle = 'rgba(229, 180, 116, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(statsBoxX, afterPhotosY, statsBoxW, statsBoxH, 24);
    ctx.fill();
    ctx.stroke();

    const metrics = [
      { val: stats.totalDays.toLocaleString('pt-PT'), label: 'dias juntos' },
      { val: String(stats.livedChapters.length), label: 'momentos' },
      { val: String(stats.places.length), label: 'lugares' },
      { val: String(stats.doneDreams.length), label: 'sonhos' }
    ];

    const colW = statsBoxW / metrics.length;
    metrics.forEach((m, idx) => {
      const cx = statsBoxX + colW * idx + colW / 2;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(245, 242, 235, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(statsBoxX + colW * idx, afterPhotosY + 32);
        ctx.lineTo(statsBoxX + colW * idx, afterPhotosY + statsBoxH - 32);
        ctx.stroke();
      }
      ctx.fillStyle = '#E5B474';
      ctx.font = '600 46px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(m.val, cx, afterPhotosY + 78);

      ctx.fillStyle = '#F5F2EB';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(m.label, cx, afterPhotosY + 118);
    });

    // Lugares visitados
    let cursorY = afterPhotosY + statsBoxH + 54;
    if (stats.places.length > 0) {
      const placeNames = stats.places.map((p) => p.name).join(', ');
      ctx.fillStyle = '#A4ADBF';
      ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
      const placeLines = wrapCanvasText(ctx, placeNames, W - 220).slice(0, 2);
      placeLines.forEach((line, i) => {
        ctx.fillText(line, W / 2, cursorY + i * 34);
      });
      cursorY += placeLines.length * 34 + 38;
    }

    // Desejo para o futuro
    if (stats.nextWish) {
      ctx.fillStyle = '#E5B474';
      ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Para os próximos capítulos', W / 2, cursorY);

      ctx.fillStyle = '#F5F2EB';
      ctx.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
      const wishLines = wrapCanvasText(ctx, `“${stats.nextWish}”`, W - 220).slice(0, 3);
      wishLines.forEach((line, i) => {
        ctx.fillText(line, W / 2, cursorY + 54 + i * 48);
      });
    }

    // Assinatura final
    ctx.fillStyle = '#A4ADBF';
    ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Feito pelo João para a Amanda', W / 2, H - 96);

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
    if (triggerBtn && triggerBtn.isConnected) {
      triggerBtn.disabled = false;
      triggerBtn.textContent = originalText || 'Guardar cartão na galeria';
    }
  }
}

export function initWrapped() {
  const openBtn = document.getElementById('wrapped-open-btn');
  const openLabelEl = document.getElementById('wrapped-open-label');
  const modal = document.getElementById('wrapped-modal');
  const barsEl = document.getElementById('wrapped-bars');
  const stepCountEl = document.getElementById('wrapped-step-count');
  const stageEl = document.getElementById('wrapped-slide-stage');
  const prevBtn = document.getElementById('wrapped-prev');
  const nextBtn = document.getElementById('wrapped-next');
  const pauseBtn = document.getElementById('wrapped-pause');
  const closeBtn = document.getElementById('wrapped-close');

  if (!openBtn || !modal || !stageEl) return { refresh: () => {} };

  const pauseIcon = pauseBtn ? pauseBtn.querySelector('.wrapped-icon-pause') : null;
  const playIcon = pauseBtn ? pauseBtn.querySelector('.wrapped-icon-play') : null;

  let slides = [];
  let currentStats = null;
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
    const total = slides.length || 1;
    const autoRuns = !prefersReducedMotion() && slideIdx < total - 1;
    pauseBtn.hidden = !autoRuns;
    pauseBtn.setAttribute(
      'aria-label',
      isPaused ? 'Retomar avanço automático' : 'Pausar avanço automático'
    );
    if (pauseIcon) pauseIcon.hidden = isPaused;
    if (playIcon) playIcon.hidden = !isPaused;
  }

  function buildBars(total) {
    barsEl.style.setProperty('--wrapped-count', String(Math.max(1, total)));
    barsEl.innerHTML = Array.from({ length: total }, (_, i) => `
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
    const stats = currentStats || getStatsSnapshot();
    const slide = slides[slideIdx] || { type: 'summary' };
    const total = slides.length || 1;

    if (stepCountEl) {
      stepCountEl.textContent = `${slideIdx + 1}/${total}`;
    }

    if (slide.type === 'cover') {
      const coverPhotosMarkup =
        stats.highlightPhotos.length > 0
          ? `
            <div class="wrapped-cover-strip" data-count="${stats.highlightPhotos.length}">
              ${stats.highlightPhotos
                .map(
                  (p) => `
                    <div class="wrapped-cover-thumb">
                      <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.chapterTitle || stats.title)}" style="object-position: ${escapeHtml(resolveCssObjectPosition(p.position))};" decoding="async" />
                    </div>
                  `
                )
                .join('')}
            </div>
          `
          : '';

      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">${escapeHtml(stats.badge)}</span>
          ${coverPhotosMarkup}
          <h3 class="wrapped-heading">${stats.totalDays.toLocaleString('pt-PT')} dias de nós</h3>
          <p class="wrapped-lead">Desde ${escapeHtml(stats.formattedStart)}, foram <strong>${stats.totalHours.toLocaleString('pt-PT')} horas</strong> juntos e cerca de <strong>${escapeHtml(stats.heartbeatsM)} milhões</strong> de batimentos.</p>
          <div class="wrapped-mini-stats is-four">
            <div><strong>${stats.livedChapters.length}</strong><span>momentos</span></div>
            <div><strong>${stats.allPhotos.length}</strong><span>fotos</span></div>
            <div><strong>${stats.places.length}</strong><span>lugares</span></div>
            <div><strong>${stats.doneDreams.length}</strong><span>sonhos</span></div>
          </div>
        </div>
      `;
    } else if (slide.type === 'moment') {
      const ch = slide.chapter;
      const photoCount = (ch.resolvedPhotos || []).length;
      const photoLabel =
        photoCount > 1 ? `<span class="wrapped-moment-count">${photoCount} fotos</span>` : '';

      stageEl.innerHTML = `
        <div class="wrapped-slide is-moment-slide">
          <div class="wrapped-moment-top">
            <span class="wrapped-kicker">Momento ${slide.momentIndex} de ${slide.momentTotal}</span>
            ${ch.date ? `<span class="wrapped-moment-date">${escapeHtml(ch.date)}</span>` : ''}
            ${photoLabel}
          </div>
          ${renderMomentMedia(ch)}
          <div class="wrapped-moment-copy">
            ${ch.location ? `<p class="wrapped-moment-loc">${escapeHtml(ch.location)}</p>` : ''}
            <h3 class="wrapped-moment-title">${escapeHtml(ch.title)}</h3>
            ${ch.excerpt ? `<p class="wrapped-moment-excerpt">${escapeHtml(ch.excerpt)}</p>` : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'map') {
      const placesMarkup = stats.places
        .slice(0, 6)
        .map(
          (p) => `
            <li class="wrapped-place-row">
              <span class="wrapped-place-dot" aria-hidden="true"></span>
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                ${p.date ? `<span>${escapeHtml(p.date)}</span>` : ''}
              </div>
            </li>
          `
        )
        .join('');

      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">O Nosso Mapa</span>
          <h3 class="wrapped-moment-title">${stats.places.length} ${stats.places.length === 1 ? 'lugar onde fomos felizes' : 'lugares onde fomos felizes'}</h3>
          <div class="wrapped-map-showcase">
            <div class="wrapped-minimap-wrap">
              ${renderMiniMapSvg(stats.places)}
            </div>
            <ul class="wrapped-places-list" role="list">${placesMarkup}</ul>
          </div>
          ${stats.highlightBody ? `<p class="wrapped-moment-excerpt">${escapeHtml(stats.highlightBody)}</p>` : ''}
        </div>
      `;
    } else if (slide.type === 'dreams') {
      const checkIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
      const doneMarkup = stats.doneDreams
        .slice(0, 4)
        .map(
          (d) => `
            <li class="wrapped-dream-item">
              <span class="wrapped-dream-check" aria-hidden="true">${checkIcon}</span>
              <span>${escapeHtml(d.title)}</span>
            </li>
          `
        )
        .join('');

      const reasonIdx = stats.totalDays % Math.max(1, stats.reasons.length);
      const featuredReason = stats.reasons[reasonIdx] || stats.reasons[0] || '';

      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <span class="wrapped-kicker">Sonhos &amp; Cumplicidade</span>
          <h3 class="wrapped-moment-title">${stats.doneDreams.length} ${stats.doneDreams.length === 1 ? 'sonho já cumprido' : 'sonhos já cumpridos lado a lado'}</h3>
          ${doneMarkup ? `<ul class="wrapped-dreams-list" role="list">${doneMarkup}</ul>` : ''}
          ${stats.pendingDreams.length > 0 ? `<p class="wrapped-pending-note">E mais <strong>${stats.pendingDreams.length} sonhos prometidos</strong> que ainda vamos viver juntos.</p>` : ''}
          ${
            featuredReason
              ? `<div class="wrapped-reason-highlight">
                   <span class="wrapped-reason-label">Uma das ${stats.reasons.length} estrelas que acendi por ti</span>
                   <blockquote class="wrapped-quote-compact">“${escapeHtml(featuredReason)}”</blockquote>
                 </div>`
              : ''
          }
        </div>
      `;
    } else {
      const summaryThumbs =
        stats.highlightPhotos.length > 0
          ? `
            <div class="wrapped-summary-collage" data-count="${stats.highlightPhotos.length}">
              ${stats.highlightPhotos
                .map(
                  (p) => `
                    <div class="wrapped-summary-thumb">
                      <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.chapterTitle || stats.title)}" style="object-position: ${escapeHtml(resolveCssObjectPosition(p.position))};" decoding="async" />
                    </div>
                  `
                )
                .join('')}
            </div>
          `
          : '';

      stageEl.innerHTML = `
        <div class="wrapped-slide">
          <div class="wrapped-summary-card">
            ${summaryThumbs}
            <div class="wrapped-summary-head">
              <span class="wrapped-kicker">${escapeHtml(stats.title)}</span>
              <span class="wrapped-summary-since">Desde ${escapeHtml(stats.formattedStart)}</span>
            </div>
            <div class="wrapped-mini-stats is-four">
              <div><strong>${stats.totalDays}</strong><span>dias</span></div>
              <div><strong>${stats.livedChapters.length}</strong><span>momentos</span></div>
              <div><strong>${stats.places.length}</strong><span>lugares</span></div>
              <div><strong>${stats.doneDreams.length}</strong><span>sonhos</span></div>
            </div>
            ${stats.nextWish ? `<p class="wrapped-wish">“${escapeHtml(stats.nextWish)}”</p>` : ''}
          </div>
          <button class="btn-primary wrapped-save-btn" id="wrapped-download-btn" type="button">Guardar cartão na galeria</button>
        </div>
      `;

      const dlBtn = stageEl.querySelector('#wrapped-download-btn');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          downloadStoryCardPng(stats, dlBtn);
        });
      }
    }

    if (prevBtn) prevBtn.disabled = slideIdx === 0;
    if (nextBtn) {
      const isLast = slideIdx === total - 1;
      nextBtn.textContent = isLast ? 'Concluir' : 'Seguinte';
      nextBtn.classList.toggle('btn-primary', !isLast);
      nextBtn.classList.toggle('btn-ghost', isLast);
    }
    syncPauseBtnUI();
  }

  function stepTimer(now) {
    rafId = 0;
    if (!isOpen || isPaused) return;
    const total = slides.length || 1;
    if (prefersReducedMotion() || slideIdx === total - 1) {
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
    const total = slides.length || 1;
    if (!isOpen || prefersReducedMotion() || slideIdx === total - 1) return;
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
    const total = slides.length || 1;
    if (next >= total) {
      closeWrapped();
      return;
    }
    slideIdx = Math.max(0, next);
    stageEl.scrollTop = 0;
    renderSlide();
    slideStart = performance.now();
    updateBarsProgress(prefersReducedMotion() || slideIdx === total - 1 ? 1 : 0);
    if (!isPaused) {
      rafId = requestAnimationFrame(stepTimer);
    }
  }

  function openWrapped() {
    currentStats = getStatsSnapshot();
    slides = buildWrappedSlides(currentStats);
    isOpen = true;
    isPaused = false;
    buildBars(slides.length);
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

  // Gesto de swipe horizontal natural em telemóveis
  let swipeStartX = null;
  let swipeStartY = null;

  stageEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    swipeStartX = e.clientX;
    swipeStartY = e.clientY;
  });

  stageEl.addEventListener('pointerup', (e) => {
    if (swipeStartX === null || swipeStartY === null) return;
    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    swipeStartX = null;
    swipeStartY = null;

    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) {
        goToSlide(slideIdx + 1);
      } else if (slideIdx > 0) {
        goToSlide(slideIdx - 1);
      }
    }
  });

  stageEl.addEventListener('pointercancel', () => {
    swipeStartX = null;
    swipeStartY = null;
  });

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
