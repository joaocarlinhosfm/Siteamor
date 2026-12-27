import { getData } from './store.js';
import { escapeHtml } from './utils.js';

// Catálogo real (J2000) das estrelas principais e constelações visíveis em Portugal
const BRIGHT_STARS = [
  { id: 'polaris', name: 'Polaris', ra: 2.53, dec: 89.26, mag: 2.0 },
  { id: 'kochab', ra: 14.85, dec: 74.16, mag: 2.1 },
  { id: 'pherkad', ra: 15.35, dec: 71.83, mag: 3.0 },
  // Cassiopeia ("W")
  { id: 'caph', ra: 0.15, dec: 59.15, mag: 2.3 },
  { id: 'schedar', ra: 0.68, dec: 56.54, mag: 2.2 },
  { id: 'gammacas', name: 'Cassiopeia', ra: 0.95, dec: 60.72, mag: 2.1 },
  { id: 'ruchbah', ra: 1.43, dec: 60.24, mag: 2.7 },
  { id: 'segin', ra: 1.91, dec: 63.67, mag: 3.4 },
  // Triângulo de Verão/Outono (Vega, Deneb, Altair) + Cisne
  { id: 'vega', name: 'Vega', ra: 18.62, dec: 38.78, mag: 0.0 },
  { id: 'deneb', name: 'Deneb', ra: 20.69, dec: 45.28, mag: 1.25 },
  { id: 'altair', name: 'Altair', ra: 19.85, dec: 8.87, mag: 0.76 },
  { id: 'sadr', ra: 20.37, dec: 40.26, mag: 2.2 },
  { id: 'albireo', ra: 19.51, dec: 27.96, mag: 3.1 },
  { id: 'gienah', ra: 20.77, dec: 33.97, mag: 2.5 },
  { id: 'deltacyg', ra: 19.75, dec: 45.13, mag: 2.9 },
  // Pégaso & Andrómeda
  { id: 'markab', ra: 23.08, dec: 15.21, mag: 2.5 },
  { id: 'scheat', ra: 23.06, dec: 28.08, mag: 2.4 },
  { id: 'algenib', ra: 0.22, dec: 15.18, mag: 2.8 },
  { id: 'alpheratz', name: 'Andrómeda', ra: 0.14, dec: 29.09, mag: 2.1 },
  { id: 'mirach', ra: 1.16, dec: 35.62, mag: 2.1 },
  { id: 'almach', ra: 2.06, dec: 42.33, mag: 2.1 },
  // Perseu, Capella, Touro, Fomalhaut
  { id: 'mirfak', ra: 3.41, dec: 49.86, mag: 1.8 },
  { id: 'algol', ra: 3.14, dec: 40.96, mag: 2.1 },
  { id: 'capella', name: 'Capella', ra: 5.28, dec: 46.0, mag: 0.1 },
  { id: 'aldebaran', name: 'Aldebarã', ra: 4.6, dec: 16.51, mag: 0.85 },
  { id: 'pleiades', name: 'Plêiades', ra: 3.79, dec: 24.11, mag: 1.6 },
  { id: 'fomalhaut', name: 'Fomalhaut', ra: 22.96, dec: -29.62, mag: 1.16 }
];

const CONSTELLATION_EDGES = [
  ['caph', 'schedar'],
  ['schedar', 'gammacas'],
  ['gammacas', 'ruchbah'],
  ['ruchbah', 'segin'],
  ['deneb', 'sadr'],
  ['sadr', 'albireo'],
  ['deltacyg', 'sadr'],
  ['sadr', 'gienah'],
  ['vega', 'deneb'],
  ['deneb', 'altair'],
  ['altair', 'vega'],
  ['markab', 'scheat'],
  ['scheat', 'alpheratz'],
  ['alpheratz', 'algenib'],
  ['algenib', 'markab'],
  ['alpheratz', 'mirach'],
  ['mirach', 'almach'],
  ['almach', 'mirfak'],
  ['mirfak', 'algol']
];

// Estrelas de fundo determinísticas em coordenadas equatoriais reais para rodar com a hora sideral
const BACKGROUND_STARS = Array.from({ length: 78 }, (_, i) => {
  const seed1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  const seed2 = Math.sin(i * 78.233 + 1.717) * 29432.1357;
  const frac1 = seed1 - Math.floor(seed1);
  const frac2 = seed2 - Math.floor(seed2);
  return {
    ra: frac1 * 24,
    dec: -25 + frac2 * 112,
    r: 0.55 + ((i % 4) * 0.22),
    alpha: 0.22 + ((i % 5) * 0.1)
  };
});

const dateHeaderFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

function toJulianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

