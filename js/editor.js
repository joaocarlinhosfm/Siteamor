import {
  getData,
  updateData,
  resetDraft,
  serializeDataJs,
  isDraftStorageOverflow,
  getDraftSizeKB
} from './store.js';
import { getChapterPhotos } from './timeline.js';
import { PORTUGAL_PRESETS, renderPortugalBaseMarkup } from './places.js';
import { getNormalizedVouchers } from './letter.js';
import { escapeHtml as escapeAttr, safeCssUrl } from './utils.js';

const GRADIENT_PRESETS = [
  { label: 'Pôr do sol quente', value: 'linear-gradient(140deg, #3A2520 0%, #171B2A 100%)' },
  { label: 'Noite violeta', value: 'linear-gradient(140deg, #272238 0%, #101522 100%)' },
  { label: 'Luz de velas', value: 'linear-gradient(140deg, #3B281B 0%, #131624 100%)' },
  { label: 'Girassol dourado', value: 'linear-gradient(140deg, #3D3118 0%, #121824 100%)' },
  { label: 'Oceano profundo', value: 'linear-gradient(140deg, #1E2E36 0%, #101520 100%)' },
  { label: 'Bosque calmo', value: 'linear-gradient(140deg, #213026 0%, #10161D 100%)' },
  { label: 'Âmbar escuro', value: 'linear-gradient(140deg, #2E261C 0%, #111520 100%)' }
];

const HERO_FALLBACK_BG = 'radial-gradient(circle at 50% 35%, #1A2236 0%, #07090E 78%)';

const STORY_TABS = [
  { id: 'chapters', label: 'Capítulos' },
  { id: 'places', label: 'Mapa' },
  { id: 'dreams', label: 'Sonhos' },
  { id: 'sky', label: 'Céu Real' }
];

const SURPRISES_TABS = [
  { id: 'scratch', label: 'Raspadinhas' },
  { id: 'capsules', label: 'Cápsulas' },
  { id: 'daily', label: 'Bilhetes' },
  { id: 'vouchers', label: 'Vales' }
];

const TEXT_TABS = [
  { id: 'hero', label: 'Capa' },
  { id: 'interlude', label: 'Coração' },
  { id: 'reasons', label: 'Wrapped' },
  { id: 'letter', label: 'Carta' }
];

