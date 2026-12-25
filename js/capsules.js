import { getData } from './store.js';
import { escapeHtml, buildWhatsAppUrl } from './utils.js';

const OPENED_STORAGE_KEY = 'joao_amanda_opened_capsules_v1';

const unlockDateFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

export function parseLocalDate(yyyyMmDd) {
  if (!yyyyMmDd || typeof yyyyMmDd !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(yyyyMmDd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 0, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getCapsuleLockState(capsule, now = new Date()) {
  if (capsule.type !== 'date' || !capsule.unlockDate) {
    return { locked: false, daysLeft: 0, formattedDate: '' };
  }
  const target = parseLocalDate(capsule.unlockDate);
  if (!target) {
    return { locked: false, daysLeft: 0, formattedDate: '' };
  }
  const formattedDate = unlockDateFormatter.format(target);
  if (now >= target) {
    return { locked: false, daysLeft: 0, formattedDate };
  }
  const diffMs = target.getTime() - now.getTime();
  const daysLeft = Math.max(1, Math.ceil(diffMs / 86400000));
  return { locked: true, daysLeft, formattedDate };
}

export function initCapsules() {
  const gridEl = document.getElementById('capsules-grid');
  const feedbackEl = document.getElementById('capsules-feedback');

  const modal = document.getElementById('capsule-modal');
  const modalTag = document.getElementById('capsule-modal-tag');
  const modalLabel = document.getElementById('capsule-modal-label');
  const modalGreeting = document.getElementById('capsule-modal-greeting');
  const modalBody = document.getElementById('capsule-modal-body');
  const modalSignature = document.getElementById('capsule-modal-signature');
  const modalWaBtn = document.getElementById('capsule-whatsapp-btn');
  const modalClose = document.getElementById('capsule-modal-close');

  if (!gridEl || !modal) {
    return { refresh: () => {}, setEditHandler: () => {}, openCapsuleById: () => {} };
  }

  let openedSet = new Set();
  let editHandler = null;
  let feedbackTimer = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(OPENED_STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) openedSet = new Set(saved);
  } catch {
    openedSet = new Set();
  }

  function saveOpened() {
    try {
      localStorage.setItem(OPENED_STORAGE_KEY, JSON.stringify(Array.from(openedSet)));
    } catch {
      // Ignora caso localStorage esteja indisponível
    }
  }

  function showLockFeedback(text) {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.classList.add('is-visible');
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      feedbackEl.classList.remove('is-visible');
    }, 3400);
  }

  function render() {
    const { capsules = [] } = getData();
    const isEditing = Boolean(editHandler);
    const now = new Date();

    gridEl.innerHTML = capsules
      .map((capsule) => {
        const lockState = getCapsuleLockState(capsule, now);
        const wasOpened = openedSet.has(capsule.id);

        let statusText = 'Toca para abrir o selo';
        if (lockState.locked) {
          const dayLabel = lockState.daysLeft === 1 ? 'Falta 1 dia' : `Faltam ${lockState.daysLeft} dias`;
          statusText = `${dayLabel} · Abre a ${lockState.formattedDate}`;
        } else if (capsule.type === 'date' && lockState.formattedDate) {
          statusText = wasOpened
            ? `Desbloqueada (${lockState.formattedDate}) · Já lida`
            : `Desbloqueada · Pronta a abrir`;
        } else if (wasOpened) {
          statusText = 'Já aberta · Toca para reler';
        }

        const iconMarkup = lockState.locked
          ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
               <rect x="4" y="11" width="16" height="10" rx="2.5"/>
               <path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>
             </svg>`
          : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
               <rect x="2.5" y="5" width="19" height="14" rx="2.5"/>
               <path d="m3.5 6.5 8.5 6 8.5-6"/>
             </svg>`;

        return `
          <button
            class="capsule-card ${lockState.locked ? 'is-locked' : 'is-unlocked'} ${wasOpened ? 'is-opened' : ''}"
            type="button"
            data-capsule-id="${escapeHtml(capsule.id)}"
          >
            <span class="capsule-seal" aria-hidden="true">${iconMarkup}</span>
            <span class="capsule-info">
              <span class="capsule-tag">${escapeHtml(capsule.tag || (capsule.type === 'date' ? 'Cápsula do Tempo' : 'Abre quando...'))}</span>
              <span class="capsule-title">${escapeHtml(capsule.label)}</span>
              <span class="capsule-status">${escapeHtml(isEditing ? `${statusText} · Toca para editar` : statusText)}</span>
            </span>
          </button>
        `;
      })
      .join('');
  }

  function openCapsuleModal(capsule, { markRead = true } = {}) {
    if (markRead) {
      openedSet.add(capsule.id);
      saveOpened();
      render();
    }

    modalTag.textContent = capsule.tag || (capsule.type === 'date' ? 'Cápsula do Tempo' : 'Abre quando...');
    modalLabel.textContent = capsule.label || '';
    modalGreeting.textContent = capsule.greeting || '';
    modalSignature.textContent = capsule.signature || '';

    if (modalWaBtn) {
      const phone = getData().whatsapp?.phone || '';
      const msg = `Amor, acabei de abrir a tua carta «${capsule.label}» no nosso site e quis mandar-te um beijo.`;
      modalWaBtn.href = buildWhatsAppUrl(msg, phone);
    }

    const paragraphs = String(capsule.body || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    modalBody.innerHTML = paragraphs
      .map((p) => `<p class="capsule-paragraph">${escapeHtml(p)}</p>`)
      .join('');

    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeCapsuleModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  gridEl.addEventListener('click', (e) => {
    const card = e.target.closest('.capsule-card');
    if (!card) return;
    const capsule = (getData().capsules || []).find((c) => c.id === card.dataset.capsuleId);
    if (!capsule) return;

    if (typeof editHandler === 'function') {
      editHandler(capsule.id);
      return;
    }

    const lockState = getCapsuleLockState(capsule);
    if (lockState.locked) {
      card.classList.remove('is-shaking');
      void card.offsetWidth;
      card.classList.add('is-shaking');
      const dayText = lockState.daysLeft === 1 ? 'falta apenas 1 dia' : `faltam ${lockState.daysLeft} dias`;
      showLockFeedback(`Esta carta só pode ser aberta a ${lockState.formattedDate} (${dayText}).`);
      return;
    }

    openCapsuleModal(capsule, { markRead: true });
  });

  modalClose.addEventListener('click', closeCapsuleModal);
  modal.querySelector('.modal-backdrop').addEventListener('click', closeCapsuleModal);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeCapsuleModal();
  });

  render();

  return {
    refresh: render,
    setEditHandler: (fn) => {
      editHandler = fn;
      render();
    },
    openCapsuleById: (id, { forcePreview = false } = {}) => {
      const cap = (getData().capsules || []).find((c) => c.id === id);
      if (!cap) return;
      openCapsuleModal(cap, { markRead: !forcePreview });
    }
  };
}
