import { getData } from './store.js';
import { animateSwap, prefersReducedMotion } from './utils.js';

const LEGACY_STORAGE_KEY = 'joao_amanda_lit_stars_v1';

// 12 estrelas distribuídas simetricamente ao longo de um coração (viewBox="0 0 360 260")
const STAR_COORDS = [
  { x: 180, y: 82 },  // 0 — topo central (vale do coração)
  { x: 215, y: 44 },  // 1 — lobo direito (alto)
  { x: 268, y: 50 },  // 2 — lobo direito (curva exterior)
  { x: 290, y: 98 },  // 3 — lado direito (largo)
  { x: 258, y: 143 }, // 4 — lado direito (descida)
  { x: 215, y: 176 }, // 5 — lado direito (base)
  { x: 180, y: 218 }, // 6 — ponta inferior do coração
  { x: 145, y: 176 }, // 7 — lado esquerdo (base)
  { x: 102, y: 143 }, // 8 — lado esquerdo (descida)
  { x: 70, y: 98 },   // 9 — lado esquerdo (largo)
  { x: 92, y: 50 },   // 10 — lobo esquerdo (curva exterior)
  { x: 145, y: 44 }   // 11 — lobo esquerdo (alto)
];

const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6],
  [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0]
];

export function initConstellation() {
  const svg = document.getElementById('constellation-svg');
  const progressEl = document.getElementById('reason-progress');
  const resetBtn = document.getElementById('constellation-reset');
  const reasonEl = document.getElementById('reason-text');
  const secretBox = document.getElementById('secret-unlocked');
  const secretTitle = document.getElementById('secret-title');
  const secretBody = document.getElementById('secret-body');

  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignora erro caso armazenamento esteja restrito
  }

  let litSet = new Set();
  let lastActive = null;
  let builtCount = -1;

  function setReasonText(nextText, animate = false) {
    if (!animate || reasonEl.textContent === nextText) {
      reasonEl.textContent = nextText;
      return;
    }
    animateSwap(
      reasonEl,
      () => {
        reasonEl.textContent = nextText;
      },
      { duration: 220, offsetY: 4 }
    );
  }

  function buildSVG(total) {
    const linesMarkup = CONNECTIONS.filter(([a, b]) => a < total && b < total)
      .map(([a, b]) => {
        const coords = `x1="${STAR_COORDS[a].x}" y1="${STAR_COORDS[a].y}" x2="${STAR_COORDS[b].x}" y2="${STAR_COORDS[b].y}"`;
        return `
          <line class="star-line-base" ${coords} />
          <line class="star-line-lit" data-a="${a}" data-b="${b}" pathLength="100" ${coords} />
        `;
      })
      .join('');

    const starsMarkup = STAR_COORDS.slice(0, total)
      .map((pt, idx) => {
        const delay = ((idx % 5) * 0.45).toFixed(2);
        return `
          <g class="star-node" data-star-index="${idx}" style="--twinkle-delay: ${delay}s;" role="button" tabindex="0" aria-label="Estrela ${idx + 1}" aria-pressed="false">
            <circle class="star-hit" cx="${pt.x}" cy="${pt.y}" r="22" />
            <circle class="star-ripple" cx="${pt.x}" cy="${pt.y}" r="9" />
            <circle class="star-halo" cx="${pt.x}" cy="${pt.y}" r="12" />
            <circle class="star-core" cx="${pt.x}" cy="${pt.y}" r="3.4" />
          </g>
        `;
      })
      .join('');

    svg.innerHTML = linesMarkup + starsMarkup;
    builtCount = total;
  }

  function syncSVGClasses(rippledIndex = null) {
    const reasons = getData().reasons || [];
    const total = Math.min(reasons.length, STAR_COORDS.length);

    if (builtCount !== total) {
      buildSVG(total);
    }

    svg.querySelectorAll('.star-line-lit').forEach((line) => {
      const a = Number(line.dataset.a);
      const b = Number(line.dataset.b);
      line.classList.toggle('is-lit', litSet.has(a) && litSet.has(b));
    });

    svg.querySelectorAll('.star-node').forEach((node) => {
      const idx = Number(node.dataset.starIndex);
      const isLit = litSet.has(idx);
      const isCurrent = idx === lastActive;
      node.classList.toggle('is-lit', isLit);
      node.classList.toggle('is-current', isCurrent);
      node.setAttribute('aria-pressed', String(isLit));

      if (idx === rippledIndex && !prefersReducedMotion()) {
        node.classList.remove('is-rippling');
        void node.getBoundingClientRect();
        node.classList.add('is-rippling');
      }
    });
  }

  function updateUI(activeIndex = lastActive, animateReason = false) {
    const data = getData();
    const reasons = data.reasons || [];
    const total = Math.min(reasons.length, STAR_COORDS.length);
    const validLit = Array.from(litSet).filter((i) => i < total);

    progressEl.textContent = `${validLit.length} de ${total} estrelas acesas`;
    if (resetBtn) {
      resetBtn.hidden = validLit.length === 0;
    }

    let nextReason = 'Toca numa estrela para revelar uma razão.';
    if (activeIndex !== null && activeIndex < total) {
      nextReason = reasons[activeIndex];
    } else if (validLit.length > 0) {
      nextReason = reasons[validLit[validLit.length - 1]];
    }
    setReasonText(nextReason, animateReason);

    if (total > 0 && validLit.length >= total) {
      secretTitle.textContent = data.constellationSecret.title;
      secretBody.textContent = data.constellationSecret.body;
      secretBox.hidden = false;
    } else {
      secretBox.hidden = true;
    }
  }

  function activateStar(index) {
    lastActive = index;
    litSet.add(index);
    syncSVGClasses(index);
    updateUI(index, true);
  }

  function resetConstellation() {
    litSet.clear();
    lastActive = null;
    syncSVGClasses(null);
    updateUI(null, true);
  }

  svg.addEventListener('click', (e) => {
    const node = e.target.closest('.star-node');
    if (!node) return;
    activateStar(Number(node.dataset.starIndex));
  });

  svg.addEventListener('keydown', (e) => {
    const node = e.target.closest('.star-node');
    if (!node) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      activateStar(Number(node.dataset.starIndex));
    } else if (e.key === ' ') {
      e.preventDefault();
    }
  });

  svg.addEventListener('keyup', (e) => {
    if (e.key !== ' ') return;
    const node = e.target.closest('.star-node');
    if (!node) return;
    activateStar(Number(node.dataset.starIndex));
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', resetConstellation);
  }

  function refresh() {
    syncSVGClasses();
    updateUI(lastActive, false);
  }

  refresh();
  return { refresh, reset: resetConstellation };
}
