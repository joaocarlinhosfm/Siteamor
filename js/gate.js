import { getData } from './store.js';
import { prefersReducedMotion, syncSurfaceInert } from './utils.js';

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

    if (prefersReducedMotion()) return;

    const offsetX = Math.round((Math.random() - 0.5) * 144);
    const offsetY = Math.round((Math.random() - 0.5) * 72);
    actionsEl.style.setProperty('--dodge-x', `${offsetX}px`);
    actionsEl.style.setProperty('--dodge-y', `${offsetY}px`);

    const yesScale = Math.min(1 + dodgeCount * 0.04, 1.14);
    actionsEl.style.setProperty('--yes-scale', String(yesScale));
  }

  function spawnYesParticles() {
    if (prefersReducedMotion()) return;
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
      if (prefersReducedMotion()) {
        step = 2;
        renderStep();
        isTransitioning = false;
        yesBtn.focus({ preventScroll: true });
        return;
      }
      innerEl.classList.add('is-switching');
      window.setTimeout(() => {
        step = 2;
        renderStep();
        innerEl.classList.remove('is-switching');
        isTransitioning = false;
        yesBtn.focus({ preventScroll: true });
      }, 200);
      return;
    }

    isTransitioning = true;
    spawnYesParticles();

    // Inicia o áudio de imediato dentro do gesto de toque (compatibilidade iOS Safari)
    if (typeof onBeforeUnlock === 'function') {
      onBeforeUnlock();
    }

    const revealDelay = prefersReducedMotion() ? 30 : 200;
    const cleanupDelay = prefersReducedMotion() ? 30 : 340;

    window.setTimeout(() => {
      document.body.classList.remove('gate-locked');
      gateEl.classList.add('is-hidden');
      syncSurfaceInert();
      if (typeof onUnlock === 'function') {
        onUnlock();
      }
      window.setTimeout(() => {
        gateEl.hidden = true;
        isTransitioning = false;
        syncSurfaceInert();
        const heroCta = document.getElementById('hero-cta');
        if (heroCta) heroCta.focus({ preventScroll: true });
      }, cleanupDelay);
    }, revealDelay);
  });

  function show() {
    step = 1;
    isTransitioning = false;
    burstEl.replaceChildren();
    innerEl.classList.remove('is-switching');
    renderStep();
    gateEl.classList.remove('is-hidden');
    gateEl.hidden = false;
    syncSurfaceInert();
    requestAnimationFrame(() => {
      yesBtn.focus({ preventScroll: true });
    });
  }

  function hideImmediate() {
    gateEl.hidden = true;
    document.body.classList.remove('gate-locked');
    syncSurfaceInert();
  }

  renderStep();
  return { show, hideImmediate, refresh: renderStep };
}
