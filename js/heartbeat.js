import { getData } from './store.js';
import { prefersReducedMotion } from './utils.js';

const HOLD_DURATION_MS = 2600;
const RELEASE_DURATION_MS = 380;
const BEAT_INTERVAL_MS = 833; // ~72 bpm

export function initHeartbeat() {
  const stageEl = document.getElementById('heartbeat-stage');
  const promptEl = document.getElementById('heartbeat-prompt');
  const holdBtn = document.getElementById('heartbeat-btn');
  const ringEl = document.getElementById('heartbeat-ring-progress');
  const statusEl = document.getElementById('heartbeat-status');
  const secretEl = document.getElementById('heartbeat-secret');
  const secretTitleEl = document.getElementById('heartbeat-secret-title');
  const secretBodyEl = document.getElementById('heartbeat-secret-body');

  if (!stageEl || !holdBtn || !ringEl) return { refresh: () => {} };

  const circumference = 2 * Math.PI * 46; // r = 46 -> ~289
  ringEl.style.strokeDasharray = `${circumference.toFixed(1)}`;
  ringEl.style.strokeDashoffset = `${circumference.toFixed(1)}`;

  let holding = false;
  let unlocked = false;
  let currentRatio = 0;
  let holdStart = 0;
  let rafId = 0;
  let releaseRafId = 0;
  let beatTimer = 0;

  function triggerLubDub() {
    if (!prefersReducedMotion()) {
      stageEl.classList.remove('is-beat');
      void stageEl.offsetWidth;
      stageEl.classList.add('is-beat');
    }
    if (navigator.vibrate) {
      try {
        navigator.vibrate([24, 105, 38]);
      } catch {
        // Ignora se bloqueado
      }
    }
  }

  function setProgress(ratio) {
    currentRatio = Math.max(0, Math.min(1, ratio));
    const offset = circumference * (1 - currentRatio);
    ringEl.style.strokeDashoffset = `${offset.toFixed(1)}`;
  }

  function finishHold() {
    holding = false;
    unlocked = true;
    window.clearInterval(beatTimer);
    if (rafId) cancelAnimationFrame(rafId);
    if (releaseRafId) cancelAnimationFrame(releaseRafId);
    setProgress(1);
    stageEl.classList.remove('is-holding');
    stageEl.classList.add('is-unlocked');
    statusEl.textContent = 'Sempre ao teu ritmo';
    secretEl.hidden = false;
    if (navigator.vibrate) {
      try {
        navigator.vibrate([35, 80, 55]);
      } catch {
        // Ignora
      }
    }
  }

  function tick(now) {
    if (!holding) return;
    const elapsed = now - holdStart;
    const ratio = elapsed / HOLD_DURATION_MS;
    setProgress(ratio);

    if (ratio >= 1) {
      finishHold();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function startHold(e) {
    if (e.type === 'pointerdown' && e.button && e.button !== 0) return;
    if (holding) return;
    if (releaseRafId) {
      cancelAnimationFrame(releaseRafId);
      releaseRafId = 0;
    }
    holding = true;
    const baseRatio = unlocked ? 0 : currentRatio;
    holdStart = performance.now() - baseRatio * HOLD_DURATION_MS;
    stageEl.classList.add('is-holding');
    statusEl.textContent = 'A bater ao teu ritmo…';

    triggerLubDub();
    window.clearInterval(beatTimer);
    beatTimer = window.setInterval(triggerLubDub, BEAT_INTERVAL_MS);
    rafId = requestAnimationFrame(tick);
  }

  function easeOutRelease(fromRatio) {
    if (prefersReducedMotion() || fromRatio <= 0.01) {
      setProgress(0);
      return;
    }
    const duration = Math.max(140, RELEASE_DURATION_MS * fromRatio);
    const startAt = performance.now();

    function stepRelease(now) {
      if (holding || unlocked) return;
      const t = Math.min(1, (now - startAt) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(fromRatio * (1 - eased));
      if (t < 1) {
        releaseRafId = requestAnimationFrame(stepRelease);
      } else {
        releaseRafId = 0;
      }
    }

    releaseRafId = requestAnimationFrame(stepRelease);
  }

  function cancelHold() {
    if (!holding) return;
    holding = false;
    window.clearInterval(beatTimer);
    if (rafId) cancelAnimationFrame(rafId);
    stageEl.classList.remove('is-holding');

    if (!unlocked) {
      statusEl.textContent = 'Mantém premido até completar o anel';
      easeOutRelease(currentRatio);
    } else {
      setProgress(1);
      statusEl.textContent = 'Sempre ao teu ritmo';
    }
  }

  holdBtn.addEventListener('pointerdown', startHold);
  window.addEventListener('pointerup', cancelHold);
  window.addEventListener('pointercancel', cancelHold);
  holdBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  holdBtn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold(e);
    }
  });
  holdBtn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      cancelHold();
    }
  });

  function renderText() {
    const hb = getData().heartbeat || {};
    if (promptEl) {
      promptEl.textContent = hb.prompt || 'Mantém o coração premido por alguns segundos.';
    }
    if (secretTitleEl) secretTitleEl.textContent = hb.secretTitle || 'O meu lugar favorito';
    if (secretBodyEl) secretBodyEl.textContent = hb.secretMessage || '';
  }

  renderText();
  return { refresh: renderText };
}
