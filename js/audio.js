import { getData } from './store.js';

export function initAudio() {
  const toggleBtn = document.getElementById('audio-toggle');
  const labelEl = document.getElementById('audio-label');

  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 1;

  let currentSrc = '';
  let playing = false;
  let usingFallback = false;
  let triedRootFallback = false;
  let audioCtx = null;
  let fallbackGain = null;

  function syncSource() {
    const cfg = getData().audio;
    if (cfg.src && cfg.src !== currentSrc) {
      currentSrc = cfg.src;
      audio.src = cfg.src;
      triedRootFallback = false;
    }
  }

  function syncUI() {
    toggleBtn.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-pressed', String(playing));
    labelEl.textContent = playing ? 'A tocar' : 'Música';
  }

  function applyStartTime() {
    const startSec = Number(getData().audio.startTimeSeconds) || 0;
    if (startSec <= 0 || audio.currentTime > 0) return;

    const seek = () => {
      try {
        audio.currentTime = startSec;
      } catch {
        // Ignora caso o browser ainda não permita seek
      }
    };

    if (audio.readyState >= 1) {
      seek();
    } else {
      audio.addEventListener('loadedmetadata', seek, { once: true });
    }
  }

  function startFallbackAmbient() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      fallbackGain = audioCtx.createGain();
      fallbackGain.gain.value = 0.001;
      fallbackGain.connect(audioCtx.destination);

      [220, 277.18, 329.63].forEach((freq) => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(fallbackGain);
        osc.start();
      });
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    fallbackGain.gain.setTargetAtTime(0.035, audioCtx.currentTime, 0.4);
    usingFallback = true;
    playing = true;
    syncUI();
  }

  function stopFallbackAmbient() {
    if (audioCtx && fallbackGain) {
      fallbackGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.2);
    }
    playing = false;
    syncUI();
  }

  async function startMusic() {
    syncSource();
    try {
      audio.volume = 1;
      applyStartTime();
      await audio.play();
      usingFallback = false;
      playing = true;
      syncUI();
    } catch {
      const cfg = getData().audio;
      if (!triedRootFallback && cfg.fallbackSrc) {
        triedRootFallback = true;
        audio.src = cfg.fallbackSrc;
        try {
          applyStartTime();
          await audio.play();
          usingFallback = false;
          playing = true;
          syncUI();
          return;
        } catch {
          // Segue para o som ambiente de reserva
        }
      }
      startFallbackAmbient();
    }
  }

  function pauseMusic() {
    if (usingFallback) {
      stopFallbackAmbient();
      return;
    }
    audio.pause();
    playing = false;
    syncUI();
  }

  toggleBtn.addEventListener('click', () => {
    if (playing) {
      pauseMusic();
    } else {
      startMusic();
    }
  });

  syncSource();
  syncUI();
  return { startMusic, pauseMusic, refresh: syncSource };
}