export function computeMoonPhase(date) {
  const jd = toJulianDate(date);
  const synodic = 29.530588853;
  const phase = (((jd - 2451550.26) / synodic) % 1 + 1) % 1;
  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100);

  let name = 'Lua Nova';
  if (phase >= 0.03 && phase < 0.22) name = 'Lua Crescente';
  else if (phase >= 0.22 && phase < 0.28) name = 'Quarto Crescente';
  else if (phase >= 0.28 && phase < 0.47) name = 'Gibosa Crescente';
  else if (phase >= 0.47 && phase < 0.53) name = 'Lua Cheia';
  else if (phase >= 0.53 && phase < 0.72) name = 'Gibosa Minguante';
  else if (phase >= 0.72 && phase < 0.78) name = 'Quarto Minguante';
  else if (phase >= 0.78 && phase < 0.97) name = 'Lua Minguante';

  return { phase, illumination, name };
}

export function renderMoonPhaseSvg(phase, r = 18) {
  const cx = 22;
  const cy = 22;
  const waxing = phase <= 0.5;
  const cosTerm = Math.cos(2 * Math.PI * phase);
  const rx = Math.max(0.4, Math.abs(cosTerm) * r).toFixed(2);

  // Arco externo (direita se crescente, esquerda se minguante) + terminador elíptico
  const outerSweep = waxing ? 1 : 0;
  let termSweep;
  if (waxing) {
    termSweep = phase < 0.25 ? 0 : 1;
  } else {
    termSweep = phase < 0.75 ? 0 : 1;
  }

  const litPath =
    phase > 0.485 && phase < 0.515
      ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#F5E7C6" />`
      : phase < 0.015 || phase > 0.985
        ? ''
        : `<path d="M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${termSweep} ${cx} ${cy - r} Z" fill="#F5E7C6" />`;

  return `
    <svg class="moon-svg" viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#141B2B" stroke="rgba(229, 180, 116, 0.38)" stroke-width="1.2" />
      ${litPath}
    </svg>
  `;
}

function projectStarToDome(raHours, decDeg, lstDeg, latDeg, cx, cy, radius) {
  const deg2rad = Math.PI / 180;
  const raRad = raHours * 15 * deg2rad;
  const decRad = decDeg * deg2rad;
  const latRad = latDeg * deg2rad;
  const haRad = lstDeg * deg2rad - raRad;

  const sinAlt =
    Math.sin(decRad) * Math.sin(latRad) +
    Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altDeg = altRad / deg2rad;

  if (altDeg <= 2) return null;

  const yAz = -Math.sin(haRad) * Math.cos(decRad);
  const xAz =
    Math.sin(decRad) * Math.cos(latRad) -
    Math.cos(decRad) * Math.sin(latRad) * Math.cos(haRad);
  const azRad = Math.atan2(yAz, xAz); // 0 = Norte, E = +90°

  // No mapa celeste visto de baixo (olhando para o céu): Norte em cima, Este à esquerda, Oeste à direita
  const r = radius * ((90 - altDeg) / 90);
  const px = cx - r * Math.sin(azRad);
  const py = cy - r * Math.cos(azRad);
  return { x: px, y: py, altDeg };
}

