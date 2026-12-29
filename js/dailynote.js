import { getData } from './store.js';
import { animateSwap } from './utils.js';

export function initDailyNote() {
  const badgeEl = document.getElementById('daily-note-badge');
  const textEl = document.getElementById('daily-note-text');
  const cardEl = document.getElementById('daily-note-card');
  const nextBtn = document.getElementById('daily-note-next');

  if (!textEl || !cardEl) return { refresh: () => {} };

  let customOffset = 0;

  function getTodayBaseIndex(total) {
    const now = new Date();
    const utcDays = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return utcDays % total;
  }

  function applyContent() {
    const notes = (getData().dailyNotes || []).filter(Boolean);
    if (!notes.length) {
      textEl.textContent = 'Continuas a ser a minha pessoa favorita todos os dias.';
      return;
    }

    const baseIdx = getTodayBaseIndex(notes.length);
    const idx = (baseIdx + customOffset) % notes.length;

    if (badgeEl) {
      badgeEl.textContent =
        customOffset === 0
          ? 'Bilhete de hoje'
          : `Bilhete ${idx + 1} de ${notes.length}`;
    }

    textEl.textContent = `“${notes[idx]}”`;
  }

  function render(animate = false) {
    if (animate) {
      animateSwap(textEl, applyContent, { duration: 220, offsetY: 5 });
    } else {
      applyContent();
    }
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const notes = (getData().dailyNotes || []).filter(Boolean);
      if (notes.length <= 1) return;
      customOffset = (customOffset + 1) % notes.length;
      render(true);
    });
  }

  render(false);
  return {
    refresh: () => {
      customOffset = 0;
      render(false);
    }
  };
}
