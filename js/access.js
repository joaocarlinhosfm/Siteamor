import { getData } from './store.js';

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
    titleEl.textContent = access.title || 'Acesso reservado';
    subtitleEl.textContent = access.subtitle || 'Introduz o código de 4 dígitos para entrar.';
  }

  function renderDots() {
    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < entered.length);
    });
  }

  function finishAccess(mode) {
    unlocked = true;
    gateEl.classList.add('is-hidden');
    window.setTimeout(() => {
      gateEl.hidden = true;
    }, 400);

    if (mode === 'edit') {
      if (typeof onEditAccess === 'function') onEditAccess();
    } else {
      if (typeof onNormalAccess === 'function') onNormalAccess();
    }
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
    }, 420);
  }

  function pushDigit(digit) {
    if (locked || unlocked || entered.length >= 4) return;
    errorEl.textContent = '';
    entered += digit;
    renderDots();

    if (entered.length === 4) {
      window.setTimeout(validateCode, 140);
    }
  }

  function backspace() {
    if (locked || unlocked || entered.length === 0) return;
    entered = entered.slice(0, -1);
    errorEl.textContent = '';
    renderDots();
  }

  function clear() {
    if (locked || unlocked) return;
    entered = '';
    errorEl.textContent = '';
    renderDots();
  }

  padEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.pin-key');
    if (!btn) return;
    if (btn.dataset.key !== undefined) {
      pushDigit(btn.dataset.key);
    } else if (btn.dataset.action === 'backspace') {
      backspace();
    } else if (btn.dataset.action === 'clear') {
      clear();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (unlocked || gateEl.hidden) return;
    if (/^[0-9]$/.test(e.key)) {
      pushDigit(e.key);
    } else if (e.key === 'Backspace') {
      backspace();
    } else if (e.key === 'Escape') {
      clear();
    }
  });

  renderMeta();
  renderDots();
}