export function initNightSky() {
  const tabsEl = document.getElementById('nightsky-tabs');
  const svgEl = document.getElementById('nightsky-svg');
  const titleEl = document.getElementById('nightsky-title');
  const metaEl = document.getElementById('nightsky-meta');
  const moonGraphicEl = document.getElementById('nightsky-moon-graphic');
  const moonNameEl = document.getElementById('nightsky-moon-name');
  const moonIllumEl = document.getElementById('nightsky-moon-illum');
  const captionEl = document.getElementById('nightsky-caption');

  if (!svgEl) return { refresh: () => {} };

  let activeIdx = 0;
  try {
    const savedParam = Number(new URLSearchParams(window.location.search).get('noite'));
    if (Number.isInteger(savedParam) && savedParam >= 0) activeIdx = savedParam;
  } catch {
    activeIdx = 0;
  }

  function render() {
    const moments = getData().nightSky?.moments || [];
    if (!moments.length) return;
    if (activeIdx >= moments.length) activeIdx = 0;

    const current = moments[activeIdx];
    const date = new Date(current.isoDate || '2025-10-15T21:30:00');
    const validDate = Number.isNaN(date.getTime()) ? new Date('2025-10-15T21:30:00') : date;

    const lat = Number(current.lat) || 41.44;
    const lon = Number(current.lon) || -8.27;

    const jd = toJulianDate(validDate);
    const d = jd - 2451545.0;
    const gmst = (280.46061837 + 360.98564736629 * d) % 360;
    const lstDeg = ((gmst + lon) % 360 + 360) % 360;

    if (tabsEl) {
      tabsEl.classList.toggle('is-two', moments.length === 2);
      tabsEl.style.setProperty('--tab-index', String(activeIdx));
      const buttonsMarkup = moments
        .map((m, idx) => {
          const cleanLabel = String(m.label || `Noite ${idx + 1}`).split('·')[0].trim();
          return `
            <button class="segmented-btn ${idx === activeIdx ? 'is-active' : ''}" type="button" role="tab" aria-selected="${idx === activeIdx}" data-sky-idx="${idx}">
              ${escapeHtml(cleanLabel)}
            </button>
          `;
        })
        .join('');
      tabsEl.innerHTML = `<span class="segmented-indicator" aria-hidden="true"></span>${buttonsMarkup}`;
    }

    const cx = 160;
    const cy = 160;
    const R = 134;

    const projectedById = new Map();
    const brightNodes = [];
    const placedLabels = [];

    BRIGHT_STARS.forEach((star) => {
      const pt = projectStarToDome(star.ra, star.dec, lstDeg, lat, cx, cy, R);
      if (!pt) return;
      projectedById.set(star.id, pt);
      const r = Math.max(1.3, 3.1 - star.mag * 0.55).toFixed(2);
      const isMajor = star.mag <= 1.3;

      let showLabel = false;
      if (star.name && pt.altDeg >= 12) {
        const collides = placedLabels.some(
          (l) => Math.abs(l.x - pt.x) < 48 && Math.abs(l.y - pt.y) < 14
        );
        if (!collides) {
          showLabel = true;
          placedLabels.push({ x: pt.x, y: pt.y });
        }
      }

      brightNodes.push(`
        <g class="sky-star">
          ${isMajor ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${(Number(r) * 2.5).toFixed(1)}" fill="rgba(229, 180, 116, 0.16)" />` : ''}
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" fill="${isMajor ? '#E5B474' : '#F5F2EB'}" />
          ${
            showLabel
              ? `<text x="${(pt.x + 6).toFixed(1)}" y="${(pt.y + 3).toFixed(1)}" class="sky-star-label">${escapeHtml(star.name)}</text>`
              : ''
          }
        </g>
      `);
    });

    const bgMarkup = BACKGROUND_STARS.map((s) => {
      const pt = projectStarToDome(s.ra, s.dec, lstDeg, lat, cx, cy, R);
      if (!pt) return '';
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${s.r.toFixed(2)}" fill="rgba(245, 242, 235, ${s.alpha.toFixed(2)})" />`;
    }).join('');

    const edgesMarkup = CONSTELLATION_EDGES.map(([a, b]) => {
      const p1 = projectedById.get(a);
      const p2 = projectedById.get(b);
      if (!p1 || !p2) return '';
      return `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="rgba(229, 180, 116, 0.34)" stroke-width="0.95" />`;
    }).join('');

    svgEl.innerHTML = `
      <defs>
        <radialGradient id="skyDomeGrad" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#141E34" />
          <stop offset="72%" stop-color="#0B101D" />
          <stop offset="100%" stop-color="#07090E" />
        </radialGradient>
        <clipPath id="skyDomeClip">
          <circle cx="${cx}" cy="${cy}" r="${R}" />
        </clipPath>
      </defs>

      <circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="none" stroke="rgba(229, 180, 116, 0.16)" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#skyDomeGrad)" stroke="rgba(229, 180, 116, 0.42)" stroke-width="1.3" />
      <circle cx="${cx}" cy="${cy}" r="${Math.round(R * 0.66)}" fill="none" stroke="rgba(245, 242, 235, 0.06)" stroke-dasharray="2 4" />
      <circle cx="${cx}" cy="${cy}" r="${Math.round(R * 0.33)}" fill="none" stroke="rgba(245, 242, 235, 0.06)" stroke-dasharray="2 4" />

      <g clip-path="url(#skyDomeClip)">
        ${bgMarkup}
        ${edgesMarkup}
        ${brightNodes.join('')}
      </g>

      <text x="${cx}" y="${cy - R + 13}" text-anchor="middle" class="sky-cardinal">N</text>
      <text x="${cx}" y="${cy + R - 5}" text-anchor="middle" class="sky-cardinal">S</text>
      <text x="${cx - R + 9}" y="${cy + 4}" text-anchor="middle" class="sky-cardinal">E</text>
      <text x="${cx + R - 9}" y="${cy + 4}" text-anchor="middle" class="sky-cardinal">O</text>
    `;

    const moon = computeMoonPhase(validDate);
    if (titleEl) titleEl.textContent = current.title || 'O céu por cima de nós';
    if (metaEl) {
      const cleanLoc = String(current.locationLabel || 'Guimarães').split('·')[0].trim();
      metaEl.innerHTML = `<span>${escapeHtml(dateHeaderFormatter.format(validDate))}</span><span class="meta-secondary">${escapeHtml(cleanLoc)}</span>`;
    }
    if (moonGraphicEl) moonGraphicEl.innerHTML = renderMoonPhaseSvg(moon.phase);
    if (moonNameEl) moonNameEl.textContent = moon.name;
    if (moonIllumEl) moonIllumEl.textContent = `${moon.illumination}% iluminada`;
    if (captionEl) captionEl.textContent = current.caption || '';
  }

  if (tabsEl) {
    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sky-idx]');
      if (!btn) return;
      const next = Number(btn.dataset.skyIdx);
      if (next === activeIdx) return;
      activeIdx = next;
      try {
        const url = new URL(window.location.href);
        if (activeIdx === 0) url.searchParams.delete('noite');
        else url.searchParams.set('noite', String(activeIdx));
        window.history.replaceState(null, '', url.toString());
      } catch {
        // Ignora
      }
      render();
    });
  }

  render();
  return { refresh: render };
}
