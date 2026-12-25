import { getData } from './store.js';
import { escapeHtml } from './utils.js';

const UNLOCKED_VOUCHERS_KEY = 'joao_amanda_unlocked_vouchers_v1';

function formatAudioSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = String(total % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

export function getNormalizedVouchers(vault = {}) {
  if (Array.isArray(vault.vouchers) && vault.vouchers.length > 0) {
    return vault.vouchers;
  }
  if (vault.code && vault.rewardTitle) {
    return [
      {
        id: 'vale-principal',
        code: String(vault.code).trim(),
        hint: 'Dia e mês em que tudo começou oficialmente entre nós (DDMM).',
        title: vault.rewardTitle,
        body: vault.rewardBody || ''
      }
    ];
  }
  return [];
}

export function initLetterAndVault({ audio } = {}) {
  const stageEl = document.getElementById('envelope-stage');
  const envelopeEl = document.getElementById('envelope');
  const sealBtn = document.getElementById('wax-seal-btn');
  const particlesEl = document.getElementById('seal-particles');
  const paperEl = document.getElementById('letter-paper');
  const greetingEl = document.getElementById('letter-greeting');
  const bodyEl = document.getElementById('letter-body');
  const signatureEl = document.getElementById('letter-signature');
  const resealBtn = document.getElementById('reseal-btn');

  // Nota de voz
  const voiceWrap = document.getElementById('letter-voice-wrap');
  const voiceBtn = document.getElementById('voice-play-btn');
  const voiceLabelEl = document.getElementById('voice-label');
  const voiceTimeEl = document.getElementById('voice-time');
  const voiceBarFill = document.getElementById('voice-bar-fill');

  // Cofre multi-vales
  const brandTrigger = document.getElementById('brand-trigger');
  const vaultOpenBtn = document.getElementById('vault-open-btn');
  const vaultModal = document.getElementById('vault-modal');
  const vaultProgressEl = document.getElementById('vault-progress');
  const vaultHintEl = document.getElementById('vault-hint');
  const vaultForm = document.getElementById('vault-form');
  const vaultInput = document.getElementById('vault-input');
  const vaultError = document.getElementById('vault-error');
  const vaultReward = document.getElementById('vault-reward');
  const vaultRewardCode = document.getElementById('vault-reward-code');
  const vaultRewardTitle = document.getElementById('vault-reward-title');
  const vaultRewardBody = document.getElementById('vault-reward-body');
  const vaultWalletWrap = document.getElementById('vault-wallet-wrap');
  const vaultWalletList = document.getElementById('vault-wallet-list');
  const vaultClose = document.getElementById('vault-close');

  let isOpening = false;
  let openTimers = [];

  // Motor da nota de voz
  const voiceAudio = new Audio();
  voiceAudio.preload = 'metadata';
  let loadedVoiceSrc = '';
  let voicePlaying = false;

  // Estado dos vales desbloqueados
  let unlockedIds = new Set();
  let activeVoucherId = null;

  try {
    const saved = JSON.parse(localStorage.getItem(UNLOCKED_VOUCHERS_KEY) || '[]');
    if (Array.isArray(saved)) unlockedIds = new Set(saved);
  } catch {
    unlockedIds = new Set();
  }

  function saveUnlockedVouchers() {
    try {
      localStorage.setItem(UNLOCKED_VOUCHERS_KEY, JSON.stringify(Array.from(unlockedIds)));
    } catch {
      // Ignora erro de armazenamento
    }
  }

  function clearOpenTimers() {
    openTimers.forEach((id) => window.clearTimeout(id));
    openTimers = [];
  }

  function stopVoiceNote() {
    if (voicePlaying) {
      voiceAudio.pause();
    }
    try {
      voiceAudio.currentTime = 0;
    } catch {
      // Ignora se ainda não carregou metadata
    }
    voicePlaying = false;
    if (audio && typeof audio.setDucking === 'function') {
      audio.setDucking(false);
    }
    syncVoiceUI();
  }

  function syncVoiceUI() {
    if (!voiceWrap || !voiceBtn) return;
    voiceWrap.classList.toggle('is-playing', voicePlaying);
    voiceBtn.setAttribute('aria-pressed', String(voicePlaying));

    const dur = Number.isFinite(voiceAudio.duration) && voiceAudio.duration > 0 ? voiceAudio.duration : 0;
    const cur = Number.isFinite(voiceAudio.currentTime) ? voiceAudio.currentTime : 0;
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

    if (voiceBarFill) {
      voiceBarFill.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
    }
    if (voiceTimeEl) {
      voiceTimeEl.textContent = dur > 0 ? `${formatAudioSeconds(cur)} / ${formatAudioSeconds(dur)}` : formatAudioSeconds(cur);
    }
  }

  if (voiceBtn) {
    voiceBtn.addEventListener('click', async () => {
      const { letter } = getData();
      const src = String(letter.voiceUrl || '').trim();
      if (!src) return;

      if (voicePlaying) {
        voiceAudio.pause();
        voicePlaying = false;
        if (audio && typeof audio.setDucking === 'function') audio.setDucking(false);
        syncVoiceUI();
        return;
      }

      if (loadedVoiceSrc !== src) {
        loadedVoiceSrc = src;
        voiceAudio.src = src;
      }

      try {
        if (audio && typeof audio.setDucking === 'function') audio.setDucking(true);
        await voiceAudio.play();
        voicePlaying = true;
        syncVoiceUI();
      } catch {
        voicePlaying = false;
        if (audio && typeof audio.setDucking === 'function') audio.setDucking(false);
        if (voiceTimeEl) voiceTimeEl.textContent = 'Áudio indisponível';
        syncVoiceUI();
      }
    });
  }

  voiceAudio.addEventListener('timeupdate', syncVoiceUI);
  voiceAudio.addEventListener('loadedmetadata', syncVoiceUI);
  voiceAudio.addEventListener('ended', () => {
    voicePlaying = false;
    if (audio && typeof audio.setDucking === 'function') audio.setDucking(false);
    syncVoiceUI();
  });
  voiceAudio.addEventListener('pause', () => {
    if (voicePlaying) {
      voicePlaying = false;
      if (audio && typeof audio.setDucking === 'function') audio.setDucking(false);
      syncVoiceUI();
    }
  });

  function renderVaultUI(animateCard = false) {
    const vouchers = getNormalizedVouchers(getData().vault);
    const validUnlocked = vouchers.filter((v) => unlockedIds.has(v.id));
    const nextLocked = vouchers.find((v) => !unlockedIds.has(v.id));

    if (vaultProgressEl) {
      vaultProgressEl.textContent = `${validUnlocked.length} de ${vouchers.length} ${vouchers.length === 1 ? 'segredo descoberto' : 'segredos descobertos'}`;
    }

    if (vaultHintEl) {
      if (nextLocked) {
        vaultHintEl.textContent = nextLocked.hint
          ? `Pista do próximo segredo: ${nextLocked.hint}`
          : 'Introduz um código especial de 4 dígitos da nossa história.';
      } else if (vouchers.length > 0) {
        vaultHintEl.textContent = 'Já desbloqueaste todos os vales secretos guardados aqui.';
      } else {
        vaultHintEl.textContent = '';
      }
    }

    let activeVoucher = validUnlocked.find((v) => v.id === activeVoucherId) || validUnlocked[validUnlocked.length - 1] || null;
    if (activeVoucher) {
      activeVoucherId = activeVoucher.id;
      vaultReward.hidden = false;
      if (vaultRewardCode) vaultRewardCode.textContent = `Vale #${activeVoucher.code}`;
      vaultRewardTitle.textContent = activeVoucher.title;
      vaultRewardBody.textContent = activeVoucher.body;

      if (animateCard) {
        vaultReward.classList.remove('is-revealed');
        void vaultReward.offsetWidth;
        vaultReward.classList.add('is-revealed');
      }
    } else {
      vaultReward.hidden = true;
    }

    if (vaultWalletWrap && vaultWalletList) {
      if (validUnlocked.length > 1) {
        vaultWalletWrap.hidden = false;
        vaultWalletList.innerHTML = validUnlocked
          .map((v) => {
            const isCurrent = activeVoucher && v.id === activeVoucher.id;
            return `
              <button class="vault-wallet-pill ${isCurrent ? 'is-active' : ''}" type="button" data-voucher-id="${escapeHtml(v.id)}">
                ${escapeHtml(v.title)}
              </button>
            `;
          })
          .join('');
      } else {
        vaultWalletWrap.hidden = true;
        vaultWalletList.replaceChildren();
      }
    }
  }

  function renderLetterContent() {
    const { letter } = getData();
    const alreadyOpen = !paperEl.hidden;

    greetingEl.textContent = letter.greeting;
    signatureEl.textContent = letter.signature;
    signatureEl.classList.toggle('is-visible', alreadyOpen);

    bodyEl.innerHTML = (letter.paragraphs || [])
      .map((text) => `<p class="letter-paragraph ${alreadyOpen ? 'is-visible' : ''}">${escapeHtml(text)}</p>`)
      .join('');

    if (voiceWrap) {
      const voiceSrc = String(letter.voiceUrl || '').trim();
      if (voiceSrc) {
        voiceWrap.hidden = false;
        if (voiceLabelEl) voiceLabelEl.textContent = letter.voiceLabel || 'Ouvir a minha voz';
        if (loadedVoiceSrc !== voiceSrc && !voicePlaying) {
          loadedVoiceSrc = voiceSrc;
          voiceAudio.src = voiceSrc;
        }
      } else {
        stopVoiceNote();
        voiceWrap.hidden = true;
      }
    }

    renderVaultUI(false);
  }

  function spawnWaxParticles() {
    const dots = [];
    for (let i = 0; i < 10; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'seal-particle';
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.35;
      const dist = 28 + Math.random() * 26;
      dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      dots.push(dot);
    }
    particlesEl.replaceChildren(...dots);
  }

  function openLetter() {
    if (isOpening) return;
    isOpening = true;
    clearOpenTimers();

    sealBtn.classList.add('is-cracked');
    spawnWaxParticles();

    openTimers.push(
      window.setTimeout(() => {
        sealBtn.classList.add('is-broken');
        envelopeEl.classList.add('is-opening');
      }, 200)
    );

    openTimers.push(
      window.setTimeout(() => {
        envelopeEl.classList.add('is-letter-rising');
      }, 540)
    );

    openTimers.push(
      window.setTimeout(() => {
        stageEl.classList.add('is-fading');
      }, 960)
    );

    openTimers.push(
      window.setTimeout(() => {
        stageEl.hidden = true;
        stageEl.classList.remove('is-fading');
        paperEl.hidden = false;

        const paragraphs = Array.from(paperEl.querySelectorAll('.letter-paragraph'));
        paragraphs.forEach((p, idx) => {
          openTimers.push(window.setTimeout(() => p.classList.add('is-visible'), idx * 170 + 80));
        });

        openTimers.push(
          window.setTimeout(() => {
            signatureEl.classList.add('is-visible');
          }, paragraphs.length * 170 + 220)
        );
      }, 1260)
    );
  }

  function resealLetter() {
    clearOpenTimers();
    stopVoiceNote();
    isOpening = false;
    paperEl.hidden = true;
    paperEl.querySelectorAll('.letter-paragraph').forEach((p) => p.classList.remove('is-visible'));
    signatureEl.classList.remove('is-visible');
    envelopeEl.classList.remove('is-opening', 'is-letter-rising');
    sealBtn.classList.remove('is-cracked', 'is-broken');
    stageEl.classList.remove('is-fading');
    particlesEl.replaceChildren();
    stageEl.hidden = false;
  }

  sealBtn.addEventListener('click', openLetter);
  resealBtn.addEventListener('click', resealLetter);

  let tapCount = 0;
  let tapTimer = null;

  function openVault() {
    vaultError.textContent = '';
    vaultInput.value = '';
    vaultInput.classList.remove('is-shaking');
    renderVaultUI(false);
    vaultModal.setAttribute('aria-hidden', 'false');
    vaultModal.classList.add('is-open');
    document.body.classList.add('modal-open');
    window.setTimeout(() => vaultInput.focus(), 180);
  }

  function closeVault() {
    vaultModal.classList.remove('is-open');
    vaultModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  brandTrigger.addEventListener('click', () => {
    tapCount += 1;
    window.clearTimeout(tapTimer);
    if (tapCount >= 3) {
      tapCount = 0;
      openVault();
      return;
    }
    tapTimer = window.setTimeout(() => {
      tapCount = 0;
    }, 700);
  });

  vaultOpenBtn.addEventListener('click', openVault);
  vaultClose.addEventListener('click', closeVault);
  vaultModal.querySelector('.modal-backdrop').addEventListener('click', closeVault);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && vaultModal.classList.contains('is-open')) closeVault();
  });

  if (vaultWalletList) {
    vaultWalletList.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-voucher-id]');
      if (!pill) return;
      activeVoucherId = pill.dataset.voucherId;
      renderVaultUI(true);
    });
  }

  vaultForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const vouchers = getNormalizedVouchers(getData().vault);
    const attempt = vaultInput.value.trim();

    const matched = vouchers.find((v) => String(v.code).trim() === attempt);
    if (matched) {
      vaultError.textContent = '';
      vaultInput.value = '';
      unlockedIds.add(matched.id);
      activeVoucherId = matched.id;
      saveUnlockedVouchers();
      renderVaultUI(true);
      return;
    }

    const nextLocked = vouchers.find((v) => !unlockedIds.has(v.id));
    vaultError.textContent = nextLocked && nextLocked.hint
      ? `Código errado. Dica: ${nextLocked.hint}`
      : 'Código errado. Tenta outra data especial de 4 dígitos.';
    vaultInput.classList.remove('is-shaking');
    void vaultInput.offsetWidth;
    vaultInput.classList.add('is-shaking');
  });

  renderLetterContent();
  return { refresh: renderLetterContent };
}
