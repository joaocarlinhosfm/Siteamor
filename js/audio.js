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

  let duckingActive = false;
  let pausedForIosDucking = false;
  let fadeRaf = 0;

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

  function fadeHtmlAudioVolume(targetVol, durationMs = 300) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const startVol = audio.volume;
    try {
      audio.volume = targetVol === 1 ? 0.99 : targetVol;
      const supportsSoftwareVolume = Math.abs(audio.volume - (targetVol === 1 ? 0.99 : targetVol)) < 0.06;
      audio.volume = startVol;

      if (!supportsSoftwareVolume) {
        return false;
      }
    } catch {
      return false;
    }

    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      try {
        audio.volume = startVol + (targetVol - startVol) * t;
      } catch {
        // Ignora se volume for apenas de hardware
      }
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
      }
    };
    fadeRaf = requestAnimationFrame(step);
    return true;
  }

  function setDucking(active) {
    const nextState = Boolean(active);
    if (nextState === duckingActive) return;
    duckingActive = nextState;

    if (usingFallback) {
      if (audioCtx && fallbackGain && playing) {
        fallbackGain.gain.setTargetAtTime(duckingActive ? 0.007 : 0.035, audioCtx.currentTime, 0.25);
      }
      return;
    }

    if (duckingActive) {
      if (!playing) return;
      const canFade = fadeHtmlAudioVolume(0.16, 300);
      // Em iOS Safari o volume de HTMLAudioElement é controlado apenas por hardware: pausa suavemente enquanto a voz toca
      if (!canFade) {
        pausedForIosDucking = true;
        audio.pause();
      }
    } else {
      if (pausedForIosDucking) {
        pausedForIosDucking = false;
        if (playing) {
          audio.play().catch(() => {});
        }
        return;
      }
      fadeHtmlAudioVolume(1, 360);
    }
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

    fallbackGain.gain.setTargetAtTime(duckingActive ? 0.007 : 0.035, audioCtx.currentTime, 0.4);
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
      audio.volume = duckingActive ? 0.16 : 1;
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
    pausedForIosDucking = false;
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
  return { startMusic, pauseMusic, setDucking, refresh: syncSource };
}
