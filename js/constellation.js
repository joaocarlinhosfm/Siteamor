import { getData } from './store.js';

const STORAGE_KEY = 'joao_amanda_lit_stars_v1';

const STAR_COORDS = [
  { x: 46, y: 74 },
  { x: 94, y: 46 },
  { x: 148, y: 84 },
  { x: 204, y: 44 },
  { x: 266, y: 66 },
  { x: 314, y: 112 },
  { x: 274, y: 168 },
  { x: 214, y: 144 },
  { x: 162, y: 196 },
  { x: 102, y: 158 },
  { x: 58, y: 212 },
  { x: 244, y: 232 }
];

const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
  [5, 6], [6, 7], [7, 2], [7, 8], [8, 9],
  [9, 0], [9, 10], [8, 11], [11, 6]
];

export function initConstellation() {
  const svg = document.getElementById('constellation-svg');
  const progressEl = document.getElementById('reason-progress');
  const reasonEl = document.getElementById('reason-text');
  const secretBox = document.getElementById('secret-unlocked');
  const secretTitle = document.getElementById('secret-title');
  const secretBody = document.getElementById('secret-body');

  let litSet = new Set();
  let lastActive = null;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) litSet = new Set(saved);
  } catch {
    litSet = new Set();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(litSet)));
    } catch {
      // Ignora erro caso armazenamento esteja restrito
    }
  }

  function updateUI(activeIndex = lastActive) {
    const data = getData();
    const reasons = data.reasons || [];
    const total = Math.min(reasons.length, STAR_COORDS.length);
    const validLit = Array.from(litSet).filter((i) => i < total);

    progressEl.textContent = `${validLit.length} de ${total} estrelas acesas`;

    if (activeIndex !== null && activeIndex < total) {
      reasonEl.textContent = reasons[activeIndex];
    } else if (validLit.length === 0) {
      reasonEl.textContent = 'Escolhe uma estrela acima para ler a primeira razão.';
    } else {
      const last = validLit[validLit.length - 1];
      reasonEl.textContent = reasons[last];
    }

    if (total > 0 && validLit.length >= total) {
      secretTitle.textContent = data.constellationSecret.title;
      secretBody.textContent = data.constellationSecret.body;
      secretBox.hidden = false;
    } else {
      secretBox.hidden = true;
    }
  }

  function renderSVG() {
    const reasons = getData().reasons || [];
    const total = Math.min(reasons.length, STAR_COORDS.length);

    const linesMarkup = CONNECTIONS.filter(([a, b]) => a < total && b < total)
      .map(([a, b]) => {
        const isLit = litSet.has(a) && litSet.has(b);
        return `<line class="star-line ${isLit ? 'is-lit' : ''}" x1="${STAR_COORDS[a].x}" y1="${STAR_COORDS[a].y}" x2="${STAR_COORDS[b].x}" y2="${STAR_COORDS[b].y}" />`;
      })
      .join('');

    const starsMarkup = STAR_COORDS.slice(0, total)
      .map((pt, idx) => {
        const isLit = litSet.has(idx);
        return `
          <g class="star-node ${isLit ? 'is-lit' : ''}" data-star-index="${idx}" role="button" tabindex="0" aria-label="Estrela ${idx + 1}">
            <circle class="star-hit" cx="${pt.x}" cy="${pt.y}" r="22" />
            <circle class="star-halo" cx="${pt.x}" cy="${pt.y}" r="${isLit ? 12 : 6}" />
            <circle class="star-core" cx="${pt.x}" cy="${pt.y}" r="${isLit ? 4.4 : 3.2}" />
          </g>
        `;
      })
      .join('');

    svg.innerHTML = linesMarkup + starsMarkup;
  }

  function activateStar(index) {
    lastActive = index;
    litSet.add(index);
    saveState();
    renderSVG();
    updateUI(index);
  }

  svg.addEventListener('click', (e) => {
    const node = e.target.closest('.star-node');
    if (!node) return;
    activateStar(Number(node.dataset.starIndex));
  });

  svg.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const node = e.target.closest('.star-node');
    if (!node) return;
    e.preventDefault();
    activateStar(Number(node.dataset.starIndex));
  });

  function refresh() {
    renderSVG();
    updateUI();
  }

  refresh();
  return { refresh };
}
