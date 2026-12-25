import { HISTORIA_DATA } from './data.js';

const DRAFT_STORAGE_KEY = 'joao_amanda_draft_v2';

function cloneData(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

function loadInitialData() {
  const base = cloneData(HISTORIA_DATA);
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    return {
      ...base,
      ...saved,
      access: { ...base.access, ...(saved.access || {}) },
      audio: { ...base.audio, ...(saved.audio || {}) },
      gate: { ...base.gate, ...(saved.gate || {}) },
      hero: { ...base.hero, ...(saved.hero || {}) },
      constellationSecret: { ...base.constellationSecret, ...(saved.constellationSecret || {}) },
      letter: { ...base.letter, ...(saved.letter || {}) },
      vault: { ...base.vault, ...(saved.vault || {}) },
      chapters: Array.isArray(saved.chapters) ? saved.chapters : base.chapters,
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
  state = next;

  let persisted = true;
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
    storageWarningActive = false;
  } catch {
    // Caso o armazenamento local encha (ex.: várias fotos em Base64), mantém em memória e sinaliza o editor
    persisted = false;
    storageWarningActive = true;
  }

  listeners.forEach((fn) => fn(state));
  return persisted;
}

export function resetDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignora erro de armazenamento
  }
  storageWarningActive = false;
  state = cloneData(HISTORIA_DATA);
  listeners.forEach((fn) => fn(state));
}

export function hasLocalDraft() {
  try {
    return Boolean(localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function serializeDataJs(data = state) {
  return `export const HISTORIA_DATA = ${JSON.stringify(data, null, 2)};\n`;
}
