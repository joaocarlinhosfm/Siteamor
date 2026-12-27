import { getData } from './store.js';
import { escapeHtml, getUrlParam, setUrlParam } from './utils.js';

const VALID_FILTERS = ['all', 'pending', 'done'];

export function initDreams() {
  const tabsWrap = document.getElementById('dreams-tabs');
  const summaryEl = document.getElementById('dreams-summary');
  const listEl = document.getElementById('dreams-list');

  if (!listEl) return { refresh: () => {}, setEditHandler: () => {} };

  const tabBtns = tabsWrap ? Array.from(tabsWrap.querySelectorAll('.segmented-btn')) : [];
  const savedFilter = getUrlParam('sonhos');
  let filter = VALID_FILTERS.includes(savedFilter) ? savedFilter : 'all';
  let editHandler = null;

  function syncFilterTabsUI() {
    const activeBtn = tabBtns.find((b) => b.dataset.filter === filter) || tabBtns[0];
    if (tabsWrap && activeBtn && activeBtn.dataset.index !== undefined) {
      tabsWrap.style.setProperty('--tab-index', activeBtn.dataset.index);
    }
    tabBtns.forEach((item) => {
      const active = item === activeBtn;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
  }

  function render() {
    const { dreams = [] } = getData();
    const isEditing = Boolean(editHandler);

    const doneCount = dreams.filter((d) => d.done).length;
    const pendingCount = dreams.length - doneCount;

    if (summaryEl) {
      summaryEl.innerHTML = `
        <span><strong>${doneCount}</strong> ${doneCount === 1 ? 'cumprido' : 'cumpridos'}</span>
        <span><strong>${pendingCount}</strong> por viver</span>
      `;
    }

    const filtered = dreams.filter((d) => {
      if (filter === 'done') return Boolean(d.done);
      if (filter === 'pending') return !d.done;
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="dreams-empty">Sem sonhos neste filtro.</p>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((dream) => {
        const isDone = Boolean(dream.done);
        const stateLabel = isDone ? 'Sonho cumprido' : 'Sonho prometido';
        const iconSvg = isDone
          ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
          : '';

        const tagName = isEditing ? 'button' : 'article';
        const extraAttrs = isEditing
          ? `type="button" data-edit-dream="${escapeHtml(dream.id)}"`
          : '';

        return `
          <${tagName} class="dream-card ${isDone ? 'is-done' : ''} ${isEditing ? 'is-editable' : ''}" ${extraAttrs}>
            <span class="dream-mark" role="img" aria-label="${stateLabel}">${iconSvg}</span>
            <div class="dream-body">
              <div class="dream-title-row">
                <h3 class="dream-title">${escapeHtml(dream.title)}</h3>
                ${isEditing ? '<span class="dream-edit-pill">Editar</span>' : ''}
              </div>
              ${dream.note ? `<p class="dream-note">${escapeHtml(dream.note)}</p>` : ''}
            </div>
          </${tagName}>
        `;
      })
      .join('');
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter || 'all';
      if (next === filter) return;
      filter = next;
      setUrlParam('sonhos', filter, 'all');
      syncFilterTabsUI();
      render();
    });
  });

  listEl.addEventListener('click', (e) => {
    if (typeof editHandler !== 'function') return;
    const card = e.target.closest('[data-edit-dream]');
    if (!card) return;
    editHandler(card.dataset.editDream);
  });

  syncFilterTabsUI();
  render();

  return {
    refresh: render,
    setEditHandler: (fn) => {
      editHandler = fn;
      render();
    }
  };
}