const EXPORT_TABS = [
  { id: 'publish', label: 'Publicar' },
  { id: 'access', label: 'Acesso & WhatsApp' }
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

function readAudioFileAsDataUrl(file, maxBytes = 2_400_000) {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error('Ficheiro demasiado grande. Usa um áudio curto ou coloca em assets/audio/.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler o ficheiro de áudio.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export function initEditor({ timeline, places, dreams, capsules, scratch }) {
  const root = document.getElementById('editor-root');
  if (!root) return;

  document.body.classList.add('is-edit-mode');
  root.hidden = false;

  const inlineAddPanel = document.getElementById('inline-add-panel');
  const inlineAddPlace = document.getElementById('inline-add-place');
  const inlineAddDream = document.getElementById('inline-add-dream');
  const inlineAddCapsule = document.getElementById('inline-add-capsule');
  const inlineAddScratch = document.getElementById('inline-add-scratch');

  [inlineAddPanel, inlineAddPlace, inlineAddDream, inlineAddCapsule, inlineAddScratch].forEach((btn) => {
    if (btn) btn.hidden = false;
  });

  let activeSheet = null;
  let activeStoryTab = 'chapters';
  let activeSurpriseTab = 'scratch';
  let activeTextTab = 'hero';
  let activeExportTab = 'publish';

  let editingItemId = null;
  let toastTimer = null;
  let activeRecorder = null;
  let activeStream = null;

  root.innerHTML = `
    <nav class="editor-dock" id="editor-dock" aria-label="Barra de edição">
      <button class="editor-dock-btn" type="button" data-sheet="story">História</button>
      <button class="editor-dock-btn" type="button" data-sheet="surprises">Surpresas</button>
      <button class="editor-dock-btn" type="button" data-sheet="texts">Textos</button>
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

  function stopAnyRecording() {
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      try {
        activeRecorder.stop();
      } catch {
        // Ignora
      }
    }
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
    activeRecorder = null;
  }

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

  function getDockCategory(sheet) {
    if (['story', 'panel-form', 'place-form', 'dream-form'].includes(sheet)) return 'story';
    if (['surprises', 'scratch-form', 'capsule-form', 'voucher-form'].includes(sheet)) return 'surprises';
    return sheet;
  }

  function syncDockActive() {
    const category = getDockCategory(activeSheet);
    dock.querySelectorAll('.editor-dock-btn').forEach((btn) => {
      const target = btn.dataset.sheet;
      btn.classList.toggle('is-active', target === category && !btn.classList.contains('is-accent'));
    });
  }

  function openSheet(name, options = {}) {
    stopAnyRecording();
    activeSheet = name;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    syncDockActive();
    renderSheet(options);
    sheetBody.scrollTop = 0;
  }

  function closeSheet() {
    stopAnyRecording();
    activeSheet = null;
    editingItemId = null;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    syncDockActive();
  }

  function openStoryForm(formSheet, itemId = null, tab = null) {
    if (tab) activeStoryTab = tab;
    editingItemId = itemId;
    openSheet(formSheet);
  }

  function openSurpriseForm(formSheet, itemId = null, tab = null) {
    if (tab) activeSurpriseTab = tab;
    editingItemId = itemId;
    openSheet(formSheet);
  }

  if (timeline) timeline.setEditHandler((id) => openStoryForm('panel-form', id, 'chapters'));
  if (places) places.setEditHandler((id) => openStoryForm('place-form', id, 'places'));
  if (dreams) dreams.setEditHandler((id) => openStoryForm('dream-form', id, 'dreams'));
  if (capsules) capsules.setEditHandler((id) => openSurpriseForm('capsule-form', id, 'capsules'));
  if (scratch) scratch.setEditHandler((id) => openSurpriseForm('scratch-form', id, 'scratch'));

  if (inlineAddPanel) inlineAddPanel.addEventListener('click', () => openStoryForm('panel-form', null, 'chapters'));
  if (inlineAddPlace) inlineAddPlace.addEventListener('click', () => openStoryForm('place-form', null, 'places'));
  if (inlineAddDream) inlineAddDream.addEventListener('click', () => openStoryForm('dream-form', null, 'dreams'));
  if (inlineAddCapsule) inlineAddCapsule.addEventListener('click', () => openSurpriseForm('capsule-form', null, 'capsules'));
  if (inlineAddScratch) inlineAddScratch.addEventListener('click', () => openSurpriseForm('scratch-form', null, 'scratch'));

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

  function renderSubtabsMarkup(tabs, currentId) {
    const activeIdx = Math.max(0, tabs.findIndex((t) => t.id === currentId));
    return `
      <div class="editor-subtabs ${tabs.length === 2 ? 'is-two' : ''}" id="ed-subtabs" role="tablist" style="--subtab-index: ${activeIdx};">
        <span class="editor-subtabs-indicator" aria-hidden="true"></span>
        ${tabs
          .map(
            (t, i) => `
              <button class="editor-subtab ${t.id === currentId ? 'is-active' : ''}" type="button" role="tab" aria-selected="${t.id === currentId}" data-tab="${t.id}" data-index="${i}">${t.label}</button>
            `
          )
          .join('')}
      </div>
    `;
  }

  function wireReorderButtons(container, getList, setMovedCallback) {
    container.querySelectorAll('[data-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveUp);
        if (idx <= 0) return;
        const list = getList(getData());
        const movedId = list[idx].id;
        const nudgedId = list[idx - 1].id;
        saveAndNotify((d) => {
          const targetList = getList(d);
          const [item] = targetList.splice(idx, 1);
          targetList.splice(idx - 1, 0, item);
        });
        setMovedCallback({ movedId, moveDir: 'up', nudgedId });
      });
    });

    container.querySelectorAll('[data-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveDown);
        const list = getList(getData());
        if (idx >= list.length - 1) return;
        const movedId = list[idx].id;
        const nudgedId = list[idx + 1].id;
        saveAndNotify((d) => {
          const targetList = getList(d);
          const [item] = targetList.splice(idx, 1);
          targetList.splice(idx + 1, 0, item);
        });
        setMovedCallback({ movedId, moveDir: 'down', nudgedId });
      });
    });
  }

  function renderSheet(options = {}) {
    if (activeSheet === 'story') renderStorySheet(options);
    else if (activeSheet === 'panel-form') renderPanelForm();
    else if (activeSheet === 'place-form') renderPlaceForm();
    else if (activeSheet === 'dream-form') renderDreamForm();
    else if (activeSheet === 'surprises') renderSurprisesSheet(options);
    else if (activeSheet === 'scratch-form') renderScratchForm();
    else if (activeSheet === 'capsule-form') renderCapsuleForm();
    else if (activeSheet === 'voucher-form') renderVoucherForm();
    else if (activeSheet === 'texts') renderTextsEditor();
    else if (activeSheet === 'export') renderExportSheet();
  }

  // ===========================================================================
  // 1. HISTÓRIA (Capítulos · Mapa · Sonhos · Céu Real)
  // ===========================================================================
  function renderStorySheet(animOpts = {}) {
    sheetTitle.textContent = 'Editar história';
    sheetBody.innerHTML = `
      ${renderSubtabsMarkup(STORY_TABS, activeStoryTab)}
      <div class="editor-texts-pane" id="ed-story-pane"></div>
    `;

    const subtabsEl = sheetBody.querySelector('#ed-subtabs');
    const paneEl = sheetBody.querySelector('#ed-story-pane');

    function renderActiveStoryPane(opts = {}) {
      const data = getData();
      const { movedId = null, moveDir = null, nudgedId = null, addedId = null } = opts;
      const isReorder = Boolean(movedId);

      function itemStateClass(id) {
        if (movedId && id === movedId) return moveDir === 'up' ? 'is-moved-up' : 'is-moved-down';
        if (nudgedId && id === nudgedId) return moveDir === 'up' ? 'is-nudged-down' : 'is-nudged-up';
        if (addedId && id === addedId) return 'is-newly-added';
        return !isReorder && !addedId ? 'is-entering' : '';
      }

      if (activeStoryTab === 'chapters') {
        const chapters = data.chapters || [];
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-panel" type="button">+ Novo capítulo</button>
          <p class="editor-note">Toca num capítulo para gerir textos e a galeria Polaroid de fotografias.</p>
          <div class="editor-panel-list">
            ${chapters
              .map((ch, idx) => {
                const photosCount = getChapterPhotos(ch).length;
                const photoMeta = photosCount > 0 ? ` · ${photosCount} ${photosCount === 1 ? 'foto' : 'fotos'}` : '';
                return `
                  <div class="editor-panel-item ${itemStateClass(ch.id)}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-panel-info" type="button" data-edit-item="${escapeAttr(ch.id)}">
                      <span class="editor-panel-name">${escapeAttr(ch.title || 'Sem título')}</span>
                      <span class="editor-panel-meta">${escapeAttr(([ch.date, ch.location].filter(Boolean).join(' · ') || 'Sem data') + photoMeta)}</span>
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
        paneEl.querySelector('#ed-new-panel').addEventListener('click', () => openStoryForm('panel-form', null, 'chapters'));
        paneEl.querySelectorAll('[data-edit-item]').forEach((b) =>
          b.addEventListener('click', () => openStoryForm('panel-form', b.dataset.editItem, 'chapters'))
        );
        wireReorderButtons(paneEl, (d) => d.chapters, renderActiveStoryPane);
      } else if (activeStoryTab === 'places') {
        const placesList = data.places || [];
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-place" type="button">+ Novo lugar no mapa</button>
          <p class="editor-note">Marca os sítios especiais em Portugal onde já foram felizes.</p>
          <div class="editor-panel-list">
            ${placesList
              .map(
                (pl, idx) => `
                  <div class="editor-panel-item ${itemStateClass(pl.id)}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-panel-info" type="button" data-edit-item="${escapeAttr(pl.id)}">
                      <span class="editor-panel-name">${escapeAttr(pl.name || 'Sem nome')}</span>
                      <span class="editor-panel-meta">${escapeAttr(pl.date || 'Sem data')}</span>
                    </button>
                    <div class="editor-panel-controls">
                      <button class="editor-icon-btn" type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
                      <button class="editor-icon-btn" type="button" data-move-down="${idx}" ${idx === placesList.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
        paneEl.querySelector('#ed-new-place').addEventListener('click', () => openStoryForm('place-form', null, 'places'));
        paneEl.querySelectorAll('[data-edit-item]').forEach((b) =>
          b.addEventListener('click', () => openStoryForm('place-form', b.dataset.editItem, 'places'))
        );
        wireReorderButtons(paneEl, (d) => d.places, renderActiveStoryPane);
      } else if (activeStoryTab === 'dreams') {
        const dreamsList = data.dreams || [];
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-dream" type="button">+ Novo sonho a dois</button>
          <p class="editor-note">Toca no visto para alternar rápido entre "Prometido" e "Já vivemos".</p>
          <div class="editor-panel-list">
            ${dreamsList
              .map(
                (dr, idx) => `
                  <div class="editor-panel-item ${itemStateClass(dr.id)}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-icon-btn ${dr.done ? 'is-checked' : ''}" type="button" data-toggle-dream="${escapeAttr(dr.id)}" aria-label="Alternar estado cumprido">✓</button>
                    <button class="editor-panel-info" type="button" data-edit-item="${escapeAttr(dr.id)}">
                      <span class="editor-panel-name">${escapeAttr(dr.title || 'Sem título')}</span>
                      <span class="editor-panel-meta">${dr.done ? 'Já vivemos' : 'Prometido'}${dr.note ? ` · ${escapeAttr(dr.note)}` : ''}</span>
                    </button>
                    <div class="editor-panel-controls">
                      <button class="editor-icon-btn" type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
                      <button class="editor-icon-btn" type="button" data-move-down="${idx}" ${idx === dreamsList.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
        paneEl.querySelector('#ed-new-dream').addEventListener('click', () => openStoryForm('dream-form', null, 'dreams'));
        paneEl.querySelectorAll('[data-edit-item]').forEach((b) =>
          b.addEventListener('click', () => openStoryForm('dream-form', b.dataset.editItem, 'dreams'))
        );
        paneEl.querySelectorAll('[data-toggle-dream]').forEach((btn) => {
          btn.addEventListener('click', () => {
            saveAndNotify((d) => {
              const target = (d.dreams || []).find((x) => x.id === btn.dataset.toggleDream);
              if (target) target.done = !target.done;
            }, 'Estado do sonho atualizado');
            renderActiveStoryPane();
          });
        });
        wireReorderButtons(paneEl, (d) => d.dreams, renderActiveStoryPane);
      } else {
        const moments = data.nightSky?.moments || [];
        paneEl.innerHTML = `
          <p class="editor-note">Personaliza as duas noites astronómicas reais (o mapa estelar e a fase da Lua recalculam automaticamente pela data e hora).</p>
          ${moments
            .map(
              (m, i) => `
                <div class="editor-voice-box">
                  <p class="editor-label">Noite ${i + 1}</p>
                  <div class="editor-row">
                    <div class="editor-field">
                      <label class="editor-label" for="sky-label-${i}">Botão</label>
                      <input class="editor-input" id="sky-label-${i}" type="text" value="${escapeAttr(m.label)}">
                    </div>
                    <div class="editor-field">
                      <label class="editor-label" for="sky-date-${i}">Data e hora</label>
                      <input class="editor-input" id="sky-date-${i}" type="datetime-local" value="${escapeAttr(String(m.isoDate || '').slice(0, 16))}">
                    </div>
                  </div>
                  <div class="editor-field">
                    <label class="editor-label" for="sky-title-${i}">Título</label>
                    <input class="editor-input" id="sky-title-${i}" type="text" value="${escapeAttr(m.title)}">
                  </div>
                  <div class="editor-field">
                    <label class="editor-label" for="sky-cap-${i}">Legenda emocional</label>
                    <textarea class="editor-textarea" id="sky-cap-${i}">${escapeAttr(m.caption)}</textarea>
                  </div>
                </div>
              `
            )
            .join('')}
          <button class="btn-primary" id="sky-save" type="button">Guardar céu astronómico</button>
        `;

        paneEl.querySelector('#sky-save').addEventListener('click', () => {
          saveAndNotify((d) => {
            (d.nightSky?.moments || []).forEach((m, i) => {
              m.label = paneEl.querySelector(`#sky-label-${i}`).value.trim() || m.label;
              const rawDt = paneEl.querySelector(`#sky-date-${i}`).value.trim();
              if (rawDt) m.isoDate = rawDt.length === 16 ? `${rawDt}:00` : rawDt;
              m.title = paneEl.querySelector(`#sky-title-${i}`).value.trim() || m.title;
              m.caption = paneEl.querySelector(`#sky-cap-${i}`).value.trim();
            });
          }, 'Céu astronómico atualizado');
        });
      }
    }

    subtabsEl.querySelectorAll('.editor-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeStoryTab) return;
        activeStoryTab = btn.dataset.tab;
        subtabsEl.style.setProperty('--subtab-index', btn.dataset.index);
        subtabsEl.querySelectorAll('.editor-subtab').forEach((item) => {
          const isCurrent = item === btn;
          item.classList.toggle('is-active', isCurrent);
          item.setAttribute('aria-selected', String(isCurrent));
        });
        renderActiveStoryPane();
      });
    });

    renderActiveStoryPane(animOpts);
  }

  // ===========================================================================
  // 2. SURPRESAS (Raspadinhas · Cápsulas · Bilhetes Diários · Vales do Cofre)
  // ===========================================================================
  function renderSurprisesSheet(animOpts = {}) {
    sheetTitle.textContent = 'Editar surpresas';
    sheetBody.innerHTML = `
      ${renderSubtabsMarkup(SURPRISES_TABS, activeSurpriseTab)}
      <div class="editor-texts-pane" id="ed-surprises-pane"></div>
    `;

    const subtabsEl = sheetBody.querySelector('#ed-subtabs');
    const paneEl = sheetBody.querySelector('#ed-surprises-pane');

    function renderActiveSurprisePane(opts = {}) {
      const data = getData();
      const { movedId = null, moveDir = null, nudgedId = null, addedId = null } = opts;
      const isReorder = Boolean(movedId);

      function itemStateClass(id) {
        if (movedId && id === movedId) return moveDir === 'up' ? 'is-moved-up' : 'is-moved-down';
        if (nudgedId && id === nudgedId) return moveDir === 'up' ? 'is-nudged-down' : 'is-nudged-up';
        if (addedId && id === addedId) return 'is-newly-added';
        return !isReorder && !addedId ? 'is-entering' : '';
      }

      if (activeSurpriseTab === 'scratch') {
        const scratchList = data.scratchCards || [];
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-scratch" type="button">+ Nova raspadinha dourada</button>
          <p class="editor-note">Encontros escondidos debaixo da película dourada para a Amanda raspar com o dedo.</p>
          <div class="editor-panel-list">
            ${scratchList
              .map(
                (sc, idx) => `
                  <div class="editor-panel-item ${itemStateClass(sc.id)}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-panel-info" type="button" data-edit-item="${escapeAttr(sc.id)}">
                      <span class="editor-panel-name">${escapeAttr(sc.title || 'Sem título')}</span>
                      <span class="editor-panel-meta">${escapeAttr(sc.category || 'Encontro')}</span>
                    </button>
                    <div class="editor-panel-controls">
                      <button class="editor-icon-btn" type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
                      <button class="editor-icon-btn" type="button" data-move-down="${idx}" ${idx === scratchList.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
        paneEl.querySelector('#ed-new-scratch').addEventListener('click', () => openSurpriseForm('scratch-form', null, 'scratch'));
        paneEl.querySelectorAll('[data-edit-item]').forEach((b) =>
          b.addEventListener('click', () => openSurpriseForm('scratch-form', b.dataset.editItem, 'scratch'))
        );
        wireReorderButtons(paneEl, (d) => d.scratchCards, renderActiveSurprisePane);
      } else if (activeSurpriseTab === 'capsules') {
        const capsulesList = data.capsules || [];
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-capsule" type="button">+ Nova carta ou cápsula</button>
          <p class="editor-note">Cartas "Abre quando..." sempre abertas ou cápsulas bloqueadas até uma data.</p>
          <div class="editor-panel-list">
            ${capsulesList
              .map(
                (cap, idx) => `
                  <div class="editor-panel-item ${itemStateClass(cap.id)}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-panel-info" type="button" data-edit-item="${escapeAttr(cap.id)}">
                      <span class="editor-panel-name">${escapeAttr(cap.label || 'Sem título')}</span>
                      <span class="editor-panel-meta">${cap.type === 'date' && cap.unlockDate ? `Abre a ${escapeAttr(cap.unlockDate)}` : 'Sempre disponível (Abre quando...)'}</span>
                    </button>
                    <div class="editor-panel-controls">
                      <button class="editor-icon-btn" type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
                      <button class="editor-icon-btn" type="button" data-move-down="${idx}" ${idx === capsulesList.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
        paneEl.querySelector('#ed-new-capsule').addEventListener('click', () => openSurpriseForm('capsule-form', null, 'capsules'));
        paneEl.querySelectorAll('[data-edit-item]').forEach((b) =>
          b.addEventListener('click', () => openSurpriseForm('capsule-form', b.dataset.editItem, 'capsules'))
        );
        wireReorderButtons(paneEl, (d) => d.capsules, renderActiveSurprisePane);
      } else if (activeSurpriseTab === 'daily') {
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="ed-daily-notes">Frasco de bilhetes diários (1 bilhete por linha)</label>
            <textarea class="editor-textarea" id="ed-daily-notes" style="min-height: 220px;">${escapeAttr((data.dailyNotes || []).join('\n'))}</textarea>
          </div>
          <p class="editor-note">O site mostra automaticamente um bilhete diferente a cada dia e permite-lhe tirar outro bilhete quando quiser.</p>
          <button class="btn-primary" id="ed-save-daily" type="button">Guardar bilhetes diários</button>
        `;
        paneEl.querySelector('#ed-save-daily').addEventListener('click', () => {
          const lines = paneEl
            .querySelector('#ed-daily-notes')
            .value.split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          saveAndNotify((d) => {
            if (lines.length > 0) d.dailyNotes = lines;
          }, 'Bilhetes diários atualizados');
        });
      } else {
        const vouchers = getNormalizedVouchers(data.vault);
        paneEl.innerHTML = `
          <button class="btn-primary" id="ed-new-voucher" type="button">+ Novo vale secreto</button>
          <p class="editor-note">Cada código de 4 dígitos desbloqueia um Vale Surpresa dourado no cofre do rodapé.</p>
          <div class="editor-panel-list">
            ${vouchers
              .map(
                (v, idx) => `
                  <div class="editor-panel-item ${addedId === v.id ? 'is-newly-added' : 'is-entering'}" style="--item-index: ${Math.min(idx, 8)};">
                    <button class="editor-panel-info" type="button" data-edit-voucher="${escapeAttr(v.id)}">
                      <span class="editor-panel-name">${escapeAttr(v.title || 'Vale sem título')}</span>
                      <span class="editor-panel-meta">Código: ${escapeAttr(v.code)} · ${escapeAttr(v.hint || 'Sem dica')}</span>
                    </button>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
        paneEl.querySelector('#ed-new-voucher').addEventListener('click', () => openSurpriseForm('voucher-form', null, 'vouchers'));
        paneEl.querySelectorAll('[data-edit-voucher]').forEach((btn) =>
          btn.addEventListener('click', () => openSurpriseForm('voucher-form', btn.dataset.editVoucher, 'vouchers'))
        );
      }
    }

    subtabsEl.querySelectorAll('.editor-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeSurpriseTab) return;
        activeSurpriseTab = btn.dataset.tab;
        subtabsEl.style.setProperty('--subtab-index', btn.dataset.index);
        subtabsEl.querySelectorAll('.editor-subtab').forEach((item) => {
          const isCurrent = item === btn;
          item.classList.toggle('is-active', isCurrent);
          item.setAttribute('aria-selected', String(isCurrent));
        });
        renderActiveSurprisePane();
      });
    });

    renderActiveSurprisePane(animOpts);
  }

  // ---------------------------------------------------------------------------
  // Formulários individuais (Capítulo, Lugar, Sonho, Raspadinha, Cápsula, Vale)
  // ---------------------------------------------------------------------------
  function renderPanelForm() {
    const { chapters = [] } = getData();
    const existing = editingItemId ? chapters.find((c) => c.id === editingItemId) : null;
    const isNew = !existing;

    const draft = existing
      ? { ...existing, photos: getChapterPhotos(existing).map((p) => ({ ...p })) }
      : {
          id: `painel-${Date.now()}`,
          date: '',
          location: '',
          title: '',
          excerpt: '',
          body: '',
          photos: [],
          gradient: GRADIENT_PRESETS[0].value
        };

    sheetTitle.textContent = isNew ? 'Novo capítulo' : 'Editar capítulo';
    const draftPhotos = draft.photos;

    sheetBody.innerHTML = `
      <div class="editor-photo-preview" id="pf-preview"></div>
      <div class="editor-file-row">
        <label class="btn-ghost" style="flex:1;">
          + Adicionar fotos da galeria
          <input id="pf-files" type="file" accept="image/*" multiple hidden>
        </label>
      </div>
      <div class="editor-url-add-row">
        <input class="editor-input" id="pf-photo-url" type="text" placeholder="Ou caminho: assets/photos/foto1.webp">
        <button class="btn-ghost" id="pf-add-url" type="button">Juntar</button>
      </div>
      <div class="editor-gallery-list" id="pf-gallery-list"></div>

      <div class="editor-field">
        <label class="editor-label" for="pf-gradient">Fundo quando não tem fotos</label>
        <select class="editor-select" id="pf-gradient">
          ${GRADIENT_PRESETS.map(
            (g) => `<option value="${escapeAttr(g.value)}" ${draft.gradient === g.value ? 'selected' : ''}>${g.label}</option>`
          ).join('')}
        </select>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="pf-title">Título do capítulo</label>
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
        <input class="editor-input" id="pf-excerpt" type="text" value="${escapeAttr(draft.excerpt)}">
      </div>
      <div class="editor-field">
        <label class="editor-label" for="pf-body">História completa</label>
        <textarea class="editor-textarea" id="pf-body">${escapeAttr(draft.body)}</textarea>
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="pf-back" type="button">Voltar</button>
        <button class="btn-primary" id="pf-save" type="button">${isNew ? 'Adicionar capítulo' : 'Aplicar alterações'}</button>
      </div>
      ${
        !isNew
          ? `<div class="editor-actions">
               <button class="btn-ghost" id="pf-preview-modal" type="button">Ver como a Amanda vê</button>
               <button class="btn-danger" id="pf-delete" type="button">Apagar capítulo</button>
             </div>`
          : ''
      }
    `;

    animateSheetBody();

    const previewEl = sheetBody.querySelector('#pf-preview');
    const filesInput = sheetBody.querySelector('#pf-files');
    const urlInput = sheetBody.querySelector('#pf-photo-url');
    const addUrlBtn = sheetBody.querySelector('#pf-add-url');
    const galleryListEl = sheetBody.querySelector('#pf-gallery-list');
    const gradSelect = sheetBody.querySelector('#pf-gradient');

    function syncCoverPreview(flash = false) {
      const cover = draftPhotos[0];
      if (cover) {
        previewEl.style.backgroundImage = safeCssUrl(cover.url);
        previewEl.style.backgroundPosition = cover.position || 'center';
      } else {
        previewEl.style.backgroundImage = gradSelect.value;
      }
      if (flash) {
        previewEl.classList.remove('is-updated');
        void previewEl.offsetWidth;
        previewEl.classList.add('is-updated');
      }
    }

    function renderPhotosManager() {
      syncCoverPreview(false);
      if (draftPhotos.length === 0) {
        galleryListEl.innerHTML = `<p class="editor-note">Ainda sem fotografias neste capítulo.</p>`;
        return;
      }
      galleryListEl.innerHTML = draftPhotos
        .map((p, idx) => {
          const thumbStyle = `background-image: ${escapeAttr(safeCssUrl(p.url))}; background-position: ${escapeAttr(p.position || 'center')};`;
          return `
            <div class="editor-photo-row">
              <div class="editor-photo-thumb" style="${thumbStyle}"></div>
              <div class="editor-photo-fields">
                <input class="editor-input editor-input-sm" type="text" data-photo-caption="${idx}" placeholder="Legenda da Polaroid (opcional)" value="${escapeAttr(p.caption || '')}">
                <div class="editor-photo-subrow">
                  <select class="editor-select editor-select-sm" data-photo-pos="${idx}">
                    <option value="top" ${p.position === 'top' ? 'selected' : ''}>Topo</option>
                    <option value="center" ${!p.position || p.position === 'center' ? 'selected' : ''}>Centro</option>
                    <option value="bottom" ${p.position === 'bottom' ? 'selected' : ''}>Base</option>
                  </select>
                  <button class="editor-icon-btn" type="button" data-photo-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button class="editor-icon-btn" type="button" data-photo-del="${idx}">✕</button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');

      galleryListEl.querySelectorAll('[data-photo-caption]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = Number(inp.dataset.photoCaption);
          if (draftPhotos[i]) draftPhotos[i].caption = inp.value;
        });
      });
      galleryListEl.querySelectorAll('[data-photo-pos]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const i = Number(sel.dataset.photoPos);
          if (draftPhotos[i]) {
            draftPhotos[i].position = sel.value;
            renderPhotosManager();
            if (i === 0) syncCoverPreview(true);
          }
        });
      });
      galleryListEl.querySelectorAll('[data-photo-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.photoUp);
          if (i <= 0) return;
          const [item] = draftPhotos.splice(i, 1);
          draftPhotos.splice(i - 1, 0, item);
          renderPhotosManager();
          syncCoverPreview(true);
        });
      });
      galleryListEl.querySelectorAll('[data-photo-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draftPhotos.splice(Number(btn.dataset.photoDel), 1);
          renderPhotosManager();
          syncCoverPreview(true);
        });
      });
    }

    filesInput.addEventListener('change', async () => {
      const files = Array.from(filesInput.files || []);
      if (!files.length) return;
      try {
        for (const file of files) {
          const compressed = await compressImageFile(file);
          draftPhotos.push({ url: compressed, caption: '', position: 'center' });
        }
        filesInput.value = '';
        renderPhotosManager();
        syncCoverPreview(true);
        showToast(files.length === 1 ? 'Foto adicionada' : `${files.length} fotos adicionadas`);
      } catch {
        showToast('Erro ao carregar fotografia');
      }
    });

    addUrlBtn.addEventListener('click', () => {
      const val = urlInput.value.trim();
      if (!val) return;
      draftPhotos.push({ url: val, caption: '', position: 'center' });
      urlInput.value = '';
      renderPhotosManager();
      syncCoverPreview(true);
    });

    gradSelect.addEventListener('change', () => syncCoverPreview(true));
    renderPhotosManager();

    sheetBody.querySelector('#pf-back').addEventListener('click', () => {
      activeStoryTab = 'chapters';
      openSheet('story');
    });

    sheetBody.querySelector('#pf-save').addEventListener('click', () => {
      const title = sheetBody.querySelector('#pf-title').value.trim() || 'Novo capítulo';
      const cleanedPhotos = draftPhotos.map((p) => ({
        url: p.url,
        caption: String(p.caption || '').trim(),
        position: p.position || 'center'
      }));
      const cover = cleanedPhotos[0];
      const updatedPanel = {
        id: draft.id,
        title,
        date: sheetBody.querySelector('#pf-date').value.trim(),
        location: sheetBody.querySelector('#pf-location').value.trim(),
        excerpt: sheetBody.querySelector('#pf-excerpt').value.trim(),
        body: sheetBody.querySelector('#pf-body').value.trim(),
        photoUrl: cover ? cover.url : '',
        photoPosition: cover ? cover.position : 'center',
        photos: cleanedPhotos,
        gradient: gradSelect.value
      };

      saveAndNotify(
        (d) => {
          if (isNew) d.chapters.push(updatedPanel);
          else {
            const idx = d.chapters.findIndex((c) => c.id === draft.id);
            if (idx >= 0) d.chapters[idx] = updatedPanel;
          }
        },
        isNew ? 'Novo capítulo adicionado' : 'Capítulo atualizado'
      );
      activeStoryTab = 'chapters';
      openSheet('story', isNew ? { addedId: updatedPanel.id } : {});
    });

    const previewModalBtn = sheetBody.querySelector('#pf-preview-modal');
    if (previewModalBtn && timeline) {
      previewModalBtn.addEventListener('click', () => {
        closeSheet();
        window.setTimeout(() => timeline.openChapterById(draft.id), 120);
      });
    }

    const deleteBtn = sheetBody.querySelector('#pf-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Tens a certeza que queres apagar este capítulo?')) return;
        saveAndNotify((d) => {
          d.chapters = d.chapters.filter((c) => c.id !== draft.id);
        }, 'Capítulo removido');
        activeStoryTab = 'chapters';
        openSheet('story');
      });
    }
  }

  function renderPlaceForm() {
    const { places: placesList = [], chapters = [] } = getData();
    const existing = editingItemId ? placesList.find((p) => p.id === editingItemId) : null;
    const isNew = !existing;
    const draft = existing
      ? { ...existing }
      : { id: `lugar-${Date.now()}`, name: '', date: '', x: 98, y: 82, note: '', chapterId: '' };

    sheetTitle.textContent = isNew ? 'Novo lugar no mapa' : 'Editar lugar';
    let pinX = Number(draft.x) || 98;
    let pinY = Number(draft.y) || 82;

    sheetBody.innerHTML = `
      <p class="editor-note">Escolhe uma localidade predefinida ou <strong>toca diretamente no mapa</strong> para colocar o ponto luminoso.</p>
      <div class="editor-map-picker-wrap">
        <svg class="editor-map-picker" id="pl-map-picker" viewBox="0 0 240 460"></svg>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="pl-preset">Atalho rápido de localização em Portugal</label>
        <select class="editor-select" id="pl-preset">
          <option value="">— Escolher região/cidade —</option>
          ${PORTUGAL_PRESETS.map((pr, i) => `<option value="${i}">${escapeAttr(pr.label)}</option>`).join('')}
        </select>
      </div>
      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="pl-name">Nome do lugar</label>
          <input class="editor-input" id="pl-name" type="text" value="${escapeAttr(draft.name)}">
        </div>
        <div class="editor-field">
          <label class="editor-label" for="pl-date">Data / Época</label>
          <input class="editor-input" id="pl-date" type="text" value="${escapeAttr(draft.date)}">
        </div>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="pl-note">Memória deste lugar</label>
        <textarea class="editor-textarea" id="pl-note">${escapeAttr(draft.note)}</textarea>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="pl-chapter">Ligar a um capítulo (opcional)</label>
        <select class="editor-select" id="pl-chapter">
          <option value="">— Sem ligação —</option>
          ${chapters.map((ch) => `<option value="${escapeAttr(ch.id)}" ${draft.chapterId === ch.id ? 'selected' : ''}>${escapeAttr(ch.title)}</option>`).join('')}
        </select>
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="pl-back" type="button">Voltar</button>
        <button class="btn-primary" id="pl-save" type="button">${isNew ? 'Adicionar lugar' : 'Guardar lugar'}</button>
      </div>
      ${!isNew ? `<div class="editor-actions"><button class="btn-danger" id="pl-delete" type="button">Apagar lugar</button></div>` : ''}
    `;

    animateSheetBody();
    const mapPicker = sheetBody.querySelector('#pl-map-picker');
    const presetSelect = sheetBody.querySelector('#pl-preset');
    const nameInput = sheetBody.querySelector('#pl-name');

    function renderPickerPin() {
      mapPicker.innerHTML = `
        ${renderPortugalBaseMarkup()}
        <g class="map-pin is-active">
          <circle class="map-pin-halo" cx="${pinX}" cy="${pinY}" r="11" />
          <circle class="map-pin-core" cx="${pinX}" cy="${pinY}" r="4.5" />
        </g>
      `;
    }

    mapPicker.addEventListener('click', (e) => {
      const rect = mapPicker.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pinX = Math.max(18, Math.min(222, Math.round(((e.clientX - rect.left) / rect.width) * 240)));
      pinY = Math.max(18, Math.min(442, Math.round(((e.clientY - rect.top) / rect.height) * 460)));
      renderPickerPin();
    });

    presetSelect.addEventListener('change', () => {
      if (presetSelect.value === '') return;
      const preset = PORTUGAL_PRESETS[Number(presetSelect.value)];
      if (!preset) return;
      pinX = preset.x;
      pinY = preset.y;
      if (!nameInput.value.trim()) nameInput.value = preset.label;
      renderPickerPin();
    });

    renderPickerPin();

    sheetBody.querySelector('#pl-back').addEventListener('click', () => {
      activeStoryTab = 'places';
      openSheet('story');
    });

    sheetBody.querySelector('#pl-save').addEventListener('click', () => {
      const updatedPlace = {
        id: draft.id,
        name: nameInput.value.trim() || 'Lugar especial',
        date: sheetBody.querySelector('#pl-date').value.trim(),
        x: pinX,
        y: pinY,
        note: sheetBody.querySelector('#pl-note').value.trim(),
        chapterId: sheetBody.querySelector('#pl-chapter').value
      };
      saveAndNotify(
        (d) => {
          if (!Array.isArray(d.places)) d.places = [];
          if (isNew) d.places.push(updatedPlace);
          else {
            const idx = d.places.findIndex((p) => p.id === draft.id);
            if (idx >= 0) d.places[idx] = updatedPlace;
          }
        },
        isNew ? 'Lugar adicionado' : 'Lugar atualizado'
      );
      activeStoryTab = 'places';
      openSheet('story', isNew ? { addedId: updatedPlace.id } : {});
    });

    const deleteBtn = sheetBody.querySelector('#pl-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Queres remover este lugar do mapa?')) return;
        saveAndNotify((d) => {
          d.places = (d.places || []).filter((p) => p.id !== draft.id);
        }, 'Lugar removido');
        activeStoryTab = 'places';
        openSheet('story');
      });
    }
  }

  function renderDreamForm() {
    const { dreams: dreamsList = [] } = getData();
    const existing = editingItemId ? dreamsList.find((d) => d.id === editingItemId) : null;
    const isNew = !existing;
    const draft = existing ? { ...existing } : { id: `sonho-${Date.now()}`, title: '', done: false, note: '' };

    sheetTitle.textContent = isNew ? 'Novo sonho a dois' : 'Editar sonho';
    sheetBody.innerHTML = `
      <div class="editor-field">
        <label class="editor-label" for="dr-title">Sonho ou promessa</label>
        <input class="editor-input" id="dr-title" type="text" value="${escapeAttr(draft.title)}">
      </div>
      <div class="editor-field">
        <label class="editor-label" for="dr-status">Estado</label>
        <select class="editor-select" id="dr-status">
          <option value="pending" ${!draft.done ? 'selected' : ''}>Prometido (ainda vamos viver)</option>
          <option value="done" ${draft.done ? 'selected' : ''}>Já vivemos!</option>
        </select>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="dr-note">Nota pessoal ou data</label>
        <textarea class="editor-textarea" id="dr-note">${escapeAttr(draft.note)}</textarea>
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="dr-back" type="button">Voltar</button>
        <button class="btn-primary" id="dr-save" type="button">${isNew ? 'Adicionar sonho' : 'Guardar sonho'}</button>
      </div>
      ${!isNew ? `<div class="editor-actions"><button class="btn-danger" id="dr-delete" type="button">Apagar sonho</button></div>` : ''}
    `;

    animateSheetBody();
    sheetBody.querySelector('#dr-back').addEventListener('click', () => {
      activeStoryTab = 'dreams';
      openSheet('story');
    });
    sheetBody.querySelector('#dr-save').addEventListener('click', () => {
      const updatedDream = {
        id: draft.id,
        title: sheetBody.querySelector('#dr-title').value.trim() || 'Nova promessa',
        done: sheetBody.querySelector('#dr-status').value === 'done',
        note: sheetBody.querySelector('#dr-note').value.trim()
      };
      saveAndNotify(
        (d) => {
          if (!Array.isArray(d.dreams)) d.dreams = [];
          if (isNew) d.dreams.push(updatedDream);
          else {
            const idx = d.dreams.findIndex((x) => x.id === draft.id);
            if (idx >= 0) d.dreams[idx] = updatedDream;
          }
        },
        isNew ? 'Sonho adicionado' : 'Sonho atualizado'
      );
      activeStoryTab = 'dreams';
      openSheet('story', isNew ? { addedId: updatedDream.id } : {});
    });

    const deleteBtn = sheetBody.querySelector('#dr-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Queres apagar este sonho?')) return;
        saveAndNotify((d) => {
          d.dreams = (d.dreams || []).filter((x) => x.id !== draft.id);
        }, 'Sonho removido');
        activeStoryTab = 'dreams';
        openSheet('story');
      });
    }
  }

  function renderScratchForm() {
    const { scratchCards = [] } = getData();
    const existing = editingItemId ? scratchCards.find((s) => s.id === editingItemId) : null;
    const isNew = !existing;
    const draft = existing
      ? { ...existing }
      : { id: `rasp-${Date.now()}`, category: 'Noite Especial', title: '', detail: '' };

    sheetTitle.textContent = isNew ? 'Nova raspadinha dourada' : 'Editar raspadinha';
    sheetBody.innerHTML = `
      <div class="editor-field">
        <label class="editor-label" for="sc-cat">Categoria</label>
        <input class="editor-input" id="sc-cat" type="text" placeholder="Ex.: Noite Especial / Em Casa / Aventura" value="${escapeAttr(draft.category)}">
      </div>
      <div class="editor-field">
        <label class="editor-label" for="sc-title">Surpresa escondida debaixo do ouro</label>
        <input class="editor-input" id="sc-title" type="text" placeholder="Ex.: Jantar Surpresa às Escuras" value="${escapeAttr(draft.title)}">
      </div>
      <div class="editor-field">
        <label class="editor-label" for="sc-detail">Descrição do plano</label>
        <textarea class="editor-textarea" id="sc-detail">${escapeAttr(draft.detail)}</textarea>
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="sc-back" type="button">Voltar</button>
        <button class="btn-primary" id="sc-save" type="button">${isNew ? 'Adicionar raspadinha' : 'Guardar raspadinha'}</button>
      </div>
      ${!isNew ? `<div class="editor-actions"><button class="btn-danger" id="sc-delete" type="button">Apagar raspadinha</button></div>` : ''}
    `;

    animateSheetBody();
    sheetBody.querySelector('#sc-back').addEventListener('click', () => {
      activeSurpriseTab = 'scratch';
      openSheet('surprises');
    });
    sheetBody.querySelector('#sc-save').addEventListener('click', () => {
      const updated = {
        id: draft.id,
        category: sheetBody.querySelector('#sc-cat').value.trim() || 'Surpresa',
        title: sheetBody.querySelector('#sc-title').value.trim() || 'Encontro Surpresa',
        detail: sheetBody.querySelector('#sc-detail').value.trim()
      };
      saveAndNotify(
        (d) => {
          if (!Array.isArray(d.scratchCards)) d.scratchCards = [];
          if (isNew) d.scratchCards.push(updated);
          else {
            const idx = d.scratchCards.findIndex((s) => s.id === draft.id);
            if (idx >= 0) d.scratchCards[idx] = updated;
          }
        },
        isNew ? 'Raspadinha adicionada' : 'Raspadinha atualizada'
      );
      activeSurpriseTab = 'scratch';
      openSheet('surprises', isNew ? { addedId: updated.id } : {});
    });

    const deleteBtn = sheetBody.querySelector('#sc-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Queres apagar esta raspadinha?')) return;
        saveAndNotify((d) => {
          d.scratchCards = (d.scratchCards || []).filter((s) => s.id !== draft.id);
        }, 'Raspadinha removida');
        activeSurpriseTab = 'scratch';
        openSheet('surprises');
      });
    }
  }

  function renderCapsuleForm() {
    const { capsules: capsulesList = [] } = getData();
    const existing = editingItemId ? capsulesList.find((c) => c.id === editingItemId) : null;
    const isNew = !existing;
    const draft = existing
      ? { ...existing }
      : {
          id: `cap-${Date.now()}`,
          type: 'mood',
          unlockDate: '',
          label: '',
          tag: 'Para qualquer hora',
          greeting: 'Minha Amanda,',
          body: '',
          signature: 'Sempre teu, João'
        };

    sheetTitle.textContent = isNew ? 'Nova carta / cápsula' : 'Editar carta / cápsula';
    sheetBody.innerHTML = `
      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="cp-type">Modo de abertura</label>
          <select class="editor-select" id="cp-type">
            <option value="mood" ${draft.type !== 'date' ? 'selected' : ''}>Abre quando... (sempre aberta)</option>
            <option value="date" ${draft.type === 'date' ? 'selected' : ''}>Cápsula com data de bloqueio</option>
          </select>
        </div>
        <div class="editor-field" id="cp-date-wrap" ${draft.type === 'date' ? '' : 'hidden'}>
          <label class="editor-label" for="cp-date">Desbloqueia no dia</label>
          <input class="editor-input" id="cp-date" type="date" value="${escapeAttr(draft.unlockDate || '')}">
        </div>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="cp-label">Título do envelope</label>
        <input class="editor-input" id="cp-label" type="text" value="${escapeAttr(draft.label)}">
      </div>
      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="cp-tag">Etiqueta</label>
          <input class="editor-input" id="cp-tag" type="text" value="${escapeAttr(draft.tag)}">
        </div>
        <div class="editor-field">
          <label class="editor-label" for="cp-greeting">Saudação</label>
          <input class="editor-input" id="cp-greeting" type="text" value="${escapeAttr(draft.greeting)}">
        </div>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="cp-body">Mensagem (separa parágrafos com linha em branco)</label>
        <textarea class="editor-textarea" id="cp-body" style="min-height: 145px;">${escapeAttr(draft.body)}</textarea>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="cp-sig">Assinatura</label>
        <input class="editor-input" id="cp-sig" type="text" value="${escapeAttr(draft.signature)}">
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="cp-back" type="button">Voltar</button>
        <button class="btn-primary" id="cp-save" type="button">${isNew ? 'Adicionar carta' : 'Guardar carta'}</button>
      </div>
      ${
        !isNew
          ? `<div class="editor-actions">
               <button class="btn-ghost" id="cp-preview" type="button">Testar leitura</button>
               <button class="btn-danger" id="cp-delete" type="button">Apagar carta</button>
             </div>`
          : ''
      }
    `;

    animateSheetBody();
    const typeSelect = sheetBody.querySelector('#cp-type');
    const dateWrap = sheetBody.querySelector('#cp-date-wrap');
    const tagInput = sheetBody.querySelector('#cp-tag');

    typeSelect.addEventListener('change', () => {
      const isDate = typeSelect.value === 'date';
      dateWrap.hidden = !isDate;
      if (isDate && tagInput.value === 'Para qualquer hora') tagInput.value = 'Cápsula do Tempo';
      else if (!isDate && tagInput.value === 'Cápsula do Tempo') tagInput.value = 'Para qualquer hora';
    });

    sheetBody.querySelector('#cp-back').addEventListener('click', () => {
      activeSurpriseTab = 'capsules';
      openSheet('surprises');
    });

    sheetBody.querySelector('#cp-save').addEventListener('click', () => {
      const isDate = typeSelect.value === 'date';
      const unlockDate = isDate ? sheetBody.querySelector('#cp-date').value.trim() : '';
      if (isDate && !unlockDate) {
        showToast('Escolhe a data em que a cápsula deve abrir');
        return;
      }
      const updatedCap = {
        id: draft.id,
        type: isDate ? 'date' : 'mood',
        unlockDate,
        label: sheetBody.querySelector('#cp-label').value.trim() || 'Carta especial',
        tag: tagInput.value.trim() || (isDate ? 'Cápsula do Tempo' : 'Abre quando...'),
        greeting: sheetBody.querySelector('#cp-greeting').value.trim(),
        body: sheetBody.querySelector('#cp-body').value.trim(),
        signature: sheetBody.querySelector('#cp-sig').value.trim()
      };
      saveAndNotify(
        (d) => {
          if (!Array.isArray(d.capsules)) d.capsules = [];
          if (isNew) d.capsules.push(updatedCap);
          else {
            const idx = d.capsules.findIndex((c) => c.id === draft.id);
            if (idx >= 0) d.capsules[idx] = updatedCap;
          }
        },
        isNew ? 'Carta adicionada' : 'Carta atualizada'
      );
      activeSurpriseTab = 'capsules';
      openSheet('surprises', isNew ? { addedId: updatedCap.id } : {});
    });

    const previewBtn = sheetBody.querySelector('#cp-preview');
    if (previewBtn && capsules) {
      previewBtn.addEventListener('click', () => {
        closeSheet();
        window.setTimeout(() => capsules.openCapsuleById(draft.id, { forcePreview: true }), 120);
      });
    }

    const deleteBtn = sheetBody.querySelector('#cp-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Queres apagar esta carta?')) return;
        saveAndNotify((d) => {
          d.capsules = (d.capsules || []).filter((c) => c.id !== draft.id);
        }, 'Carta removida');
        activeSurpriseTab = 'capsules';
        openSheet('surprises');
      });
    }
  }

  function renderVoucherForm() {
    const vouchers = getNormalizedVouchers(getData().vault);
    const existing = editingItemId ? vouchers.find((v) => v.id === editingItemId) : null;
    const isNew = !existing;
    const draft = existing ? { ...existing } : { id: `vale-${Date.now()}`, code: '', hint: '', title: '', body: '' };

    sheetTitle.textContent = isNew ? 'Novo vale secreto' : 'Editar vale secreto';
    sheetBody.innerHTML = `
      <div class="editor-row">
        <div class="editor-field">
          <label class="editor-label" for="vc-code">Código secreto (4 dígitos)</label>
          <input class="editor-input" id="vc-code" type="tel" inputmode="numeric" maxlength="4" value="${escapeAttr(draft.code)}">
        </div>
        <div class="editor-field">
          <label class="editor-label" for="vc-title">Título do vale</label>
          <input class="editor-input" id="vc-title" type="text" value="${escapeAttr(draft.title)}">
        </div>
      </div>
      <div class="editor-field">
        <label class="editor-label" for="vc-hint">Pista mostrada antes de acertar</label>
        <input class="editor-input" id="vc-hint" type="text" value="${escapeAttr(draft.hint)}">
      </div>
      <div class="editor-field">
        <label class="editor-label" for="vc-body">Descrição do prémio</label>
        <textarea class="editor-textarea" id="vc-body">${escapeAttr(draft.body)}</textarea>
      </div>
      <div class="editor-actions">
        <button class="btn-ghost" id="vc-back" type="button">Voltar</button>
        <button class="btn-primary" id="vc-save" type="button">${isNew ? 'Adicionar vale' : 'Guardar vale'}</button>
      </div>
      ${!isNew && vouchers.length > 1 ? `<div class="editor-actions"><button class="btn-danger" id="vc-delete" type="button">Apagar vale</button></div>` : ''}
    `;

    animateSheetBody();
    sheetBody.querySelector('#vc-back').addEventListener('click', () => {
      activeSurpriseTab = 'vouchers';
      openSheet('surprises');
    });
    sheetBody.querySelector('#vc-save').addEventListener('click', () => {
      const code = sheetBody.querySelector('#vc-code').value.replace(/\D/g, '').slice(0, 4);
      if (code.length !== 4) {
        showToast('O código do vale tem de ter 4 dígitos');
        return;
      }
      if (vouchers.find((v) => v.code === code && v.id !== draft.id)) {
        showToast('Já existe outro vale com esse código');
        return;
      }
      const updatedVoucher = {
        id: draft.id,
        code,
        hint: sheetBody.querySelector('#vc-hint').value.trim(),
        title: sheetBody.querySelector('#vc-title').value.trim() || 'Vale Surpresa',
        body: sheetBody.querySelector('#vc-body').value.trim()
      };
      saveAndNotify(
        (d) => {
          const list = getNormalizedVouchers(d.vault).map((v) => ({ ...v }));
          if (isNew) list.push(updatedVoucher);
          else {
            const idx = list.findIndex((v) => v.id === draft.id);
            if (idx >= 0) list[idx] = updatedVoucher;
          }
          d.vault = { vouchers: list };
        },
        isNew ? 'Novo vale adicionado' : 'Vale atualizado'
      );
      activeSurpriseTab = 'vouchers';
      openSheet('surprises', isNew ? { addedId: updatedVoucher.id } : {});
    });

    const deleteBtn = sheetBody.querySelector('#vc-delete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (!window.confirm('Queres apagar este vale secreto?')) return;
        saveAndNotify((d) => {
          d.vault = { vouchers: getNormalizedVouchers(d.vault).filter((v) => v.id !== draft.id) };
        }, 'Vale removido');
        activeSurpriseTab = 'vouchers';
        openSheet('surprises');
      });
    }
  }

  // ===========================================================================
  // 3. TEXTOS (Capa · Scroll & Coração · Estrelas & Wrapped · Carta + P.S. + Voz)
  // ===========================================================================
  function renderTextsEditor() {
    sheetTitle.textContent = 'Editar textos';
    sheetBody.innerHTML = `
      ${renderSubtabsMarkup(TEXT_TABS, activeTextTab)}
      <div class="editor-texts-pane" id="ed-texts-pane"></div>
    `;

    const subtabsEl = sheetBody.querySelector('#ed-subtabs');
    const paneEl = sheetBody.querySelector('#ed-texts-pane');

    function renderActiveTextPane() {
      stopAnyRecording();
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
        const hb = data.heartbeat || {};
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-interlude">Texto poético animado no scroll</label>
            <textarea class="editor-textarea" id="tx-interlude" style="min-height: 120px;">${escapeAttr(data.interlude)}</textarea>
          </div>
          <div class="editor-voice-box">
            <p class="editor-label">Secção "Sente o meu coração" (manter premido)</p>
            <div class="editor-field">
              <label class="editor-label" for="tx-hb-prompt">Instrução</label>
              <input class="editor-input" id="tx-hb-prompt" type="text" value="${escapeAttr(hb.prompt || '')}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-hb-title">Título revelado ao fim</label>
              <input class="editor-input" id="tx-hb-title" type="text" value="${escapeAttr(hb.secretTitle || '')}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-hb-msg">Mensagem secreta do batimento</label>
              <textarea class="editor-textarea" id="tx-hb-msg">${escapeAttr(hb.secretMessage || '')}</textarea>
            </div>
          </div>
          <button class="btn-primary" id="tx-save-interlude" type="button">Guardar scroll e coração</button>
        `;
        paneEl.querySelector('#tx-save-interlude').addEventListener('click', () => {
          saveAndNotify((d) => {
            d.interlude = paneEl.querySelector('#tx-interlude').value.trim();
            d.heartbeat = {
              prompt: paneEl.querySelector('#tx-hb-prompt').value.trim(),
              secretTitle: paneEl.querySelector('#tx-hb-title').value.trim(),
              secretMessage: paneEl.querySelector('#tx-hb-msg').value.trim()
            };
          }, 'Scroll e coração atualizados');
        });
      } else if (activeTextTab === 'reasons') {
        const wr = data.wrapped || {};
        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-reasons">Razões da constelação (1 por linha, até 12 estrelas)</label>
            <textarea class="editor-textarea" id="tx-reasons" style="min-height: 165px;">${escapeAttr(data.reasons.join('\n'))}</textarea>
          </div>
          <div class="editor-row">
            <div class="editor-field">
              <label class="editor-label" for="tx-secret-title">Título final das estrelas</label>
              <input class="editor-input" id="tx-secret-title" type="text" value="${escapeAttr(data.constellationSecret.title)}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-wr-btn">Botão do Wrapped</label>
              <input class="editor-input" id="tx-wr-btn" type="text" value="${escapeAttr(wr.buttonLabel || 'Ver o Nosso Wrapped')}">
            </div>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-secret-body">Mensagem secreta das estrelas</label>
            <textarea class="editor-textarea" id="tx-secret-body">${escapeAttr(data.constellationSecret.body)}</textarea>
          </div>
          <div class="editor-voice-box">
            <p class="editor-label">O Nosso Wrapped (Stories + Cartão PNG)</p>
            <div class="editor-field">
              <label class="editor-label" for="tx-wr-title">Título de destaque</label>
              <input class="editor-input" id="tx-wr-title" type="text" value="${escapeAttr(wr.highlightTitle || '')}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-wr-body">Resumo dos momentos</label>
              <textarea class="editor-textarea" id="tx-wr-body">${escapeAttr(wr.highlightBody || '')}</textarea>
            </div>
            <div class="editor-field">
              <label class="editor-label" for="tx-wr-wish">Desejo no cartão final</label>
              <textarea class="editor-textarea" id="tx-wr-wish">${escapeAttr(wr.nextWish || '')}</textarea>
            </div>
          </div>
          <button class="btn-primary" id="tx-save-reasons" type="button">Guardar estrelas e Wrapped</button>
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
            d.wrapped = {
              ...(d.wrapped || {}),
              buttonLabel: paneEl.querySelector('#tx-wr-btn').value.trim() || 'Ver o Nosso Wrapped',
              highlightTitle: paneEl.querySelector('#tx-wr-title').value.trim(),
              highlightBody: paneEl.querySelector('#tx-wr-body').value.trim(),
              nextWish: paneEl.querySelector('#tx-wr-wish').value.trim()
            };
          }, 'Estrelas e Wrapped atualizados');
        });
      } else {
        let draftVoiceUrl = String(data.letter.voiceUrl || '');
        const isEmbeddedVoice = draftVoiceUrl.startsWith('data:');

        paneEl.innerHTML = `
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-greeting">Saudação</label>
            <input class="editor-input" id="tx-letter-greeting" type="text" value="${escapeAttr(data.letter.greeting)}">
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-body">Parágrafos (separa com uma linha em branco)</label>
            <textarea class="editor-textarea" id="tx-letter-body" style="min-height: 155px;">${escapeAttr(data.letter.paragraphs.join('\n\n'))}</textarea>
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-sig">Assinatura</label>
            <input class="editor-input" id="tx-letter-sig" type="text" value="${escapeAttr(data.letter.signature)}">
          </div>
          <div class="editor-field">
            <label class="editor-label" for="tx-letter-ps">P.S. em Tinta Invisível (revelado ao passar o dedo)</label>
            <textarea class="editor-textarea" id="tx-letter-ps" placeholder="Deixa vazio se não quiseres mostrar P.S.">${escapeAttr(data.letter.ps || '')}</textarea>
          </div>

          <div class="editor-voice-box">
            <p class="editor-label">Nota de voz no final da carta (opcional)</p>
            <p class="editor-note" id="tx-voice-status">${
              draftVoiceUrl
                ? isEmbeddedVoice
                  ? 'Gravação de voz pronta e incluída nos dados.'
                  : `Ficheiro configurado: ${escapeAttr(draftVoiceUrl)}`
                : 'Sem nota de voz configurada.'
            }</p>
            <div class="editor-file-row">
              <button class="btn-ghost" id="tx-voice-record" type="button">Gravar microfone</button>
              <label class="btn-ghost" style="flex:1;">
                Ficheiro áudio
                <input id="tx-voice-file" type="file" accept="audio/*" hidden>
              </label>
              <button class="btn-ghost" id="tx-voice-clear" type="button">Remover</button>
            </div>
            <div class="editor-row">
              <div class="editor-field">
                <label class="editor-label" for="tx-voice-path">Ou caminho no GitHub</label>
                <input class="editor-input" id="tx-voice-path" type="text" placeholder="assets/audio/voz.mp3" value="${escapeAttr(isEmbeddedVoice ? '' : draftVoiceUrl)}">
              </div>
              <div class="editor-field">
                <label class="editor-label" for="tx-voice-label">Título do botão</label>
                <input class="editor-input" id="tx-voice-label" type="text" value="${escapeAttr(data.letter.voiceLabel || 'Ouvir a minha voz')}">
              </div>
            </div>
          </div>

          <button class="btn-primary" id="tx-save-letter" type="button">Guardar carta, P.S. e voz</button>
        `;

        const voiceStatusEl = paneEl.querySelector('#tx-voice-status');
        const recordBtn = paneEl.querySelector('#tx-voice-record');
        const voiceFileInput = paneEl.querySelector('#tx-voice-file');
        const voicePathInput = paneEl.querySelector('#tx-voice-path');

        recordBtn.addEventListener('click', async () => {
          if (activeRecorder && activeRecorder.state === 'recording') {
            stopAnyRecording();
            recordBtn.textContent = 'Gravar microfone';
            recordBtn.classList.remove('is-recording');
            return;
          }
          if (!navigator.mediaDevices || !window.MediaRecorder) {
            showToast('Gravação direta indisponível neste navegador');
            return;
          }
          try {
            activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mimeCandidates = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
            const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
            const recOptions = supportedMime
              ? { mimeType: supportedMime, audioBitsPerSecond: 32000 }
              : { audioBitsPerSecond: 32000 };

            const chunks = [];
            activeRecorder = new MediaRecorder(activeStream, recOptions);
            activeRecorder.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };
            activeRecorder.onstop = () => {
              const blob = new Blob(chunks, { type: activeRecorder?.mimeType || 'audio/webm' });
              const reader = new FileReader();
              reader.onload = () => {
                draftVoiceUrl = String(reader.result);
                voicePathInput.value = '';
                voiceStatusEl.textContent = 'Gravação concluída! Toca em "Guardar carta, P.S. e voz".';
                showToast('Voz gravada com sucesso');
              };
              reader.readAsDataURL(blob);
              if (activeStream) {
                activeStream.getTracks().forEach((t) => t.stop());
                activeStream = null;
              }
            };
            activeRecorder.start();
            recordBtn.textContent = 'Parar gravação';
            recordBtn.classList.add('is-recording');
            voiceStatusEl.textContent = 'A gravar... fala agora e toca em "Parar gravação".';
          } catch {
            showToast('Permissão de microfone recusada ou indisponível');
          }
        });

        voiceFileInput.addEventListener('change', async () => {
          const file = voiceFileInput.files && voiceFileInput.files[0];
          if (!file) return;
          try {
            draftVoiceUrl = await readAudioFileAsDataUrl(file);
            voicePathInput.value = '';
            voiceStatusEl.textContent = `Áudio "${file.name}" carregado.`;
            showToast('Áudio carregado');
          } catch (err) {
            showToast(err.message || 'Erro ao ler o áudio');
          }
        });

        voicePathInput.addEventListener('input', () => {
          draftVoiceUrl = voicePathInput.value.trim();
          voiceStatusEl.textContent = draftVoiceUrl ? `Ficheiro configurado: ${draftVoiceUrl}` : 'Sem nota de voz.';
        });

        paneEl.querySelector('#tx-voice-clear').addEventListener('click', () => {
          stopAnyRecording();
          draftVoiceUrl = '';
          voicePathInput.value = '';
          voiceStatusEl.textContent = 'Nota de voz removida.';
        });

        paneEl.querySelector('#tx-save-letter').addEventListener('click', () => {
          stopAnyRecording();
          const paragraphs = paneEl
            .querySelector('#tx-letter-body')
            .value.split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);
          const manualVoicePath = voicePathInput.value.trim();

          saveAndNotify((d) => {
            d.letter.greeting = paneEl.querySelector('#tx-letter-greeting').value.trim();
            if (paragraphs.length > 0) d.letter.paragraphs = paragraphs;
            d.letter.signature = paneEl.querySelector('#tx-letter-sig').value.trim();
            d.letter.ps = paneEl.querySelector('#tx-letter-ps').value.trim();
            d.letter.voiceUrl = manualVoicePath || draftVoiceUrl;
            d.letter.voiceLabel = paneEl.querySelector('#tx-voice-label').value.trim() || 'Ouvir a minha voz';
          }, 'Carta atualizada');
        });
      }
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

  // ===========================================================================
  // 4. GUARDAR & DEFINIÇÕES (Publicar data.js · Acesso, Música & WhatsApp)
  // ===========================================================================
  function renderExportSheet() {
    sheetTitle.textContent = 'Guardar e definições';
    sheetBody.innerHTML = `
      ${renderSubtabsMarkup(EXPORT_TABS, activeExportTab)}
      <div class="editor-texts-pane" id="ed-export-pane"></div>
    `;

    const subtabsEl = sheetBody.querySelector('#ed-subtabs');
    const paneEl = sheetBody.querySelector('#ed-export-pane');

    function renderActiveExportPane() {
      const data = getData();

      if (activeExportTab === 'publish') {
        const sizeKb = getDraftSizeKB();
        const overflowNotice = isDraftStorageOverflow()
          ? `<p class="editor-note" style="color: var(--danger);">
               O rascunho atual (${sizeKb} KB) ultrapassou o limite de armazenamento local do navegador. Descarrega já o <strong>data.js</strong> antes de fechar ou recarregar a página.
             </p>`
          : '';

        paneEl.innerHTML = `
          ${overflowNotice}
          <p class="editor-note">
            As alterações ficam guardadas automaticamente neste dispositivo como rascunho (${sizeKb} KB).
            Para publicar para a Amanda, descarrega o ficheiro <strong>data.js</strong> e substitui <code>js/data.js</code> no teu repositório GitHub.
          </p>
          <button class="btn-primary" id="ex-download" type="button">Descarregar js/data.js</button>
          <button class="btn-ghost" id="ex-copy" type="button">Copiar código de data.js</button>
          <button class="btn-ghost" id="ex-lock" type="button">Voltar ao ecrã de código</button>
          <button class="btn-danger" id="ex-reset" type="button">Descartar rascunho local</button>
        `;

        paneEl.querySelector('#ex-download').addEventListener('click', () => {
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

        paneEl.querySelector('#ex-copy').addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(serializeDataJs());
            showToast('Código copiado para a área de transferência');
          } catch {
            showToast('Não foi possível copiar automaticamente');
          }
        });

        paneEl.querySelector('#ex-lock').addEventListener('click', () => {
          window.location.reload();
        });

        paneEl.querySelector('#ex-reset').addEventListener('click', () => {
          if (!window.confirm('Queres repor os textos e conteúdos originais publicados em data.js?')) return;
          resetDraft();
          showToast('Rascunho local limpo');
          renderActiveExportPane();
        });
      } else {
        paneEl.innerHTML = `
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

          <div class="editor-row">
            <div class="editor-field">
              <label class="editor-label" for="st-wa-phone">Teu WhatsApp (com indicativo, ex: 35191...)</label>
              <input class="editor-input" id="st-wa-phone" type="tel" placeholder="Opcional (ex: 351912345678)" value="${escapeAttr(data.whatsapp?.phone || '')}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="st-start-date">Data oficial do início</label>
              <input class="editor-input" id="st-start-date" type="date" value="${escapeAttr(String(data.startDate || '').slice(0, 10))}">
            </div>
          </div>

          <div class="editor-row">
            <div class="editor-field">
              <label class="editor-label" for="st-audio-src">Caminho da música</label>
              <input class="editor-input" id="st-audio-src" type="text" value="${escapeAttr(data.audio.src)}">
            </div>
            <div class="editor-field">
              <label class="editor-label" for="st-audio-start">Começar no segundo</label>
              <input class="editor-input" id="st-audio-start" type="number" min="0" value="${escapeAttr(data.audio.startTimeSeconds || 0)}">
            </div>
          </div>

          <div class="editor-field">
            <label class="editor-label" for="st-gate-1">Pergunta 1 (abertura normal)</label>
            <input class="editor-input" id="st-gate-1" type="text" value="${escapeAttr(data.gate.step1Title)}">
          </div>

          <div class="editor-field">
            <label class="editor-label" for="st-gate-2">Pergunta 2 (confirmação irónica)</label>
            <input class="editor-input" id="st-gate-2" type="text" value="${escapeAttr(data.gate.step2Title)}">
          </div>

          <button class="btn-primary" id="st-save" type="button">Guardar definições</button>
        `;

        paneEl.querySelector('#st-save').addEventListener('click', () => {
          const normalCode = paneEl.querySelector('#st-code-normal').value.replace(/\D/g, '').slice(0, 4);
          const editCode = paneEl.querySelector('#st-code-edit').value.replace(/\D/g, '').slice(0, 4);
          const rawDate = paneEl.querySelector('#st-start-date').value.trim();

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
            d.whatsapp = {
              ...(d.whatsapp || {}),
              phone: paneEl.querySelector('#st-wa-phone').value.replace(/\D/g, '')
            };
            if (rawDate) d.startDate = `${rawDate}T00:00:00`;
            d.audio.src = paneEl.querySelector('#st-audio-src').value.trim() || 'assets/audio/musica.mp3';
            d.audio.startTimeSeconds = Math.max(0, Number(paneEl.querySelector('#st-audio-start').value) || 0);
            d.gate.step1Title = paneEl.querySelector('#st-gate-1').value.trim() || 'Amanda, amas-me?';
            d.gate.step2Title = paneEl.querySelector('#st-gate-2').value.trim() || 'Tens mesmo a certeza que me amas?';
          }, 'Definições guardadas');
        });
      }
    }

    subtabsEl.querySelectorAll('.editor-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeExportTab) return;
        activeExportTab = btn.dataset.tab;
        subtabsEl.style.setProperty('--subtab-index', btn.dataset.index);
        subtabsEl.querySelectorAll('.editor-subtab').forEach((item) => {
          const isCurrent = item === btn;
          item.classList.toggle('is-active', isCurrent);
          item.setAttribute('aria-selected', String(isCurrent));
        });
        renderActiveExportPane();
      });
    });

    renderActiveExportPane();
  }
}
