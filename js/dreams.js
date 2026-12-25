import { getData } from './store.js';
import { escapeHtml } from './utils.js';

export function initDreams() {
  const tabsWrap = document.getElementById('dreams-tabs');
  const summaryEl = document.getElementById('dreams-summary');
  const listEl = document.getElementById('dreams-list');

  if (!listEl) return { refresh: () => {}, setEditHandler: () => {} };

  const tabBtns = tabsWrap ? Array.from(tabsWrap.querySelectorAll('.segmented-btn')) : [];
  let filter = 'all'; // 'all' | 'pending' | 'done'
  let editHandler = null;

  function render() {
    const { dreams = [] } = getData();
    const isEditing = Boolean(editHandler);

    const doneCount = dreams.filter((d) => d.done).length;
    const pendingCount = dreams.length - doneCount;

    if (summaryEl) {
      summaryEl.textContent = `${doneCount} ${doneCount === 1 ? 'já vivido' : 'já vividos'} · ${pendingCount} ${pendingCount === 1 ? 'prometido' : 'prometidos'}`;
    }

    const filtered = dreams.filter((d) => {
      if (filter === 'done') return Boolean(d.done);
      if (filter === 'pending') return !d.done;
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="dreams-empty">Ainda não há itens neste filtro.</p>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((dream, idx) => {
        const isDone = Boolean(dream.done);
        const badgeText = isDone ? 'Já vivemos' : 'Prometido';
        const iconSvg = isDone
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.4 5.3 5.6.6-4.2 3.8 1.2 5.6L12 15.4 7 18.3l1.2-5.6L4 8.9l5.6-.6L12 3Z"/></svg>`;

        const tagName = isEditing ? 'button' : 'article';
        const extraAttrs = isEditing
          ? `type="button" data-edit-dream="${escapeHtml(dream.id)}"`
          : '';

        return `
          <${tagName} class="dream-card ${isDone ? 'is-done' : ''} ${isEditing ? 'is-editable' : ''}" style="--dream-index: ${Math.min(idx, 8)};" ${extraAttrs}>
            <span class="dream-mark" aria-hidden="true">${iconSvg}</span>
            <div class="dream-body">
              <div class="dream-top">
                <span class="dream-badge">${badgeText}</span>
                ${isEditing ? '<span class="dream-edit-pill">Editar</span>' : ''}
              </div>
              <h3 class="dream-title">${escapeHtml(dream.title)}</h3>
              ${dream.note ? `<p class="dream-note">${escapeHtml(dream.note)}</p>` : ''}
            </div>
          </${tagName}>
        `;
      })
      .join('');
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter || 'all';
      if (tabsWrap && btn.dataset.index !== undefined) {
        tabsWrap.style.setProperty('--tab-index', btn.dataset.index);
      }
      tabBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      render();
    });
  });

  listEl.addEventListener('click', (e) => {
    if (typeof editHandler !== 'function') return;
    const card = e.target.closest('[data-edit-dream]');
    if (!card) return;
    editHandler(card.dataset.editDream);
  });

  render();

  return {
    refresh: render,
    setEditHandler: (fn) => {
      editHandler = fn;
      render();
    }
  };
}
