import { getData } from './store.js';

export function initGate({ onUnlock }) {
  const gateEl = document.getElementById('gate');
  const titleEl = document.getElementById('gate-title');
  const subtitleEl = document.getElementById('gate-subtitle');
  const yesBtn = document.getElementById('gate-yes');
  const noBtn = document.getElementById('gate-no');
  const hintEl = document.getElementById('gate-hint');

  let step = 1;
  let dodgeCount = 0;

  function resetNoButton() {
    dodgeCount = 0;
    noBtn.style.transform = 'translate(0, 0)';
    yesBtn.style.transform = 'scale(1)';
    hintEl.textContent = '';
  }

  function renderStep() {
    const cfg = getData().gate;
    resetNoButton();
    if (step === 1) {
      titleEl.textContent = cfg.step1Title;
      subtitleEl.textContent = cfg.step1Subtitle;
      yesBtn.textContent = cfg.step1Yes;
      noBtn.textContent = cfg.step1No;
    } else {
      titleEl.textContent = cfg.step2Title;
      subtitleEl.textContent = cfg.step2Subtitle;
      yesBtn.textContent = cfg.step2Yes;
      noBtn.textContent = cfg.step2No;
    }
  }

  function dodgeNoButton() {
    const cfg = getData().gate;
    const replies = step === 1 ? cfg.step1NoReplies : cfg.step2NoReplies;
    hintEl.textContent = replies[dodgeCount % replies.length];
    dodgeCount += 1;

    const offsetX = Math.round((Math.random() - 0.5) * 140);
    const offsetY = Math.round((Math.random() - 0.5) * 70);
    noBtn.style.transform = `translate(${offsetX}px, ${offsetY}px)`;

    const yesScale = Math.min(1 + dodgeCount * 0.045, 1.18);
    yesBtn.style.transform = `scale(${yesScale})`;
  }

  noBtn.addEventListener('click', dodgeNoButton);

  yesBtn.addEventListener('click', () => {
    if (step === 1) {
      step = 2;
      renderStep();
      return;
    }

    document.body.classList.remove('gate-locked');
    gateEl.classList.add('is-hidden');
    if (typeof onUnlock === 'function') {
      onUnlock();
    }
    window.setTimeout(() => {
      gateEl.hidden = true;
    }, 450);
  });

  function show() {
    step = 1;
    renderStep();
    gateEl.classList.remove('is-hidden');
    gateEl.hidden = false;
  }

  function hideImmediate() {
    gateEl.hidden = true;
    document.body.classList.remove('gate-locked');
  }

  renderStep();
  return { show, hideImmediate, refresh: renderStep };
}
