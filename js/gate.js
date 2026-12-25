import { getData } from './store.js';

export function initGate({ onBeforeUnlock, onUnlock }) {
  const gateEl = document.getElementById('gate');
  const innerEl = document.getElementById('gate-inner');
  const actionsEl = document.getElementById('gate-actions');
  const titleEl = document.getElementById('gate-title');
  const subtitleEl = document.getElementById('gate-subtitle');
  const yesBtn = document.getElementById('gate-yes');
  const noBtn = document.getElementById('gate-no');
  const burstEl = document.getElementById('gate-burst');
  const hintEl = document.getElementById('gate-hint');

  let step = 1;
  let dodgeCount = 0;
  let isTransitioning = false;

  function resetNoButton() {
    dodgeCount = 0;
    actionsEl.style.setProperty('--dodge-x', '0px');
    actionsEl.style.setProperty('--dodge-y', '0px');
    actionsEl.style.setProperty('--yes-scale', '1');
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
    if (isTransitioning) return;
    const cfg = getData().gate;
    const replies = step === 1 ? cfg.step1NoReplies : cfg.step2NoReplies;
    hintEl.textContent = replies[dodgeCount % replies.length];
    dodgeCount += 1;

    const offsetX = Math.round((Math.random() - 0.5) * 144);
    const offsetY = Math.round((Math.random() - 0.5) * 72);
    actionsEl.style.setProperty('--dodge-x', `${offsetX}px`);
    actionsEl.style.setProperty('--dodge-y', `${offsetY}px`);

    const yesScale = Math.min(1 + dodgeCount * 0.045, 1.18);
    actionsEl.style.setProperty('--yes-scale', String(yesScale));
  }

  function spawnYesParticles() {
    const dots = [];
    for (let i = 0; i < 12; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'gate-burst-dot';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.25;
      const dist = 46 + Math.random() * 44;
      dot.style.setProperty('--bx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--by', `${Math.sin(angle) * dist}px`);
      dots.push(dot);
    }
    burstEl.replaceChildren(...dots);
  }

  noBtn.addEventListener('click', dodgeNoButton);

  yesBtn.addEventListener('click', () => {
    if (isTransitioning) return;

    if (step === 1) {
      isTransitioning = true;
      innerEl.classList.add('is-switching');
      window.setTimeout(() => {
        step = 2;
        renderStep();
        innerEl.classList.remove('is-switching');
        isTransitioning = false;
      }, 210);
      return;
    }

    isTransitioning = true;
    spawnYesParticles();

    // Inicia o áudio de imediato dentro do gesto de toque (compatibilidade iOS Safari)
    if (typeof onBeforeUnlock === 'function') {
      onBeforeUnlock();
    }

    window.setTimeout(() => {
      document.body.classList.remove('gate-locked');
      gateEl.classList.add('is-hidden');
      if (typeof onUnlock === 'function') {
        onUnlock();
      }
      window.setTimeout(() => {
        gateEl.hidden = true;
        isTransitioning = false;
      }, 450);
    }, 240);
  });

  function show() {
    step = 1;
    isTransitioning = false;
    burstEl.replaceChildren();
    innerEl.classList.remove('is-switching');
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
