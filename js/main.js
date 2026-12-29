import { getData, subscribe } from './store.js';
import { initAccessGate } from './access.js';
import { initAudio } from './audio.js';
import { initGate } from './gate.js';
import { initStarfield } from './starfield.js';
import { initCounter } from './counter.js';
import { initWrapped } from './wrapped.js';
import { initDailyNote } from './dailynote.js';
import { initNightSky } from './nightsky.js';
import { initTimeline } from './timeline.js';
import { initPlaces } from './places.js';
import { initConstellation } from './constellation.js';
import { initHeartbeat } from './heartbeat.js';
import { initScratchCards } from './scratch.js';
import { initDreams } from './dreams.js';
import { initLetterAndVault } from './letter.js';
import { initCapsules } from './capsules.js';
import { safeCssUrl } from './utils.js';

function applyHeroContent() {
  const { hero } = getData();
  document.getElementById('hero-title').textContent = hero.title;
  document.getElementById('hero-subtitle').textContent = hero.subtitle;
  document.getElementById('hero-cta').textContent = hero.cta;

  const heroPhoto = document.getElementById('hero-photo');
  if (hero.photoUrl) {
    heroPhoto.style.backgroundImage = safeCssUrl(hero.photoUrl);
    heroPhoto.style.backgroundPosition = hero.photoPosition || 'center';
    heroPhoto.classList.add('has-photo');
  } else {
    heroPhoto.style.backgroundImage = '';
    heroPhoto.classList.remove('has-photo');
  }
}

function initHeaderScroll() {
  const header = document.getElementById('site-header');
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 28);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

function revealHero() {
  requestAnimationFrame(() => {
    document.body.classList.add('hero-revealed');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyHeroContent();
  initHeaderScroll();

  const audio = initAudio();
  const gate = initGate({
    onBeforeUnlock: () => {
      audio.startMusic();
    },
    onUnlock: () => {
      revealHero();
    }
  });

  initStarfield();
  const counter = initCounter();
  const wrapped = initWrapped();
  const dailyNote = initDailyNote();
  const nightSky = initNightSky();
  const timeline = initTimeline();
  const places = initPlaces({
    onOpenChapter: (chapterId, originEl) => timeline.openChapterById(chapterId, originEl)
  });
  const constellation = initConstellation();
  const heartbeat = initHeartbeat();
  const scratch = initScratchCards();
  const dreams = initDreams();
  const letter = initLetterAndVault({ audio });
  const capsules = initCapsules();

  timeline.observeRevealElements();

  subscribe(() => {
    applyHeroContent();
    audio.refresh();
    gate.refresh();
    counter.refresh();
    wrapped.refresh();
    dailyNote.refresh();
    nightSky.refresh();
    timeline.refresh();
    places.refresh();
    constellation.refresh();
    heartbeat.refresh();
    scratch.refresh();
    dreams.refresh();
    letter.refresh();
    capsules.refresh();
  });

  initAccessGate({
    onNormalAccess: () => {
      gate.show();
    },
    onEditAccess: async () => {
      gate.hideImmediate();
      revealHero();
      const { initEditor } = await import('./editor.js');
      initEditor({ timeline, places, dreams, capsules, scratch });
    }
  });
});
