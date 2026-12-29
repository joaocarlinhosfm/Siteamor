import { getData } from './store.js';
import { escapeHtml, safeCssUrl, chevronRightSvg, openOverlayModal, closeOverlayModal } from './utils.js';

export function getChapterPhotos(chapter) {
  if (Array.isArray(chapter.photos) && chapter.photos.length > 0) {
    return chapter.photos.filter((p) => p && p.url);
  }
  if (chapter.photoUrl) {
    return [
      {
        url: chapter.photoUrl,
        caption: '',
        position: chapter.photoPosition || 'center'
      }
    ];
  }
  return [];
}

function renderChapterMetaMarkup(chapter) {
  const parts = [];
  if (chapter.date) parts.push(`<span>${escapeHtml(chapter.date)}</span>`);
  if (chapter.location) parts.push(`<span class="meta-secondary">${escapeHtml(chapter.location)}</span>`);
  return parts.join('');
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
  let cleanupCarousel = null;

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
        const photos = getChapterPhotos(chapter);
        const cover = photos[0];
        const bgStyle = cover
          ? `background-image: ${escapeHtml(safeCssUrl(cover.url))}; background-position: ${escapeHtml(cover.position || 'center')};`
          : `background-image: ${escapeHtml(chapter.gradient || 'linear-gradient(140deg, #272238 0%, #101522 100%)')};`;

        const photoCountBadge =
          photos.length > 1
            ? `<span class="chapter-photo-badge">${photos.length} fotos</span>`
            : '';

        return `
          <button class="chapter-card ${isEditing ? 'is-visible' : ''}" type="button" data-chapter-id="${escapeHtml(chapter.id)}">
            <span class="chapter-bg" style="${bgStyle}" aria-hidden="true"></span>
            <span class="chapter-scrim" aria-hidden="true"></span>
            ${photoCountBadge}
            ${isEditing ? '<span class="chapter-edit-hint">Editar</span>' : `<span class="card-chevron" aria-hidden="true">${chevronRightSvg()}</span>`}
            <span class="chapter-content">
              <span class="chapter-meta meta-row">${renderChapterMetaMarkup(chapter)}</span>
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

  function renderModalMedia(chapter) {
    if (typeof cleanupCarousel === 'function') {
      cleanupCarousel();
      cleanupCarousel = null;
    }

    const photos = getChapterPhotos(chapter);

    if (photos.length === 0) {
      modalMedia.className = 'modal-media';
      modalMedia.replaceChildren();
      modalMedia.style.backgroundImage =
        chapter.gradient || 'linear-gradient(140deg, #272238 0%, #101522 100%)';
      modalMedia.style.backgroundPosition = 'center';
      return;
    }

    modalMedia.style.backgroundImage = '';
    modalMedia.className = 'modal-media modal-media-gallery';

    if (photos.length === 1) {
      const p = photos[0];
      const imgStyle = `background-image: ${escapeHtml(safeCssUrl(p.url))}; background-position: ${escapeHtml(p.position || 'center')};`;
      modalMedia.innerHTML = `
        <div class="polaroid-single">
          <figure class="polaroid-card">
            <div class="polaroid-photo" style="${imgStyle}" role="img" aria-label="${escapeHtml(p.caption || chapter.title)}"></div>
            ${p.caption ? `<figcaption class="polaroid-caption">${escapeHtml(p.caption)}</figcaption>` : ''}
          </figure>
        </div>
      `;
      return;
    }

    const total = photos.length;
    modalMedia.innerHTML = `
      <section class="polaroid-carousel" aria-roledescription="carousel" aria-label="Álbum de fotografias deste capítulo">
        <div class="polaroid-controls">
          <button class="polaroid-nav-btn" type="button" data-dir="prev" aria-label="Fotografia anterior" disabled>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button class="polaroid-nav-btn" type="button" data-dir="next" aria-label="Fotografia seguinte">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
        <div class="polaroid-track" tabindex="0" role="group" aria-label="Fotografias">
          ${photos
            .map((p, idx) => {
              const imgStyle = `background-image: ${escapeHtml(safeCssUrl(p.url))}; background-position: ${escapeHtml(p.position || 'center')};`;
              return `
                <div class="polaroid-slide" role="group" aria-roledescription="slide" aria-label="${idx + 1} de ${total}">
                  <figure class="polaroid-card">
                    <div class="polaroid-photo" style="${imgStyle}" role="img" aria-label="${escapeHtml(p.caption || `${chapter.title} (${idx + 1})`)}"></div>
                    <figcaption class="polaroid-caption">${escapeHtml(p.caption || `${idx + 1} / ${total}`)}</figcaption>
                  </figure>
                </div>
              `;
            })
            .join('')}
        </div>
        <p class="visually-hidden" id="polaroid-status" role="status" aria-live="polite"></p>
        <nav class="polaroid-markers" aria-label="Escolher fotografia">
          ${photos
            .map(
              (_, idx) => `
                <button class="polaroid-marker" type="button" data-slide="${idx}" aria-label="Ir para fotografia ${idx + 1}" aria-current="${idx === 0 ? 'true' : 'false'}">
                  <span></span>
                </button>
              `
            )
            .join('')}
        </nav>
      </section>
    `;

    const track = modalMedia.querySelector('.polaroid-track');
    const slides = Array.from(modalMedia.querySelectorAll('.polaroid-slide'));
    const markers = Array.from(modalMedia.querySelectorAll('.polaroid-marker'));
    const prevBtn = modalMedia.querySelector('[data-dir="prev"]');
    const nextBtn = modalMedia.querySelector('[data-dir="next"]');
    const statusEl = modalMedia.querySelector('#polaroid-status');

    let activeIndex = 0;
    let settledIndex = 0;
    let pendingTarget = null;
    let rafId = 0;
    let debounceTimer = 0;

    function getNearestIndex() {
      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      slides.forEach((slide, idx) => {
        const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
        const dist = Math.abs(slideCenter - trackCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      return bestIdx;
    }

    function syncMarkers(idx) {
      if (idx === activeIndex) return;
      activeIndex = idx;
      markers.forEach((m, i) => {
        m.setAttribute('aria-current', i === idx ? 'true' : 'false');
      });
    }

    function syncButtons(idx) {
      const atStart = idx <= 0;
      const atEnd = idx >= total - 1;
      const prevHadFocus = document.activeElement === prevBtn;
      const nextHadFocus = document.activeElement === nextBtn;

      prevBtn.disabled = atStart;
      nextBtn.disabled = atEnd;

      if (atStart && prevHadFocus && !nextBtn.disabled) {
        nextBtn.focus();
      } else if (atEnd && nextHadFocus && !prevBtn.disabled) {
        prevBtn.focus();
      }
    }

    function onSettle() {
      const idx = getNearestIndex();
      pendingTarget = null;
      syncMarkers(idx);
      syncButtons(idx);
      if (idx !== settledIndex) {
        settledIndex = idx;
        statusEl.textContent = `Fotografia ${idx + 1} de ${total}`;
      }
    }

    function scrollToSlide(targetIdx) {
      const clamped = Math.max(0, Math.min(total - 1, targetIdx));
      const slide = slides[clamped];
      if (!slide) return;
      pendingTarget = clamped;
      syncMarkers(clamped);
      syncButtons(clamped);
      const offset =
        slide.offsetLeft + slide.offsetWidth / 2 - (track.scrollLeft + track.clientWidth / 2);
      track.scrollBy({
        left: offset,
        behavior: reducedMotion ? 'instant' : 'smooth'
      });
    }

    prevBtn.addEventListener('click', () => {
      const base = pendingTarget !== null ? pendingTarget : getNearestIndex();
      scrollToSlide(base - 1);
    });

    nextBtn.addEventListener('click', () => {
      const base = pendingTarget !== null ? pendingTarget : getNearestIndex();
      scrollToSlide(base + 1);
    });

    markers.forEach((btn) => {
      btn.addEventListener('click', () => {
        scrollToSlide(Number(btn.dataset.slide));
      });
    });

    const supportsScrollEnd = 'onscrollend' in window;

    function onTrackScroll() {
      if (pendingTarget === null && !rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          syncMarkers(getNearestIndex());
        });
      }
      if (!supportsScrollEnd) {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(onSettle, 130);
      }
    }

    track.addEventListener('scroll', onTrackScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', onSettle, { passive: true });
    }

    cleanupCarousel = () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(debounceTimer);
    };
  }

  function openChapter(chapter, originEl = null) {
    renderModalMedia(chapter);
    modalMeta.innerHTML = renderChapterMetaMarkup(chapter);
    modalTitle.textContent = chapter.title;
    modalBody.textContent = chapter.body;

    const cardOrigin =
      originEl ||
      chaptersList.querySelector(`[data-chapter-id="${CSS.escape(chapter.id)}"]`);
    openOverlayModal(modal, { focusTarget: modalClose, originEl: cardOrigin });
  }

  function closeChapter() {
    closeOverlayModal(modal);
    if (typeof cleanupCarousel === 'function') {
      cleanupCarousel();
      cleanupCarousel = null;
    }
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
    openChapter(chapter, card);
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
    observeRevealElements: () => {
      document.querySelectorAll('.reveal-text').forEach((el) => observer.observe(el));
    },
    openChapterById: (id, originEl = null) => {
      const ch = getData().chapters.find((c) => c.id === id);
      if (ch) openChapter(ch, originEl);
    }
  };
}
