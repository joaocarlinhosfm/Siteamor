import { getData } from './store.js';
import { escapeHtml, getUrlParam, setUrlParam, chevronRightSvg, animateSwap } from './utils.js';

// Contorno minimalista fiel de Portugal Continental num plano viewBox="0 0 240 460"
export const PORTUGAL_OUTLINE_PATH =
  'M 67 48 L 98 28 L 107 37 L 124 48 L 138 45 L 164 44 L 186 44 L 194 52 L 198 64 L 209 76 ' +
  'L 197 93 L 184 108 L 178 116 L 178 148 L 174 176 L 172 206 L 152 236 L 163 278 L 164 320 ' +
  'L 147 372 L 145 415 L 116 430 L 95 424 L 75 423 L 58 431 L 63 396 L 65 372 L 62 355 ' +
  'L 66 326 L 51 314 L 58 302 L 42 297 L 31 290 L 36 272 L 36 245 L 50 224 L 68 182 ' +
  'L 75 142 L 77 104 L 74 86 L 71 74 L 67 62 Z';

export const PORTUGAL_PRESETS = [
  { label: 'Guimarães / Penha', x: 98, y: 82 },
  { label: 'Braga', x: 90, y: 73 },
  { label: 'Vila Verde, Braga', x: 89, y: 65 },
  { label: 'Gerês / Minho', x: 108, y: 56 },
  { label: 'Viana do Castelo', x: 67, y: 62 },
  { label: 'Vidago / Chaves', x: 136, y: 66 },
  { label: 'Porto', x: 78, y: 104 },
  { label: 'Arouca / Passadiços do Paiva', x: 103, y: 119 },
  { label: 'Douro / Peso da Régua', x: 126, y: 98 },
  { label: 'Bragança', x: 180, y: 53 },
  { label: 'Aveiro', x: 77, y: 144 },
  { label: 'Coimbra', x: 90, y: 179 },
  { label: 'Serra da Estrela', x: 134, y: 170 },
  { label: 'Nazaré / Oeste', x: 50, y: 224 },
  { label: 'Sintra / Cabo da Roca', x: 35, y: 290 },
  { label: 'Lisboa', x: 50, y: 295 },
  { label: 'Arrábida / Setúbal', x: 62, y: 311 },
  { label: 'Évora / Alentejo', x: 118, y: 307 },
  { label: 'Costa Vicentina / Milfontes', x: 65, y: 372 },
  { label: 'Lagos / Sagres', x: 72, y: 424 },
  { label: 'Faro / Tavira', x: 118, y: 428 }
];

const VIEWBOX_W = 240;
const VIEWBOX_H = 460;
const MIN_PIN_SEPARATION = 17;

export function renderPortugalBaseMarkup() {
  return `
    <defs>
      <radialGradient id="ptNightGlow" cx="48%" cy="34%" r="65%">
        <stop offset="0%" stop-color="rgba(229, 180, 116, 0.12)"/>
        <stop offset="100%" stop-color="rgba(20, 28, 46, 0)"/>
      </radialGradient>
    </defs>
    <circle cx="116" cy="180" r="150" fill="url(#ptNightGlow)" />
    <path class="pt-map-land" d="${PORTUGAL_OUTLINE_PATH}" />
  `;
}

/**
 * Garante separação ótica mínima entre pinos muito próximos (ex.: Minho)
 * preservando a coordenada geográfica real para a rota.
 */
function resolveDisplayPinCoords(places) {
  const nodes = places.map((p, idx) => {
    const rawX = Number(p.x) || 100;
    const rawY = Number(p.y) || 100;
    return {
      place: p,
      idx,
      rawX,
      rawY,
      dx: rawX,
      dy: rawY
    };
  });

  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        let vx = b.dx - a.dx;
        let vy = b.dy - a.dy;
        let dist = Math.hypot(vx, vy);
        if (dist < MIN_PIN_SEPARATION) {
          if (dist < 0.01) {
            vx = 1;
            vy = 0;
            dist = 1;
          }
          const push = (MIN_PIN_SEPARATION - dist) * 0.5;
          const ux = vx / dist;
          const uy = vy / dist;
          a.dx = Math.max(24, Math.min(VIEWBOX_W - 20, a.dx - ux * push));
          a.dy = Math.max(24, Math.min(VIEWBOX_H - 20, a.dy - uy * push));
          b.dx = Math.max(24, Math.min(VIEWBOX_W - 20, b.dx + ux * push));
          b.dy = Math.max(24, Math.min(VIEWBOX_H - 20, b.dy + uy * push));
        }
      }
    }
  }

  return nodes;
}

