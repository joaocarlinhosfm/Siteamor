import { getData } from './store.js';
import {
  escapeHtml,
  buildWhatsAppUrl,
  prefersReducedMotion,
  openOverlayModal,
  closeOverlayModal
} from './utils.js';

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
  const letterWaBtn = document.getElementById('letter-whatsapp-btn');

  // P.S. em Tinta Invisível
  const psWrap = document.getElementById('letter-ps-wrap');
  const psBox = document.getElementById('letter-ps-box');
  const psHintEl = document.getElementById('letter-ps-hint');
  const psTextBase = document.getElementById('letter-ps-base');
  const psTextGlow = document.getElementById('letter-ps-glow');
  const psToggleBtn = document.getElementById('letter-ps-toggle');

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
  const vaultFieldGroup = document.getElementById('vault-field-group');
  const vaultForm = document.getElementById('vault-form');
  const vaultInput = document.getElementById('vault-input');
  const vaultSubmitBtn = document.getElementById('vault-submit-btn');
  const vaultError = document.getElementById('vault-error');
  const vaultReward = document.getElementById('vault-reward');
  const vaultRewardTitle = document.getElementById('vault-reward-title');
  const vaultRewardBody = document.getElementById('vault-reward-body');
  const vaultWaBtn = document.getElementById('vault-whatsapp-btn');
  const vaultWalletWrap = document.getElementById('vault-wallet-wrap');
  const vaultWalletList = document.getElementById('vault-wallet-list');
  const vaultClose = document.getElementById('vault-close');

  let isOpening = false;
  let openTimers = [];

  // Estado do P.S. à luz de vela
  let psTravelDist = 0;
  let lastPsPoint = null;
  let psDragging = false;
  let psWarmed = false;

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

  function resetInvisiblePs() {
    psTravelDist = 0;
    lastPsPoint = null;
    psDragging = false;
    psWarmed = false;
    if (psBox) {
      psBox.classList.remove('is-active-touch', 'is-warmed');
      psBox.style.setProperty('--candle-x', '50%');
      psBox.style.setProperty('--candle-y', '50%');
    }
    if (psHintEl) psHintEl.textContent = 'P.S. à luz da vela';
    if (psToggleBtn) {
      psToggleBtn.textContent = 'Revelar';
      psToggleBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function markPsWarmed() {
    if (psWarmed || !psBox) return;
    psWarmed = true;
    psDragging = false;
    psBox.classList.remove('is-active-touch');
    psBox.classList.add('is-warmed');
    if (psHintEl) psHintEl.textContent = 'P.S. revelado';
    if (psToggleBtn) {
      psToggleBtn.textContent = 'Ocultar';
      psToggleBtn.setAttribute('aria-expanded', 'true');
    }
  }

  if (psBox) {
    const updateCandlePos = (clientX, clientY, accumulate = false) => {
      const rect = psBox.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pctX = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const pctY = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      psBox.style.setProperty('--candle-x', `${pctX.toFixed(1)}%`);
      psBox.style.setProperty('--candle-y', `${pctY.toFixed(1)}%`);

      if (accumulate && lastPsPoint) {
        psTravelDist += Math.hypot(clientX - lastPsPoint.x, clientY - lastPsPoint.y);
        if (psTravelDist >= 115) {
          markPsWarmed();
        }
      }
      if (accumulate) {
        lastPsPoint = { x: clientX, y: clientY };
      }
    };

    psBox.addEventListener('pointerdown', (e) => {
      if (psWarmed) return;
      psDragging = true;
      psBox.classList.add('is-active-touch');
      lastPsPoint = { x: e.clientX, y: e.clientY };
      try {
        psBox.setPointerCapture(e.pointerId);
      } catch {
        // Ignora
      }
      updateCandlePos(e.clientX, e.clientY, true);
    });

    psBox.addEventListener('pointermove', (e) => {
      if (psWarmed) return;
      if (psDragging) {
        updateCandlePos(e.clientX, e.clientY, true);
      } else if (e.pointerType === 'mouse') {
        updateCandlePos(e.clientX, e.clientY, true);
      }
    });

    const endTouch = (e) => {
      if (psDragging && e && e.pointerId !== undefined) {
        try {
          if (psBox.hasPointerCapture(e.pointerId)) {
            psBox.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignora
        }
      }
      psDragging = false;
      lastPsPoint = null;
      psBox.classList.remove('is-active-touch');
    };
    psBox.addEventListener('pointerup', endTouch);
    psBox.addEventListener('pointerleave', (e) => {
      if (!psDragging) endTouch(e);
    });
    psBox.addEventListener('pointercancel', endTouch);
  }

  if (psToggleBtn) {
    psToggleBtn.addEventListener('click', () => {
      if (psWarmed) {
        resetInvisiblePs();
      } else {
        markPsWarmed();
      }
    });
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
        if (voiceTimeEl) voiceTimeEl.textContent = 'Indisponível';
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
    const data = getData();
    const vouchers = getNormalizedVouchers(data.vault);
    const phone = data.whatsapp?.phone || '';
    const validUnlocked = vouchers.filter((v) => unlockedIds.has(v.id));
    const nextLocked = vouchers.find((v) => !unlockedIds.has(v.id));
    const allUnlocked = vouchers.length > 0 && !nextLocked;

    if (vaultProgressEl) {
      vaultProgressEl.textContent = `${validUnlocked.length} de ${vouchers.length} ${vouchers.length === 1 ? 'descoberto' : 'descobertos'}`;
    }

    if (vaultFieldGroup) {
      vaultFieldGroup.hidden = allUnlocked;
    }

    if (vaultHintEl) {
      if (nextLocked) {
        vaultHintEl.textContent = nextLocked.hint
          ? `Pista: ${nextLocked.hint}`
          : 'Usa uma data especial de 4 dígitos da nossa história.';
      } else if (allUnlocked) {
        vaultHintEl.textContent = 'Todos os vales secretos foram desbloqueados.';
      } else {
        vaultHintEl.textContent = '';
      }
    }

    const activeVoucher =
      validUnlocked.find((v) => v.id === activeVoucherId) ||
      validUnlocked[validUnlocked.length - 1] ||
      null;

    // Garantir no máximo 1 ação primária preenchida (.btn-primary) visível na vista
    if (vaultSubmitBtn) {
      const hasActiveCard = Boolean(activeVoucher);
      vaultSubmitBtn.classList.toggle('btn-primary', !hasActiveCard);
      vaultSubmitBtn.classList.toggle('btn-ghost', hasActiveCard);
    }

    if (activeVoucher) {
      activeVoucherId = activeVoucher.id;
      vaultReward.hidden = false;
      vaultRewardTitle.textContent = activeVoucher.title;
      vaultRewardBody.textContent = activeVoucher.body;

      if (vaultWaBtn) {
        const msg = `Amor, acabei de desbloquear o «${activeVoucher.title}» no nosso site e quero resgatá-lo contigo!`;
        vaultWaBtn.href = buildWhatsAppUrl(msg, phone);
      }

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
              <button class="vault-wallet-pill ${isCurrent ? 'is-active' : ''}" type="button" data-voucher-id="${escapeHtml(v.id)}" aria-pressed="${Boolean(isCurrent)}">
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
    const data = getData();
    const { letter, whatsapp } = data;

    greetingEl.textContent = letter.greeting;
    signatureEl.textContent = letter.signature;

    bodyEl.innerHTML = (letter.paragraphs || [])
      .map((text) => `<p class="letter-paragraph">${escapeHtml(text)}</p>`)
      .join('');

    if (psWrap && psTextBase && psTextGlow) {
      const psClean = String(letter.ps || '').trim();
      if (psClean) {
        psWrap.hidden = false;
        psTextBase.textContent = psClean;
        psTextGlow.textContent = psClean;
      } else {
        psWrap.hidden = true;
      }
    }

    if (letterWaBtn) {
      const replyMsg =
        whatsapp?.letterReplyText ||
        'Amor, acabei de ler a tua carta no nosso site e fiquei de coração cheio.';
      letterWaBtn.href = buildWhatsAppUrl(replyMsg, whatsapp?.phone || '');
    }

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
    if (prefersReducedMotion()) return;
    const dots = [];
    for (let i = 0; i < 8; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'seal-particle';
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const dist = 26 + Math.random() * 22;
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
    resetInvisiblePs();

    if (prefersReducedMotion()) {
      stageEl.hidden = true;
      paperEl.hidden = false;
      return;
    }

    sealBtn.classList.add('is-cracked');
    spawnWaxParticles();

    openTimers.push(
      window.setTimeout(() => {
        sealBtn.classList.add('is-broken');
        envelopeEl.classList.add('is-opening');
      }, 120)
    );

    openTimers.push(
      window.setTimeout(() => {
        envelopeEl.classList.add('is-letter-rising');
      }, 240)
    );

    openTimers.push(
      window.setTimeout(() => {
        envelopeEl.classList.add('is-handoff');
      }, 380)
    );

    openTimers.push(
      window.setTimeout(() => {
        stageEl.hidden = true;
        envelopeEl.classList.remove('is-handoff');
        paperEl.hidden = false;
      }, 500)
    );
  }

  function resealLetter() {
    clearOpenTimers();
    stopVoiceNote();
    resetInvisiblePs();
    isOpening = false;
    paperEl.hidden = true;
    envelopeEl.classList.remove('is-opening', 'is-letter-rising', 'is-handoff');
    sealBtn.classList.remove('is-cracked', 'is-broken');
    particlesEl.replaceChildren();
    stageEl.hidden = false;
    requestAnimationFrame(() => {
      sealBtn.focus({ preventScroll: true });
    });
  }

  sealBtn.addEventListener('click', openLetter);
  resealBtn.addEventListener('click', resealLetter);

  let tapCount = 0;
  let tapTimer = null;

  function openVault(originEl = null) {
    vaultError.textContent = '';
    vaultInput.value = '';
    vaultInput.classList.remove('is-shaking');
    renderVaultUI(false);
    const focusTarget =
      vaultFieldGroup && !vaultFieldGroup.hidden ? vaultInput : vaultClose;
    openOverlayModal(vaultModal, { focusTarget, originEl });
  }

  function closeVault() {
    closeOverlayModal(vaultModal);
  }

  brandTrigger.addEventListener('click', () => {
    tapCount += 1;
    window.clearTimeout(tapTimer);
    if (tapCount >= 3) {
      tapCount = 0;
      openVault(brandTrigger);
      return;
    }
    tapTimer = window.setTimeout(() => {
      tapCount = 0;
    }, 700);
  });

  vaultOpenBtn.addEventListener('click', () => openVault(vaultOpenBtn));
  vaultClose.addEventListener('click', closeVault);
  vaultModal.querySelector('.modal-backdrop').addEventListener('click', closeVault);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && vaultModal.classList.contains('is-open')) closeVault();
  });

  if (vaultWalletList) {
    vaultWalletList.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-voucher-id]');
      if (!pill || pill.dataset.voucherId === activeVoucherId) return;
      activeVoucherId = pill.dataset.voucherId;
      renderVaultUI(true);
    });
  }

  let isSubmittingVault = false;
  vaultForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isSubmittingVault) return;
    isSubmittingVault = true;
    window.setTimeout(() => {
      isSubmittingVault = false;
    }, 250);

    const vouchers = getNormalizedVouchers(getData().vault);
    const attempt = vaultInput.value.trim();
    if (!attempt) return;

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

    vaultError.textContent = 'Código incorreto. Confere a pista acima.';
    vaultInput.classList.remove('is-shaking');
    void vaultInput.offsetWidth;
    vaultInput.classList.add('is-shaking');
  });

  renderLetterContent();
  return { refresh: renderLetterContent };
}
