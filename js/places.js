import { getData } from './store.js';
import { escapeHtml, getUrlParam, setUrlParam, chevronRightSvg } from './utils.js';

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

    const routePoints = places.map((p) => `${Number(p.x) || 100},${Number(p.y) || 100}`).join(' ');
    const routeLine =
      places.length > 1
        ? `<polyline class="pt-map-route" points="${routePoints}" />`
        : '';

    const pinsMarkup = places
      .map((place, idx) => {
        const x = Number(place.x) || 100;
        const y = Number(place.y) || 100;
        const isCurrent = current && place.id === current.id;
        return `
          <g class="map-pin ${isCurrent ? 'is-active' : ''}" data-place-id="${escapeHtml(place.id)}" role="button" tabindex="0" aria-label="${escapeHtml(place.name || `Lugar ${idx + 1}`)}" aria-pressed="${isCurrent}">
            <circle class="map-pin-hit" cx="${x}" cy="${y}" r="20" />
            <circle class="map-pin-halo" cx="${x}" cy="${y}" r="8" />
            <circle class="map-pin-core" cx="${x}" cy="${y}" r="3.8" />
          </g>
        `;
      })
      .join('');

    svg.innerHTML = renderPortugalBaseMarkup() + routeLine + pinsMarkup;

    pillsEl.innerHTML = places
      .map((place) => {
        const isCurrent = current && place.id === current.id;
        return `
          <button class="place-pill ${isCurrent ? 'is-active' : ''}" type="button" data-place-pill="${escapeHtml(place.id)}">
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
        openBtn.addEventListener('click', () => onOpenChapter(linkedChapter.id));
        actionWrap.appendChild(openBtn);
      }
    }
  }

  function selectPlace(id, animate = true) {
    if (!id) return;
    activeId = id;
    const firstId = (getData().places || [])[0]?.id || '';
    setUrlParam('lugar', id, firstId);
    render();
    if (animate && cardEl) {
      cardEl.classList.remove('is-switching');
      void cardEl.offsetWidth;
      cardEl.classList.add('is-switching');
    }
  }

  svg.addEventListener('click', (e) => {
    const pin = e.target.closest('.map-pin');
    if (!pin) return;
    selectPlace(pin.dataset.placeId, true);
  });

  svg.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const pin = e.target.closest('.map-pin');
    if (!pin) return;
    e.preventDefault();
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
