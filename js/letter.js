import { getData } from './store.js';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function initLetterAndVault() {
  const stageEl = document.getElementById('envelope-stage');
  const envelopeEl = document.getElementById('envelope');
  const sealBtn = document.getElementById('wax-seal-btn');
  const particlesEl = document.getElementById('seal-particles');
  const paperEl = document.getElementById('letter-paper');
  const greetingEl = document.getElementById('letter-greeting');
  const bodyEl = document.getElementById('letter-body');
  const signatureEl = document.getElementById('letter-signature');
  const resealBtn = document.getElementById('reseal-btn');

  const brandTrigger = document.getElementById('brand-trigger');
  const vaultOpenBtn = document.getElementById('vault-open-btn');
  const vaultModal = document.getElementById('vault-modal');
  const vaultFormWrap = document.getElementById('vault-form-wrap');
  const vaultForm = document.getElementById('vault-form');
  const vaultInput = document.getElementById('vault-input');
  const vaultError = document.getElementById('vault-error');
  const vaultReward = document.getElementById('vault-reward');
  const vaultRewardTitle = document.getElementById('vault-reward-title');
  const vaultRewardBody = document.getElementById('vault-reward-body');
  const vaultClose = document.getElementById('vault-close');

  let isOpening = false;
  let openTimers = [];

  function clearOpenTimers() {
    openTimers.forEach((id) => window.clearTimeout(id));
    openTimers = [];
  }

  function renderLetterContent() {
    const { letter, vault } = getData();
    const alreadyOpen = !paperEl.hidden;

    greetingEl.textContent = letter.greeting;
    signatureEl.textContent = letter.signature;
    signatureEl.classList.toggle('is-visible', alreadyOpen);

    bodyEl.innerHTML = (letter.paragraphs || [])
      .map((text) => `<p class="letter-paragraph ${alreadyOpen ? 'is-visible' : ''}">${escapeHtml(text)}</p>`)
      .join('');

    vaultRewardTitle.textContent = vault.rewardTitle;
    vaultRewardBody.textContent = vault.rewardBody;
  }

  function spawnWaxParticles() {
    particlesEl.innerHTML = '';
    for (let i = 0; i < 10; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'seal-particle';
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.35;
      const dist = 28 + Math.random() * 26;
      dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      particlesEl.appendChild(dot);
    }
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
    isOpening = false;
    paperEl.hidden = true;
    paperEl.querySelectorAll('.letter-paragraph').forEach((p) => p.classList.remove('is-visible'));
    signatureEl.classList.remove('is-visible');
    envelopeEl.classList.remove('is-opening', 'is-letter-rising');
    sealBtn.classList.remove('is-cracked', 'is-broken');
    stageEl.classList.remove('is-fading');
    particlesEl.innerHTML = '';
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
    vaultModal.setAttribute('aria-hidden', 'false');
    vaultModal.classList.add('is-open');
    document.body.classList.add('modal-open');
    if (!vaultFormWrap.hidden) {
      window.setTimeout(() => vaultInput.focus(), 180);
    }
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

  vaultForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const { vault } = getData();
    const attempt = vaultInput.value.trim();

    if (attempt === String(vault.code).trim()) {
      vaultRewardTitle.textContent = vault.rewardTitle;
      vaultRewardBody.textContent = vault.rewardBody;
      vaultFormWrap.hidden = true;
      vaultReward.hidden = false;
      vaultReward.classList.remove('is-revealed');
      void vaultReward.offsetWidth;
      vaultReward.classList.add('is-revealed');
      return;
    }

    vaultError.textContent = 'Código errado. Dica: dia e mês de outubro em que começámos.';
    vaultInput.classList.remove('is-shaking');
    void vaultInput.offsetWidth;
    vaultInput.classList.add('is-shaking');
  });

  renderLetterContent();
  return { refresh: renderLetterContent };
}
