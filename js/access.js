import { getData } from './store.js';
import { prefersReducedMotion, syncSurfaceInert } from './utils.js';

export function initAccessGate({ onNormalAccess, onEditAccess }) {
  const gateEl = document.getElementById('access-gate');
  const titleEl = document.getElementById('access-title');
  const subtitleEl = document.getElementById('access-subtitle');
  const dotsWrap = document.getElementById('pin-dots');
  const dots = Array.from(dotsWrap.querySelectorAll('.pin-dot'));
  const errorEl = document.getElementById('access-error');
  const padEl = document.getElementById('pin-pad');

  let entered = '';
  let locked = false;
  let unlocked = false;

  function renderMeta() {
    const { access } = getData();
    if (titleEl) titleEl.textContent = access.title || 'Acesso reservado';
    if (subtitleEl) subtitleEl.textContent = access.subtitle || '';
  }

  function renderDots() {
    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < entered.length);
    });
  }

  function triggerTapWave(btn) {
    if (!btn) return;
    btn.classList.remove('is-tapped');
    void btn.offsetWidth;
    btn.classList.add('is-tapped');
  }

  function finishAccess(mode) {
    unlocked = true;
    gateEl.classList.add('is-unlocked');

    const stepDelay = prefersReducedMotion() ? 40 : 320;
    const hideDelay = prefersReducedMotion() ? 40 : 320;

    window.setTimeout(() => {
      gateEl.classList.add('is-hidden');
      syncSurfaceInert();
      if (mode === 'edit') {
        if (typeof onEditAccess === 'function') onEditAccess();
      } else {
        if (typeof onNormalAccess === 'function') onNormalAccess();
      }
      window.setTimeout(() => {
        gateEl.hidden = true;
        syncSurfaceInert();
      }, hideDelay);
    }, stepDelay);
  }

  function validateCode() {
    const { access } = getData();
    const normalCode = String(access.normalCode || '3110').trim();
    const editCode = String(access.editCode || '9999').trim();

    if (entered === editCode) {
      finishAccess('edit');
      return;
    }

    if (entered === normalCode) {
      finishAccess('normal');
      return;
    }

    locked = true;
    errorEl.textContent = 'Código incorreto. Tenta novamente.';
    dotsWrap.classList.add('is-shaking');

    window.setTimeout(() => {
      dotsWrap.classList.remove('is-shaking');
      entered = '';
      renderDots();
      locked = false;
    }, prefersReducedMotion() ? 180 : 360);
  }

  function pushDigit(digit, btn = null) {
    if (locked || unlocked || entered.length >= 4) return;
    triggerTapWave(btn);
    errorEl.textContent = '';
    entered += digit;
    renderDots();

    if (entered.length === 4) {
      window.setTimeout(validateCode, prefersReducedMotion() ? 40 : 120);
    }
  }

  function backspace(btn = null) {
    if (locked || unlocked || entered.length === 0) return;
    triggerTapWave(btn);
    entered = entered.slice(0, -1);
    errorEl.textContent = '';
    renderDots();
  }

  function clear(btn = null) {
    if (locked || unlocked) return;
    triggerTapWave(btn);
    entered = '';
    errorEl.textContent = '';
    renderDots();
  }

  padEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.pin-key');
    if (!btn) return;
    if (btn.dataset.key !== undefined) {
      pushDigit(btn.dataset.key, btn);
    } else if (btn.dataset.action === 'backspace') {
      backspace(btn);
    } else if (btn.dataset.action === 'clear') {
      clear(btn);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (unlocked || gateEl.hidden) return;
    if (/^[0-9]$/.test(e.key)) {
      const btn = padEl.querySelector(`[data-key="${e.key}"]`);
      pushDigit(e.key, btn);
    } else if (e.key === 'Backspace') {
      backspace();
    } else if (e.key === 'Escape') {
      clear();
    }
  });

  renderMeta();
  renderDots();
  syncSurfaceInert();
}
