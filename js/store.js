import { HISTORIA_DATA } from './data.js';

const DRAFT_STORAGE_KEY = 'joao_amanda_draft_v5';
const LEGACY_DRAFT_KEY = 'joao_amanda_draft_v2';

function cloneData(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

function normalizeChapter(chapter) {
  const photos = Array.isArray(chapter.photos)
    ? chapter.photos.filter((p) => p && p.url)
    : [];
  const legacyUrl = String(chapter.photoUrl || '').trim();
  if (photos.length === 0 && legacyUrl) {
    photos.push({
      url: legacyUrl,
      caption: '',
      position: chapter.photoPosition || 'center'
    });
  }
  const cover = photos[0];
  return {
    ...chapter,
    photoUrl: cover ? cover.url : legacyUrl,
    photoPosition: cover ? cover.position || 'center' : chapter.photoPosition || 'center',
    photos
  };
}

function normalizeVault(savedVault, baseVault) {
  if (!savedVault) return baseVault;
  if (Array.isArray(savedVault.vouchers) && savedVault.vouchers.length > 0) {
    return { ...baseVault, ...savedVault };
  }
  // Migração transparente do cofre antigo (código único) para lista de vales
  if (savedVault.code && savedVault.rewardTitle) {
    const migratedFirst = {
      id: 'vale-principal',
      code: String(savedVault.code).trim(),
      hint: 'Dia e mês em que tudo começou oficialmente entre nós (DDMM).',
      title: savedVault.rewardTitle,
      body: savedVault.rewardBody || ''
    };
    const extras = (baseVault.vouchers || []).filter((v) => v.code !== migratedFirst.code);
    return {
      vouchers: [migratedFirst, ...extras]
    };
  }
  return baseVault;
}

function loadInitialData() {
  const base = cloneData(HISTORIA_DATA);
  base.chapters = base.chapters.map(normalizeChapter);

  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY) || localStorage.getItem(LEGACY_DRAFT_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const chaptersRaw = Array.isArray(saved.chapters) ? saved.chapters : base.chapters;

    return {
      ...base,
      ...saved,
      access: { ...base.access, ...(saved.access || {}) },
      audio: { ...base.audio, ...(saved.audio || {}) },
      gate: { ...base.gate, ...(saved.gate || {}) },
      hero: { ...base.hero, ...(saved.hero || {}) },
      constellationSecret: { ...base.constellationSecret, ...(saved.constellationSecret || {}) },
      letter: { ...base.letter, ...(saved.letter || {}) },
      vault: normalizeVault(saved.vault, base.vault),
      chapters: chaptersRaw.map(normalizeChapter),
      places: Array.isArray(saved.places) ? saved.places : base.places,
      dreams: Array.isArray(saved.dreams) ? saved.dreams : base.dreams,
      capsules: Array.isArray(saved.capsules) ? saved.capsules : base.capsules,
      reasons: Array.isArray(saved.reasons) ? saved.reasons : base.reasons
    };
  } catch {
    return base;
  }
}

let state = loadInitialData();
let storageWarningActive = false;
const listeners = new Set();

export function getData() {
  return state;
}

export function isDraftStorageOverflow() {
  return storageWarningActive;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateData(updater) {
  const next = cloneData(state);
  updater(next);
  if (Array.isArray(next.chapters)) {
    next.chapters = next.chapters.map(normalizeChapter);
  }
  state = next;

  let persisted = true;
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
    localStorage.removeItem(LEGACY_DRAFT_KEY);
    storageWarningActive = false;
  } catch {
    persisted = false;
    storageWarningActive = true;
  }

  listeners.forEach((fn) => fn(state));
  return persisted;
}

export function resetDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    localStorage.removeItem(LEGACY_DRAFT_KEY);
  } catch {
    // Ignora erro de armazenamento
  }
  storageWarningActive = false;
  const fresh = cloneData(HISTORIA_DATA);
  fresh.chapters = fresh.chapters.map(normalizeChapter);
  state = fresh;
  listeners.forEach((fn) => fn(state));
}

export function hasLocalDraft() {
  try {
    return Boolean(localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function getDraftSizeKB() {
  try {
    const raw = JSON.stringify(state);
    return Math.round((new TextEncoder().encode(raw).length / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}

export function serializeDataJs(data = state) {
  return `export const HISTORIA_DATA = ${JSON.stringify(data, null, 2)};\n`;
}
