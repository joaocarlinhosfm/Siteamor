import { getData } from './store.js';

const HOLD_DURATION_MS = 2600;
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
  let holdStart = 0;
  let rafId = 0;
  let beatTimer = 0;

  function triggerLubDub() {
    stageEl.classList.remove('is-beat');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-beat');
    if (navigator.vibrate) {
      try {
        navigator.vibrate([24, 105, 38]);
      } catch {
        // Ignora se bloqueado
      }
    }
  }

  function setProgress(ratio) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const offset = circumference * (1 - clamped);
    ringEl.style.strokeDashoffset = `${offset.toFixed(1)}`;
  }

  function finishHold() {
    holding = false;
    unlocked = true;
    window.clearInterval(beatTimer);
    if (rafId) cancelAnimationFrame(rafId);
    setProgress(1);
    stageEl.classList.remove('is-holding');
    stageEl.classList.add('is-unlocked');
    statusEl.textContent = '72 bpm · Sempre por ti';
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
    holding = true;
    holdStart = performance.now();
    stageEl.classList.add('is-holding');
    statusEl.textContent = 'A bater ao teu ritmo... continua a segurar';

    triggerLubDub();
    window.clearInterval(beatTimer);
    beatTimer = window.setInterval(triggerLubDub, BEAT_INTERVAL_MS);
    rafId = requestAnimationFrame(tick);
  }

  function cancelHold() {
    if (!holding) return;
    holding = false;
    window.clearInterval(beatTimer);
    if (rafId) cancelAnimationFrame(rafId);
    stageEl.classList.remove('is-holding');

    if (!unlocked) {
      setProgress(0);
      statusEl.textContent = 'Mantém premido mais um instante para sentires até ao fim';
    } else {
      setProgress(1);
      statusEl.textContent = '72 bpm · Sempre por ti';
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
      promptEl.textContent =
        hb.prompt || 'Mantém o dedo encostado ao coração para sentires o ritmo com que ele bate por ti.';
    }
    if (secretTitleEl) secretTitleEl.textContent = hb.secretTitle || 'O meu lugar favorito';
    if (secretBodyEl) secretBodyEl.textContent = hb.secretMessage || '';
  }

  renderText();
  return { refresh: renderText };
}
