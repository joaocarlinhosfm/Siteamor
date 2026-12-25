import { getData } from './store.js';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function initTimeline() {
  const progressBar = document.getElementById('scroll-progress');
  const interludeEl = document.getElementById('interlude-text');
  const chaptersList = document.getElementById('chapters-list');

  const modal = document.getElementById('chapter-modal');
  const modalMedia = document.getElementById('chapter-modal-media');
  const modalMeta = document.getElementById('chapter-modal-meta');
  const modalTitle = document.getElementById('chapter-modal-title');
  const modalBody = document.getElementById('chapter-modal-body');
  const modalClose = document.getElementById('chapter-modal-close');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wordNodes = [];
  let chapterCards = [];
  let editHandler = null;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  function renderInterlude() {
    const words = String(getData().interlude || '').trim().split(/\s+/).filter(Boolean);
    interludeEl.innerHTML = words
      .map((word) => `<span class="interlude-word">${escapeHtml(word)}</span>`)
      .join('');
    wordNodes = Array.from(interludeEl.querySelectorAll('.interlude-word'));
  }

  function renderChapters() {
    const { chapters } = getData();
    const isEditing = Boolean(editHandler);

    chaptersList.innerHTML = chapters
      .map((chapter) => {
        const bgStyle = chapter.photoUrl
          ? `background-image: url('${chapter.photoUrl}'); background-position: ${chapter.photoPosition || 'center'};`
          : `background-image: ${chapter.gradient || 'linear-gradient(140deg, #272238 0%, #101522 100%)'};`;

        const metaText = [chapter.date, chapter.location].filter(Boolean).join(' · ');

        return `
          <button class="chapter-card ${isEditing ? 'is-visible' : ''}" type="button" data-chapter-id="${escapeHtml(chapter.id)}">
            <span class="chapter-bg" style="${bgStyle}" aria-hidden="true"></span>
            <span class="chapter-scrim" aria-hidden="true"></span>
            ${isEditing ? '<span class="chapter-edit-hint">Editar painel</span>' : ''}
            <span class="chapter-content">
              <span class="chapter-meta">${escapeHtml(metaText)}</span>
              <span class="chapter-title">${escapeHtml(chapter.title)}</span>
              <span class="chapter-excerpt">${escapeHtml(chapter.excerpt)}</span>
            </span>
          </button>
        `;
      })
      .join('');

    chapterCards = Array.from(chaptersList.querySelectorAll('.chapter-card'));

    if (!isEditing) {
      chapterCards.forEach((card) => observer.observe(card));
    }
  }

  function openChapter(chapter) {
    if (chapter.photoUrl) {
      modalMedia.style.backgroundImage = `url('${chapter.photoUrl}')`;
      modalMedia.style.backgroundPosition = chapter.photoPosition || 'center';
    } else {
      modalMedia.style.backgroundImage = chapter.gradient || 'linear-gradient(140deg, #272238 0%, #101522 100%)';
    }

    modalMeta.textContent = [chapter.date, chapter.location].filter(Boolean).join(' · ');
    modalTitle.textContent = chapter.title;
    modalBody.textContent = chapter.body;

    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeChapter() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  chaptersList.addEventListener('click', (e) => {
    const card = e.target.closest('.chapter-card');
    if (!card) return;
    const chapter = getData().chapters.find((c) => c.id === card.dataset.chapterId);
    if (!chapter) return;

    if (typeof editHandler === 'function') {
      editHandler(chapter.id);
      return;
    }
    openChapter(chapter);
  });

  modalClose.addEventListener('click', closeChapter);
  modal.querySelector('.modal-backdrop').addEventListener('click', closeChapter);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeChapter();
  });

  document.querySelectorAll('.reveal-text').forEach((el) => observer.observe(el));

  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;

      const rect = interludeEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / (rect.height + vh * 0.28)));
      const litCount = Math.round(progress * wordNodes.length);

      wordNodes.forEach((node, index) => {
        node.classList.toggle('is-lit', index < litCount);
      });

      if (!reducedMotion) {
        chapterCards.forEach((card) => {
          const cRect = card.getBoundingClientRect();
          if (cRect.bottom < 0 || cRect.top > vh) return;
          const centerDelta = (cRect.top + cRect.height * 0.5 - vh * 0.5) / vh;
          const offset = Math.max(-18, Math.min(18, centerDelta * -26));
          card.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
        });
      }

      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  function refresh() {
    renderInterlude();
    renderChapters();
    onScroll();
  }

  function setEditHandler(fn) {
    editHandler = fn;
    renderChapters();
  }

  refresh();
  return {
    refresh,
    setEditHandler,
    openChapterById: (id) => {
      const ch = getData().chapters.find((c) => c.id === id);
      if (ch) openChapter(ch);
    }
  };
}
