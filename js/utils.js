export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeCssUrl(url = '') {
  const clean = String(url)
    .trim()
    .replace(/[\r\n\0]/g, '')
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll("'", "\\'");
  return clean ? `url("${clean}")` : 'none';
}

export function buildWhatsAppUrl(message = '', phone = '') {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(String(message || '').trim());
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function whatsappIconSvg() {
  return `<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>`;
}

export function chevronRightSvg() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
}

export function getUrlParam(key) {
  try {
    return new URLSearchParams(window.location.search).get(key);
  } catch {
    return null;
  }
}

export function setUrlParam(key, value, defaultValue = '') {
  try {
    const url = new URL(window.location.href);
    if (!value || value === defaultValue) {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, value);
    }
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignora caso history.replaceState esteja restrito
  }
}

const reducedMotionQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

export function prefersReducedMotion() {
  return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
}

/**
 * Substituição local interruptível sem flash de opacidade zero em cliques rápidos.
 */
export function animateSwap(el, applyFn, { duration = 220, offsetY = 5 } = {}) {
  if (!el) {
    if (typeof applyFn === 'function') applyFn();
    return;
  }
  if (el._activeSwapAnim) {
    try {
      el._activeSwapAnim.cancel();
    } catch {
      // Ignora
    }
    el._activeSwapAnim = null;
  }
  if (typeof applyFn === 'function') applyFn();
  if (prefersReducedMotion() || typeof el.animate !== 'function') return;

  const anim = el.animate(
    [
      { opacity: 0.28, transform: `translateY(${offsetY}px)` },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    {
      duration,
      easing: 'cubic-bezier(0.22, 0.8, 0.2, 1)'
    }
  );
  el._activeSwapAnim = anim;
  anim.onfinish = () => {
    if (el._activeSwapAnim === anim) el._activeSwapAnim = null;
  };
  anim.oncancel = () => {
    if (el._activeSwapAnim === anim) el._activeSwapAnim = null;
  };
}

const overlayReturnFocus = new WeakMap();

/**
 * Sincroniza o atributo `inert` nas superfícies fora do diálogo/portão ativo
 * para impedir fuga de foco por teclado ou leitores de ecrã.
 */
export function syncSurfaceInert() {
  const accessGate = document.getElementById('access-gate');
  const romanticGate = document.getElementById('gate');
  const accessActive = Boolean(
    accessGate && !accessGate.hidden && !accessGate.classList.contains('is-hidden')
  );
  const gateActive = Boolean(
    romanticGate && !romanticGate.hidden && !romanticGate.classList.contains('is-hidden')
  );

  const modals = Array.from(
    document.querySelectorAll('.modal, .wrapped-modal, .editor-modal')
  );
  const openModals = modals.filter((m) => m.classList.contains('is-open'));
  const topModal = openModals[openModals.length - 1] || null;

  if (accessGate) {
    accessGate.inert = !accessActive;
  }
  if (romanticGate) {
    romanticGate.inert = accessActive || !gateActive;
  }

  modals.forEach((m) => {
    m.inert = m !== topModal;
  });

  const blockMainPage = accessActive || gateActive || Boolean(topModal);
  ['site-header', 'site-main'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.inert = blockMainPage;
  });
  const footer = document.querySelector('.site-footer');
  if (footer) footer.inert = blockMainPage;

  const editorDock = document.getElementById('editor-dock');
  if (editorDock) {
    editorDock.inert = accessActive || gateActive || Boolean(topModal);
  }

  document.body.classList.toggle('modal-open', Boolean(topModal));
}

export function openOverlayModal(modalEl, { focusTarget = null, originEl = null } = {}) {
  if (!modalEl) return;
  const active = document.activeElement;
  const trigger =
    originEl ||
    (active && active !== document.body && active !== document.documentElement ? active : null);

  if (trigger) {
    overlayReturnFocus.set(modalEl, trigger);
    if (trigger.classList) trigger.classList.add('is-origin-active');
  }

  modalEl.inert = false;
  modalEl.setAttribute('aria-hidden', 'false');
  modalEl.classList.add('is-open');
  syncSurfaceInert();

  const target =
    (typeof focusTarget === 'string' ? modalEl.querySelector(focusTarget) : focusTarget) ||
    modalEl.querySelector(
      'input:not([disabled]):not([hidden]), button:not([disabled]):not([hidden]), [href], [tabindex]:not([tabindex="-1"])'
    );

  if (target && typeof target.focus === 'function') {
    requestAnimationFrame(() => {
      if (modalEl.classList.contains('is-open')) {
        target.focus({ preventScroll: true });
      }
    });
  }
}

export function closeOverlayModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('is-open');
  modalEl.setAttribute('aria-hidden', 'true');
  modalEl.inert = true;
  syncSurfaceInert();

  const origin = overlayReturnFocus.get(modalEl);
  overlayReturnFocus.delete(modalEl);
  if (origin) {
    if (origin.classList) origin.classList.remove('is-origin-active');
    if (origin.isConnected && typeof origin.focus === 'function') {
      requestAnimationFrame(() => {
        origin.focus({ preventScroll: true });
      });
    }
  }
}