export function initPlaces({ onOpenChapter }) {
  const svg = document.getElementById('places-map-svg');
  const pillsEl = document.getElementById('places-pills');
  const metaEl = document.getElementById('place-card-meta');
  const titleEl = document.getElementById('place-card-title');
  const noteEl = document.getElementById('place-card-note');
  const actionWrap = document.getElementById('place-card-actions');
  const cardEl = document.getElementById('place-detail-card');

  if (!svg) return { refresh: () => {}, setEditHandler: () => {} };

  let activeId = getUrlParam('lugar');
  let editHandler = null;
  let displayNodes = [];

  function getActivePlace(places) {
    if (!places.length) return null;
    const found = places.find((p) => p.id === activeId);
    if (found) return found;
    activeId = places[0].id;
    return places[0];
  }

  function render() {
    const { places = [], chapters = [] } = getData();
    const current = getActivePlace(places);

    displayNodes = resolveDisplayPinCoords(places);

    const routePoints = displayNodes.map((n) => `${n.rawX},${n.rawY}`).join(' ');
    const routeLine =
      places.length > 1
        ? `<polyline class="pt-map-route" points="${routePoints}" />`
        : '';

    const leadersMarkup = displayNodes
      .filter((n) => Math.hypot(n.dx - n.rawX, n.dy - n.rawY) > 1.8)
      .map(
        (n) =>
          `<line class="pt-pin-leader" x1="${n.rawX.toFixed(1)}" y1="${n.rawY.toFixed(1)}" x2="${n.dx.toFixed(1)}" y2="${n.dy.toFixed(1)}" />`
      )
      .join('');

    // Desenha o pino ativo por último no SVG para o seu halo ficar sempre visível no topo,
    // mantendo cada pino acessível por teclado.
    const orderedForPaint = [...displayNodes].sort((a, b) => {
      const aActive = current && a.place.id === current.id ? 1 : 0;
      const bActive = current && b.place.id === current.id ? 1 : 0;
      return aActive - bActive;
    });

    const pinsMarkup = orderedForPaint
      .map((node) => {
        const { place, idx, dx, dy } = node;
        const isCurrent = current && place.id === current.id;
        return `
          <g class="map-pin ${isCurrent ? 'is-active' : ''}" data-place-id="${escapeHtml(place.id)}" role="button" tabindex="0" aria-label="${escapeHtml(place.name || `Lugar ${idx + 1}`)}" aria-pressed="${isCurrent}">
            <circle class="map-pin-hit" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="12" />
            <circle class="map-pin-halo" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="8" />
            <circle class="map-pin-core" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="3.8" />
          </g>
        `;
      })
      .join('');

    svg.innerHTML = renderPortugalBaseMarkup() + routeLine + leadersMarkup + pinsMarkup;

    pillsEl.innerHTML = places
      .map((place) => {
        const isCurrent = current && place.id === current.id;
        return `
          <button class="place-pill ${isCurrent ? 'is-active' : ''}" type="button" data-place-pill="${escapeHtml(place.id)}" aria-pressed="${isCurrent}">
            ${escapeHtml(place.name)}
          </button>
        `;
      })
      .join('');

    renderDetailCard(current, chapters);
  }

  function renderDetailCard(place, chapters) {
    if (!place) {
      metaEl.textContent = '';
      titleEl.textContent = 'Ainda sem lugares marcados';
      noteEl.textContent = '';
      actionWrap.replaceChildren();
      return;
    }

    metaEl.textContent = place.date || '';
    titleEl.textContent = place.name;
    noteEl.textContent = place.note || '';

    actionWrap.replaceChildren();

    if (typeof editHandler === 'function') {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-ghost place-chapter-btn';
      editBtn.textContent = 'Editar lugar';
      editBtn.addEventListener('click', () => editHandler(place.id));
      actionWrap.appendChild(editBtn);
      return;
    }

    if (place.chapterId) {
      const linkedChapter = chapters.find((c) => c.id === place.chapterId);
      if (linkedChapter && typeof onOpenChapter === 'function') {
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn-ghost place-chapter-btn';
        openBtn.innerHTML = `<span>Ver capítulo: ${escapeHtml(linkedChapter.title)}</span>${chevronRightSvg()}`;
        openBtn.addEventListener('click', () => onOpenChapter(linkedChapter.id, openBtn));
        actionWrap.appendChild(openBtn);
      }
    }
  }

  function selectPlace(id, animate = true) {
    if (!id || id === activeId) return;
    activeId = id;
    const firstId = (getData().places || [])[0]?.id || '';
    setUrlParam('lugar', id, firstId);
    if (animate && cardEl) {
      animateSwap(cardEl, render, { duration: 220, offsetY: 5 });
    } else {
      render();
    }
  }

  // Resolução Voronoi por distância mínima em coordenadas SVG: elimina oclusão entre pinos vizinhos
  // garantindo raio efetivo >=44px em zonas abertas e fronteira exata entre pinos próximos do Minho.
  svg.addEventListener('click', (e) => {
    if (!displayNodes.length) return;

    // Cliques sintetizados por teclado (clientX === 0 && clientY === 0) usam o elemento focado
    if (e.detail === 0) {
      const focusedPin = e.target.closest('.map-pin');
      if (focusedPin) selectPlace(focusedPin.dataset.placeId, true);
      return;
    }

    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) * VIEWBOX_W) / rect.width;
    const svgY = ((e.clientY - rect.top) * VIEWBOX_H) / rect.height;

    let bestNode = null;
    let bestDist = Infinity;
    for (const node of displayNodes) {
      const d = Math.hypot(svgX - node.dx, svgY - node.dy);
      if (d < bestDist) {
        bestDist = d;
        bestNode = node;
      }
    }

    // Raio máximo de captura generoso (~28 unidades SVG ~= 52px de diâmetro)
    if (bestNode && bestDist <= 28) {
      selectPlace(bestNode.place.id, true);
    }
  });

  svg.addEventListener('keydown', (e) => {
    const pin = e.target.closest('.map-pin');
    if (!pin) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      selectPlace(pin.dataset.placeId, true);
    } else if (e.key === ' ') {
      e.preventDefault();
    }
  });

  svg.addEventListener('keyup', (e) => {
    if (e.key !== ' ') return;
    const pin = e.target.closest('.map-pin');
    if (!pin) return;
    selectPlace(pin.dataset.placeId, true);
  });

  pillsEl.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-place-pill]');
    if (!pill) return;
    selectPlace(pill.dataset.placePill, true);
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
