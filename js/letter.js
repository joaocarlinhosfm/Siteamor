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

  let isOpening = false;

  function renderLetterContent() {
    const { letter, vault } = getData();
    const alreadyOpen = !paperEl.hidden;

    greetingEl.textContent = letter.greeting;
    signatureEl.textContent = letter.signature;
    bodyEl.innerHTML = (letter.paragraphs || [])
      .map((text) => `<p class="letter-paragraph ${alreadyOpen ? 'is-visible' : ''}">${escapeHtml(text)}</p>`)
      .join('');

    vaultRewardTitle.textContent = vault.rewardTitle;
    vaultRewardBody.textContent = vault.rewardBody;
  }

  function spawnWaxParticles() {
    particlesEl.innerHTML = '';
    for (let i = 0; i < 8; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'seal-particle';
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const dist = 28 + Math.random() * 24;
      dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      particlesEl.appendChild(dot);
    }
  }

  function openLetter() {
    if (isOpening) return;
    isOpening = true;

    sealBtn.classList.add('is-cracked');
    spawnWaxParticles();

    window.setTimeout(() => {
      sealBtn.classList.add('is-broken');
      envelopeEl.classList.add('is-opening');
    }, 200);

    window.setTimeout(() => {
      stageEl.hidden = true;
      paperEl.hidden = false;

      const paragraphs = paperEl.querySelectorAll('.letter-paragraph');
      paragraphs.forEach((p, idx) => {
        window.setTimeout(() => p.classList.add('is-visible'), idx * 180 + 80);
      });
    }, 740);
  }

  function resealLetter() {
    isOpening = false;
    paperEl.hidden = true;
    paperEl.querySelectorAll('.letter-paragraph').forEach((p) => p.classList.remove('is-visible'));
    envelopeEl.classList.remove('is-opening');
    sealBtn.classList.remove('is-cracked', 'is-broken');
    particlesEl.innerHTML = '';
    stageEl.hidden = false;
  }

  sealBtn.addEventListener('click', openLetter);
  resealBtn.addEventListener('click', resealLetter);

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

  let tapCount = 0;
  let tapTimer = null;

  function openVault() {
    vaultError.textContent = '';
    vaultInput.value = '';
    vaultModal.hidden = false;
    document.body.classList.add('modal-open');
    if (!vaultFormWrap.hidden) {
      window.setTimeout(() => vaultInput.focus(), 120);
    }
  }

  function closeVault() {
    vaultModal.hidden = true;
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
    if (e.key === 'Escape' && !vaultModal.hidden) closeVault();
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
      return;
    }

    vaultError.textContent = 'Código errado. Dica: dia e mês de outubro em que começámos.';
  });

  renderLetterContent();
  return { refresh: renderLetterContent };
}
