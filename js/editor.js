import {
  getData,
  updateData,
  resetDraft,
  serializeDataJs,
  isDraftStorageOverflow
} from './store.js';
import { escapeHtml as escapeAttr, safeCssUrl } from './utils.js';

const GRADIENT_PRESETS = [
  { label: 'Pôr do sol quente', value: 'linear-gradient(140deg, #3A2520 0%, #171B2A 100%)' },
  { label: 'Noite violeta', value: 'linear-gradient(140deg, #272238 0%, #101522 100%)' },
  { label: 'Oceano profundo', value: 'linear-gradient(140deg, #1E2E36 0%, #101520 100%)' },
  { label: 'Bosque calmo', value: 'linear-gradient(140deg, #213026 0%, #10161D 100%)' },
  { label: 'Âmbar escuro', value: 'linear-gradient(140deg, #2E261C 0%, #111520 100%)' }
];

const HERO_FALLBACK_BG = 'radial-gradient(circle at 50% 35%, #1A2236 0%, #07090E 78%)';

const TEXT_TABS = [
  { id: 'hero', label: 'Capa' },
  { id: 'interlude', label: 'Scroll' },
  { id: 'reasons', label: 'Estrelas' },
  { id: 'letter', label: 'Carta' }
];

function compressImageFile(file, maxDimension = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/webp', quality);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function initEditor({ timeline }) {
  const root = document.getElementById('editor-root');
  const inlineAddBtn = document.getElementById('inline-add-panel');
  if (!root) return;

  document.body.classList.add('is-edit-mode');
  root.hidden = false;
  if (inlineAddBtn) inlineAddBtn.hidden = false;

  let activeSheet = null; // 'panels' | 'panel-form' | 'texts' | 'settings' | 'export'
  let editingPanelId = null;
  let activeTextTab = 'hero'; // 'hero' | 'interlude' | 'reasons' | 'letter'
  let toastTimer = null;

  root.innerHTML = `
    <nav class="editor-dock" id="editor-dock" aria-label="Barra de edição">
      <button class="editor-dock-btn" type="button" data-sheet="panels">Painéis</button>
      <button class="editor-dock-btn" type="button" data-sheet="texts">Textos</button>
      <button class="editor-dock-btn" type="button" data-sheet="settings">Acesso</button>
      <button class="editor-dock-btn is-accent" type="button" data-sheet="export">Guardar</button>
    </nav>

    <div class="editor-modal" id="editor-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="editor-sheet-title">
      <div class="editor-backdrop" id="editor-backdrop"></div>
      <div class="editor-sheet">
        <div class="modal-handle" aria-hidden="true"></div>
        <div class="editor-sheet-header">
          <h3 class="editor-sheet-title" id="editor-sheet-title">Editor</h3>
          <button class="btn-ghost" id="editor-close-btn" type="button">Fechar</button>
        </div>
        <div class="editor-sheet-body" id="editor-sheet-body"></div>
      </div>
    </div>

    <div class="editor-toast" id="editor-toast" role="status" aria-live="polite"></div>
  `;

  const dock = root.querySelector('#editor-dock');
  const modal = root.querySelector('#editor-modal');
  const backdrop = root.querySelector('#editor-backdrop');
  const sheetTitle = root.querySelector('#editor-sheet-title');
  const sheetBody = root.querySelector('#editor-sheet-body');
  const closeBtn = root.querySelector('#editor-close-btn');
  const toastEl = root.querySelector('#editor-toast');

  function showToast(message, durationMs = 2400) {
    toastEl.textContent = message;
    toastEl.classList.remove('is-visible');
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, durationMs);
  }

  function saveAndNotify(updater, successMessage = '') {
    const persisted = updateData(updater);
    if (!persisted) {
      showToast('Limite do navegador atingido: descarrega o data.js antes de fechar a página.', 4500);
    } else if (successMessage) {
      showToast(successMessage);
    }
    return persisted;
  }

  function animateSheetBody() {
    sheetBody.classList.remove('editor-view-enter');
    void sheetBody.offsetWidth;
    sheetBody.classList.add('editor-view-enter');
  }

  function syncDockActive() {
    dock.querySelectorAll('.editor-dock-btn').forEach((btn) => {
      const target = btn.dataset.sheet;
      const isCurrent = target === activeSheet || (activeSheet === 'panel-form' && target === 'panels');
      btn.classList.toggle('is-active', isCurrent && !btn.classList.contains('is-accent'));
    });
  }

  function openSheet(name, options = {}) {
    activeSheet = name;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    syncDockActive();
    renderSheet(options);
    sheetBody.scrollTop = 0;
  }

  function closeSheet() {
    activeSheet = null;
    editingPanelId = null;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    syncDockActive();
  }

  function openPanelEditor(panelId = null) {
    editingPanelId = panelId;
    openSheet('panel-form');
  }

  // Liga o clique direto nos cartazes da página ao editor de painéis
  timeline.setEditHandler((panelId) => openPanelEditor(panelId));

  if (inlineAddBtn) {
    inlineAddBtn.addEventListener('click', () => openPanelEditor(null));
  }

  dock.addEventListener('click', (e) => {
    const btn = e.target.closest('.editor-dock-btn');
    if (!btn) return;
    openSheet(btn.dataset.sheet);
  });

  closeBtn.addEventListener('click', closeSheet);
  backdrop.addEventListener('click', closeSheet);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeSheet();
  });

  // ---------------------------------------------------------------------------
  // Renderização das vistas do Editor
  // ---------------------------------------------------------------------------
  function renderSheet(options = {}) {
    if (activeSheet === 'panels') renderPanelsList(options);
    else if (activeSheet === 'panel-form') renderPanelForm();
    else if (activeSheet === 'texts') renderTextsEditor();
    else if (activeSheet === 'settings') renderSettingsEditor();
    else if (activeSheet === 'export') renderExportSheet();
  }

  // 1. Lista de painéis + animações de reordenação e adição
  function renderPanelsList({ movedId = null, moveDir = null, nudgedId = null, addedId = null } = {}) {
    const { chapters } = getData();
    const isReorder = Boolean(movedId);
    sheetTitle.textContent = 'Painéis e capítulos';

    sheetBody.innerHTML = `
      <button class="btn-primary" id="ed-new-panel" type="button">+ Introduzir novo painel</button>
      <p class="editor-note">Toca num painel para editar textos e foto, ou usa as setas para mudar a ordem.</p>
      <div class="editor-panel-list">
        ${chapters
          .map((ch, idx) => {
            let stateClass = !isReorder && !addedId ? 'is-entering' : '';
            if (movedId && ch.id === movedId) {
              stateClass = moveDir === 'up' ? 'is-moved-up' : 'is-moved-down';
            } else if (nudgedId && ch.id === nudgedId) {
              stateClass = moveDir === 'up' ? 'is-nudged-down' : 'is-nudged-up';
            } else if (addedId && ch.id === addedId) {
              stateClass = 'is-newly-added';
            }

            const staggerIdx = Math.min(idx, 8);
            return `
            <div class="editor-panel-item ${stateClass}" style="--item-index: ${staggerIdx};">
              <button class="editor-panel-info" type="button" data-edit-panel="${escapeAttr(ch.id)}">
                <span class="editor-panel-name">${escapeAttr(ch.title || 'Sem título')}</span>
                <span class="editor-panel-meta">${escapeAttr([ch.date, ch.location].filter(Boolean).join(' · ') || 'Sem data')}</span>
              </button>
              <div class="editor-panel-controls">
                <button class="editor-icon-btn" type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
                <button class="editor-icon-btn" type="button" data-move-down="${idx}" ${idx === chapters.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
              </div>
            </div>
          `;
          })
          .join('')}
      </div>
    `;

    sheetBody.querySelector('#ed-new-panel').addEventListener('click', () => openPanelEditor(null));

    sheetBody.querySelectorAll('[data-edit-panel]').forEach((btn) => {
      btn.addEventListener('click', () => openPanelEditor(btn.dataset.editPanel));
    });

    sheetBody.querySelectorAll('[data-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveUp);
        if (idx <= 0) return;
        const currentList = getData().chapters;
        const movedIdTarget = currentList[idx].id;
        const nudgedIdTarget = currentList[idx - 1].id;

        saveAndNotify((d) => {
          const [item] = d.chapters.splice(idx, 1);
          d.chapters.splice(idx - 1, 0, item);
        });
        renderPanelsList({ movedId: movedIdTarget, moveDir: 'up', nudgedId: nudgedIdTarget });
      });
    });

    sheetBody.querySelectorAll('[data-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveDown);
        const currentList = getData().chapters;
        if (idx >= currentList.length - 1) return;
        const movedIdTarget = currentList[idx].id;
        const nudgedIdTarget = currentList[idx + 1].id;

        saveAndNotify((d) => {
          const [item] = d.chapters.splice(idx, 1);
          d.chapters.splice(idx + 1, 0, item);
        });
        renderPanelsList({ movedId: movedIdTarget, moveDir: 'down', nudgedId: nudgedIdTarget });
      });
    });
  }

  // 2. Formulário de criação / edição de painel
  function renderPanelForm() {
    const { chapters } = getData();
    const existing = editingPanelId ? chapters.find((c) => c.id === editingPanelId) : null;
    const isNew = !existing;

    const draft = existing
      ? { ...existing }
      : {
          id: `painel-${Date.now()}`,
          date: '',
          location: '',
          title: '',
          excerpt: '',
          body: '',
          photoUrl: '',
          photoPosition: 'center',
          gradient: GRADIENT_PRESETS[0].value
        };

    sheetTitle.textContent = isNew ? 'Novo painel' : 'Editar painel';

    const previewBg = draft.photoUrl
      ? `background-image: ${escapeAttr(safeCssUrl(draft.photoUrl))}; background-position: ${escapeAttr(draft.photoPosition)};`
      : `background-image: ${escapeAttr(draft.gradient)};`;

    sheetBody.innerHTML = `
      <div class="editor-photo-preview" id="pf-preview" style="${previewBg}"></div>

      <div class="editor-file-row">
        <label class="btn-ghost" style="flex:1;">
          Escolher foto da galeria
          <input id="pf-file" type="file" accept="image/*" hidden>
        </label>
        <button class="btn-ghost" id="pf-clear-photo" type="button">Sem foto</button>
      </div>

      <div class="editor-field">
        <label class="editor-label" for="pf-photo-url">Ou caminho da foto no GitHub</label>
        <input class="editor-input" id="pf-photo-url" type="text" placeholder="assets/photos/foto.webp" value="${escapeAttr(draft.photoUrl.startsWith('data:') ? '' : draft.photoUrl)}">
      </div>

      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="pf-position">Enquadramento</label>
          <select class="editor-select" id="pf-position">
            <option value="top" ${draft.photoPosition === 'top' ? 'selected' : ''}>Topo</option>
            <option value="center" ${draft.photoPosition === 'center' ? 'selected' : ''}>Centro</option>
            <option value="bottom" ${draft.photoPosition === 'bottom' ? 'selected' : ''}>Base</option>
          </select>
        </div>
        <div class="editor-field">
          <label class="editor-label" for="pf-gradient">Fundo sem foto</label>
          <select class="editor-select" id="pf-gradient">
            ${GRADIENT_PRESETS.map(
              (g) => `<option value="${escapeAttr(g.value)}" ${draft.gradient === g.value ? 'selected' : ''}>${g.label}</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <div class="editor-field">
        <label class="editor-label" for="pf-title">Título do painel</label>
        <input class="editor-input" id="pf-title" type="text" placeholder="Ex.: A nossa viagem" value="${escapeAttr(draft.title)}">
      </div>

      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="pf-date">Data</label>
          <input class="editor-input" id="pf-date" type="text" placeholder="Ex.: 14 de fevereiro de 2026" value="${escapeAttr(draft.date)}">
        </div>
        <div class="editor-field">
          <label class="editor-label" for="pf-location">Local</label>
          <input class="editor-input" id="pf-location" type="text" placeholder="Ex.: Braga" value="${escapeAttr(draft.location)}">
        </div>
      </div>

      <div class="editor-field">
        <label class="editor-label" for="pf-excerpt">Frase curta no cartaz</label>
        <input class="editor-input" id="pf-excerpt" type="text" placeholder="Resumo visível no painel" value="${escapeAttr(draft.excerpt)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="pf-body">História completa (ao abrir o painel)</label>
        <textarea class="editor-textarea" id="pf-body" placeholder="Escreve aqui a memória completa...">${escapeAttr(draft.body)}</textarea>
      </div>

      <div class="editor-actions">
        <button class="btn-ghost" id="pf-back" type="button">Voltar</button>
        <button class="btn-primary" id="pf-save" type="button">${isNew ? 'Adicionar painel' : 'Aplicar alterações'}</button>
      </div>

      ${
        !isNew
          ? `<div class="editor-actions">
               <button class="btn-ghost" id="pf-preview-modal" type="button">Ver como a Amanda vê</button>
               <button class="btn-danger" id="pf-delete" type="button">Apagar painel</button>
             </div>`
          : ''
      }
    `;

    animateSheetBody();

    const previewEl = sheetBody.querySelector('#pf-preview');
    const fileInput = sheetBody.querySelector('#pf-file');
    const urlInput = sheetBody.querySelector('#pf-photo-url');
    const posSelect = sheetBody.querySelector('#pf-position');
    const gradSelect = sheetBody.querySelector('#pf-gradient');

    let currentPhoto = draft.photoUrl;

    function updatePreview(flash = false) {
      if (currentPhoto) {
        previewEl.style.backgroundImage = safeCssUrl(currentPhoto);
        previewEl.style.backgroundPosition = posSelect.value;
      } else {
        previewEl.style.backgroundImage = gradSelect.value;
      }

      if (flash) {
        previewEl.classList.remove('is-updated');
        void previewEl.offsetWidth;
        previewEl.classList.add('is-updated');
      }
    }

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        currentPhoto = await compressImageFile(file);
        urlInput.value = '';
        updatePreview(true);
        showToast('Foto carregada e otimizada');
      } catch {
        showToast('Erro ao carregar a foto');
      }
    });

    urlInput.addEventListener('input', () => {
      currentPhoto = urlInput.value.trim();
      updatePreview(false);
    });

    posSelect.addEventListener('change', () => updatePreview(true));
    gradSelect.addEventListener('change', () => updatePreview(true));

    sheetBody.querySelector('#pf-clear-photo').addEventListener('click', () => {
      currentPhoto = '';
      urlInput.value = '';
      updatePreview(true);
    });

    sheetBody.querySelector('#pf-back').addEventListener('click', () => openSheet('panels'));

    sheetBody.querySelector('#pf-save').addEventListener('click', () => {
      const title = sheetBody.querySelector('#pf-title').value.trim() || 'Novo capítulo';
      const updatedPanel = {
        id: draft.id,
        title,
        date: sheetBody.querySelector('#pf-date').value.trim(),
        location: sheetBody.querySelector('#pf-location').value.trim(),
        excerpt: sheetBody.querySelector('#pf-excerpt').value.trim(),
        body: sheetBody.querySelector('#pf-body').value.trim(),
        photoUrl: currentPhoto,
        photoPosition: posSelect.value,
        gradient: gradSelect.value
      };

      saveAndNotify(
        (d) => {
          if (isNew) {
            d.chapters.push(updatedPanel);
          } else {
            const idx = d.chapters.findIndex((c) => c.id === draft.id);
            if (idx >= 0) d.chapters[idx] = updatedPanel;
          }
        },
        isNew ? 'Novo painel adicionado' : 'Painel atualizado'
      );

      openSheet('panels', isNew ? { addedId: updatedPanel.id } : {});
    });

    const previewModalBtn = sheetBody.querySelector('#pf-preview-modal');
    if (previewModalBtn) {
      previewModalBtn.addEventListener('click', () => {
        const idToOpen = draft.id;
        closeSheet();
        window.setTimeout(() => timeline.openChapterById(idToOpen), 120);
      });
    }

    const deleteBtn = sheetBody.querySelector('#pf-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Tens a certeza que queres apagar este painel?')) return;
        saveAndNotify((d) => {
          d.chapters = d.chapters.filter((c) => c.id !== draft.id);
        }, 'Painel removido');
        openSheet('panels');
      });
    }
  }

  // 3. Edição de textos com sub-separadores deslizantes (sem reconstruir a barra)
  function renderTextsEditor() {
    sheetTitle.textContent = 'Editar textos';

    const activeIdx = Math.max(0, TEXT_TABS.findIndex((t) => t.id === activeTextTab));

    sheetBody.innerHTML = `
      <div class="editor-subtabs" id="ed-subtabs" role="tablist" style="--subtab-index: ${activeIdx};">
        <span class="editor-subtabs-indicator" aria-hidden="true"></span>
        ${TEXT_TABS.map(
          (t, i) => `
            <button class="editor-subtab ${t.id === activeTextTab ? 'is-active' : ''}" type="button" role="tab" aria-selected="${t.id === activeTextTab}" data-tab="${t.id}" data-index="${i}">${t.label}</button>
          `
        ).join('')}
      </div>
      <div class="editor-texts-pane" id="ed-texts-pane"></div>
    `;

    const subtabsEl = sheetBody.querySelector('#ed-subtabs');
    const paneEl = sheetBody.querySelector('#ed-texts-pane');

    function renderActiveTextPane() {
      const data = getData();

      if (activeTextTab === 'hero') {
        const heroPos = data.hero.photoPosition || 'center';
        const heroPreviewBg = data.hero.photoUrl
          ? `background-image: ${escapeAttr(safeCssUrl(data.hero.photoUrl))}; background-position: ${escapeAttr(heroPos)};`
          : `background-image: ${escapeAttr(HERO_FALLBACK_BG)};`;

        paneEl.innerHTML = `
          <div class="editor-photo-preview" id="tx-hero-preview" style="${heroPreviewBg}"></div>
          <div class="editor-file-row">
            <label class="btn-ghost" style="flex:1;">
              Foto de capa (galeria)
              <input id="tx-hero-file" type="file" accept="image/*" hidden>
            </label>
            <button class="btn-ghost" id="tx-hero-clear" type="button">Só estrelas</button>
          </div>
          <div class="editor-row">
            <div class="editor-field">
              <label class="editor-label" for="tx-hero-photo">Caminho da foto de capa</label>
              <input class="editor-input" id="tx-hero-photo" type="text" placeholder="assets/photos/capa.webp" value="${escapeAttr(data.hero.photoUrl.startsWith('data:') ? '' : data.hero.photoUrl)}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-hero-position">Enquadramento</label>
              <select class="editor-select" id="tx-hero-position">
                <option value="top" ${heroPos === 'top' ? 'selected' : ''}>Topo</option>
                <option value="center" ${heroPos === 'center' ? 'selected' : ''}>Centro</option>
                <option value="bottom" ${heroPos === 'bottom' ? 'selected' : ''}>Base</option>
              </select>
            </div>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-hero-title">Título principal</label>
            <input class="editor-input" id="tx-hero-title" type="text" value="${escapeAttr(data.hero.title)}">
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-hero-sub">Subtítulo</label>
            <textarea class="editor-textarea" id="tx-hero-sub">${escapeAttr(data.hero.subtitle)}</textarea>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-hero-cta">Texto do botão</label>
            <input class="editor-input" id="tx-hero-cta" type="text" value="${escapeAttr(data.hero.cta)}">
          </div>
          <button class="btn-primary" id="tx-save-hero" type="button">Guardar capa</button>
        `;

        let heroPhoto = data.hero.photoUrl;
        const heroPreviewEl = paneEl.querySelector('#tx-hero-preview');
        const fileInput = paneEl.querySelector('#tx-hero-file');
        const photoInput = paneEl.querySelector('#tx-hero-photo');
        const posSelect = paneEl.querySelector('#tx-hero-position');

        function updateHeroPreview(flash = false) {
          if (heroPhoto) {
            heroPreviewEl.style.backgroundImage = safeCssUrl(heroPhoto);
            heroPreviewEl.style.backgroundPosition = posSelect.value;
          } else {
            heroPreviewEl.style.backgroundImage = HERO_FALLBACK_BG;
          }
          if (flash) {
            heroPreviewEl.classList.remove('is-updated');
            void heroPreviewEl.offsetWidth;
            heroPreviewEl.classList.add('is-updated');
          }
        }

        fileInput.addEventListener('change', async () => {
          const file = fileInput.files && fileInput.files[0];
          if (!file) return;
          try {
            heroPhoto = await compressImageFile(file, 1400, 0.82);
            photoInput.value = '';
            updateHeroPreview(true);
            showToast('Foto de capa carregada');
          } catch {
            showToast('Erro ao carregar foto');
          }
        });

        photoInput.addEventListener('input', () => {
          heroPhoto = photoInput.value.trim();
          updateHeroPreview(false);
        });

        posSelect.addEventListener('change', () => updateHeroPreview(true));

        paneEl.querySelector('#tx-hero-clear').addEventListener('click', () => {
          heroPhoto = '';
          photoInput.value = '';
          updateHeroPreview(true);
          showToast('Capa definida só com estrelas');
        });

        paneEl.querySelector('#tx-save-hero').addEventListener('click', () => {
          const manualPath = photoInput.value.trim();
          saveAndNotify((d) => {
            d.hero.title = paneEl.querySelector('#tx-hero-title').value.trim() || 'João & Amanda';
            d.hero.subtitle = paneEl.querySelector('#tx-hero-sub').value.trim();
            d.hero.cta = paneEl.querySelector('#tx-hero-cta').value.trim() || 'Entrar na nossa história';
            d.hero.photoUrl = manualPath || heroPhoto;
            d.hero.photoPosition = posSelect.value;
          }, 'Capa atualizada');
        });
      } else if (activeTextTab === 'interlude') {
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-interlude">Texto poético animado no scroll</label>
            <textarea class="editor-textarea" id="tx-interlude" style="min-height: 150px;">${escapeAttr(data.interlude)}</textarea>
          </div>
          <button class="btn-primary" id="tx-save-interlude" type="button">Guardar texto</button>
        `;

        paneEl.querySelector('#tx-save-interlude').addEventListener('click', () => {
          saveAndNotify((d) => {
            d.interlude = paneEl.querySelector('#tx-interlude').value.trim();
          }, 'Texto do scroll atualizado');
        });
      } else if (activeTextTab === 'reasons') {
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-reasons">Razões da constelação (1 por linha, até 12 estrelas)</label>
            <textarea class="editor-textarea" id="tx-reasons" style="min-height: 190px;">${escapeAttr(data.reasons.join('\n'))}</textarea>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-secret-title">Título ao acender todas</label>
            <input class="editor-input" id="tx-secret-title" type="text" value="${escapeAttr(data.constellationSecret.title)}">
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-secret-body">Mensagem secreta final</label>
            <textarea class="editor-textarea" id="tx-secret-body">${escapeAttr(data.constellationSecret.body)}</textarea>
          </div>
          <button class="btn-primary" id="tx-save-reasons" type="button">Guardar constelação</button>
        `;

        paneEl.querySelector('#tx-save-reasons').addEventListener('click', () => {
          const lines = paneEl
            .querySelector('#tx-reasons')
            .value.split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 12);

          saveAndNotify((d) => {
            if (lines.length > 0) d.reasons = lines;
            d.constellationSecret.title = paneEl.querySelector('#tx-secret-title').value.trim();
            d.constellationSecret.body = paneEl.querySelector('#tx-secret-body').value.trim();
          }, 'Constelação atualizada');
        });
      } else {
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-greeting">Saudação</label>
            <input class="editor-input" id="tx-letter-greeting" type="text" value="${escapeAttr(data.letter.greeting)}">
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-body">Parágrafos (separa cada parágrafo com uma linha em branco)</label>
            <textarea class="editor-textarea" id="tx-letter-body" style="min-height: 190px;">${escapeAttr(data.letter.paragraphs.join('\n\n'))}</textarea>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-sig">Assinatura</label>
            <input class="editor-input" id="tx-letter-sig" type="text" value="${escapeAttr(data.letter.signature)}">
          </div>
          <button class="btn-primary" id="tx-save-letter" type="button">Guardar carta</button>
        `;

        paneEl.querySelector('#tx-save-letter').addEventListener('click', () => {
          const paragraphs = paneEl
            .querySelector('#tx-letter-body')
            .value.split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);

          saveAndNotify((d) => {
            d.letter.greeting = paneEl.querySelector('#tx-letter-greeting').value.trim();
            if (paragraphs.length > 0) d.letter.paragraphs = paragraphs;
            d.letter.signature = paneEl.querySelector('#tx-letter-sig').value.trim();
          }, 'Carta atualizada');
        });
      }

      paneEl.style.animation = 'none';
      void paneEl.offsetWidth;
      paneEl.style.animation = '';
    }

    subtabsEl.querySelectorAll('.editor-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeTextTab) return;
        activeTextTab = btn.dataset.tab;
        subtabsEl.style.setProperty('--subtab-index', btn.dataset.index);
        subtabsEl.querySelectorAll('.editor-subtab').forEach((item) => {
          const isCurrent = item === btn;
          item.classList.toggle('is-active', isCurrent);
          item.setAttribute('aria-selected', String(isCurrent));
        });
        renderActiveTextPane();
      });
    });

    renderActiveTextPane();
  }

  // 4. Códigos de acesso, música, abertura e cofre secreto
  function renderSettingsEditor() {
    const data = getData();
    sheetTitle.textContent = 'Códigos, música e cofre';

    sheetBody.innerHTML = `
      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="st-code-normal">Código normal (4 dígitos)</label>
          <input class="editor-input" id="st-code-normal" type="tel" inputmode="numeric" maxlength="4" value="${escapeAttr(data.access.normalCode)}">
        </div>
        <div class="editor-field">
          <label class="editor-label" for="st-code-edit">Código edição (4 dígitos)</label>
          <input class="editor-input" id="st-code-edit" type="tel" inputmode="numeric" maxlength="4" value="${escapeAttr(data.access.editCode)}">
        </div>
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-audio-src">Caminho da música</label>
        <input class="editor-input" id="st-audio-src" type="text" value="${escapeAttr(data.audio.src)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-audio-start">Começar música no segundo</label>
        <input class="editor-input" id="st-audio-start" type="number" min="0" value="${escapeAttr(data.audio.startTimeSeconds || 0)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-gate-1">Pergunta 1 (abertura normal)</label>
        <input class="editor-input" id="st-gate-1" type="text" value="${escapeAttr(data.gate.step1Title)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-gate-2">Pergunta 2 (confirmação irónica)</label>
        <input class="editor-input" id="st-gate-2" type="text" value="${escapeAttr(data.gate.step2Title)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-vault-code">Código do cofre secreto (rodapé)</label>
        <input class="editor-input" id="st-vault-code" type="tel" inputmode="numeric" maxlength="4" value="${escapeAttr(data.vault.code)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-vault-title">Título do vale surpresa</label>
        <input class="editor-input" id="st-vault-title" type="text" value="${escapeAttr(data.vault.rewardTitle)}">
      </div>

      <div class="editor-field">
        <label class="editor-label" for="st-vault-body">Texto do vale surpresa</label>
        <textarea class="editor-textarea" id="st-vault-body">${escapeAttr(data.vault.rewardBody)}</textarea>
      </div>

      <button class="btn-primary" id="st-save" type="button">Guardar definições</button>
    `;

    animateSheetBody();

    sheetBody.querySelector('#st-save').addEventListener('click', () => {
      const normalCode = sheetBody.querySelector('#st-code-normal').value.replace(/\D/g, '').slice(0, 4);
      const editCode = sheetBody.querySelector('#st-code-edit').value.replace(/\D/g, '').slice(0, 4);

      if (normalCode.length !== 4 || editCode.length !== 4) {
        showToast('Os códigos de acesso têm de ter 4 dígitos');
        return;
      }
      if (normalCode === editCode) {
        showToast('Os dois códigos têm de ser diferentes');
        return;
      }

      saveAndNotify((d) => {
        d.access.normalCode = normalCode;
        d.access.editCode = editCode;
        d.audio.src = sheetBody.querySelector('#st-audio-src').value.trim() || 'assets/audio/musica.mp3';
        d.audio.startTimeSeconds = Math.max(0, Number(sheetBody.querySelector('#st-audio-start').value) || 0);
        d.gate.step1Title = sheetBody.querySelector('#st-gate-1').value.trim() || 'Amanda, amas-me?';
        d.gate.step2Title = sheetBody.querySelector('#st-gate-2').value.trim() || 'Tens mesmo a certeza que me amas?';
        d.vault.code = sheetBody.querySelector('#st-vault-code').value.replace(/\D/g, '').slice(0, 4) || '3110';
        d.vault.rewardTitle = sheetBody.querySelector('#st-vault-title').value.trim();
        d.vault.rewardBody = sheetBody.querySelector('#st-vault-body').value.trim();
      }, 'Definições guardadas');
    });
  }

  // 5. Exportar js/data.js pronto para substituir no GitHub
  function renderExportSheet() {
    sheetTitle.textContent = 'Publicar alterações';
    const overflowNotice = isDraftStorageOverflow()
      ? `<p class="editor-note" style="color: var(--danger);">
           O rascunho atual ultrapassou o limite de armazenamento local do navegador (devido ao tamanho das fotos). Descarrega já o <strong>data.js</strong> antes de fechar ou recarregar a página.
         </p>`
      : '';

    sheetBody.innerHTML = `
      ${overflowNotice}
      <p class="editor-note">
        As alterações ficam guardadas automaticamente neste telemóvel como rascunho.
        Para que a Amanda veja tudo publicado, descarrega o ficheiro <strong>data.js</strong> e substitui <code>js/data.js</code> no teu repositório GitHub.
      </p>

      <button class="btn-primary" id="ex-download" type="button">Descarregar js/data.js</button>
      <button class="btn-ghost" id="ex-copy" type="button">Copiar código de data.js</button>
      <button class="btn-ghost" id="ex-lock" type="button">Voltar ao ecrã de código</button>
      <button class="btn-danger" id="ex-reset" type="button">Descartar rascunho local</button>
    `;

    animateSheetBody();

    sheetBody.querySelector('#ex-download').addEventListener('click', () => {
      const content = serializeDataJs();
      const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data.js';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Ficheiro data.js descarregado');
    });

    sheetBody.querySelector('#ex-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(serializeDataJs());
        showToast('Código copiado para a área de transferência');
      } catch {
        showToast('Não foi possível copiar automaticamente');
      }
    });

    sheetBody.querySelector('#ex-lock').addEventListener('click', () => {
      window.location.reload();
    });

    sheetBody.querySelector('#ex-reset').addEventListener('click', () => {
      if (!window.confirm('Queres repor os textos e painéis originais do ficheiro data.js?')) return;
      resetDraft();
      showToast('Rascunho local limpo');
    });
  }
}
