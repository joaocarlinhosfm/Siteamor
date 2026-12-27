import { getData } from './store.js';
import { getUrlParam, setUrlParam } from './utils.js';

const fullDateFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const dayMonthLongFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long'
});

const dayMonthShortFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'short'
});

const VALID_MODES = ['elapsed', 'signals', 'next'];

export function initCounter() {
  const sectionHeading = document.querySelector('#contador h2');
  const tabsWrap = document.getElementById('counter-tabs');
  const nextTabBtn = tabsWrap ? tabsWrap.querySelector('[data-mode="next"]') : null;
  const gridEl = document.getElementById('counter-grid');
  const captionEl = document.getElementById('counter-caption');
  const tabBtns = tabsWrap ? Array.from(tabsWrap.querySelectorAll('.segmented-btn')) : [];

  const initialParam = getUrlParam('contador');
  let mode = VALID_MODES.includes(initialParam) ? initialParam : 'elapsed';
  let renderedMode = null;
  let cellRefs = [];
  let cachedStartRaw = '';

  function syncActiveTabUI() {
    const activeBtn = tabBtns.find((b) => b.dataset.mode === mode) || tabBtns[0];
    if (tabsWrap && activeBtn && activeBtn.dataset.index !== undefined) {
      tabsWrap.style.setProperty('--tab-index', activeBtn.dataset.index);
    }
    tabBtns.forEach((item) => {
      const active = item === activeBtn;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
  }

  function getElapsedBreakdown(now, startDate) {
    if (now <= startDate) {
      return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, totalSec: 0 };
    }

    let years = now.getFullYear() - startDate.getFullYear();
    let months = now.getMonth() - startDate.getMonth();
    let days = now.getDate() - startDate.getDate();
    let hours = now.getHours() - startDate.getHours();
    let minutes = now.getMinutes() - startDate.getMinutes();
    let seconds = now.getSeconds() - startDate.getSeconds();

    if (seconds < 0) {
      seconds += 60;
      minutes -= 1;
    }
    if (minutes < 0) {
      minutes += 60;
      hours -= 1;
    }
    if (hours < 0) {
      hours += 24;
      days -= 1;
    }
    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalSec = Math.max(0, Math.floor((now - startDate) / 1000));

    return {
      years: Math.max(0, years),
      months: Math.max(0, months),
      days: Math.max(0, days),
      hours,
      minutes,
      seconds,
      totalSec
    };
  }

  function getNextAnniversary(now, startDate) {
    let targetYear = now.getFullYear();
    let target = new Date(
      targetYear,
      startDate.getMonth(),
      startDate.getDate(),
      startDate.getHours(),
      startDate.getMinutes(),
      startDate.getSeconds()
    );
    if (target <= now) {
      targetYear += 1;
      target = new Date(
        targetYear,
        startDate.getMonth(),
        startDate.getDate(),
        startDate.getHours(),
        startDate.getMinutes(),
        startDate.getSeconds()
      );
    }
    const diffSec = Math.max(0, Math.floor((target - now) / 1000));
    return {
      days: Math.floor(diffSec / 86400),
      hours: Math.floor((diffSec % 86400) / 3600),
      minutes: Math.floor((diffSec % 3600) / 60),
      targetDate: target
    };
  }

  function syncStaticLabels(startDate, rawStart) {
    if (rawStart === cachedStartRaw || Number.isNaN(startDate.getTime())) return;
    cachedStartRaw = rawStart;

    if (sectionHeading) {
      sectionHeading.textContent = `Cada segundo desde ${dayMonthLongFormatter.format(startDate)}`;
    }
    if (nextTabBtn) {
      const shortLabel = dayMonthShortFormatter.format(startDate).replace('.', '');
      nextTabBtn.textContent = `Próximo ${shortLabel}`;
    }
  }

  function buildCells(items) {
    const nodes = [];
    cellRefs = items.map((item) => {
      const cell = document.createElement('div');
      cell.className = 'counter-cell';

      const valueEl = document.createElement('span');
      valueEl.className = 'counter-value';
      valueEl.textContent = String(item.value);

      const unitEl = document.createElement('span');
      unitEl.className = 'counter-unit';
      unitEl.textContent = item.label;

      cell.append(valueEl, unitEl);
      nodes.push(cell);
      return { valueEl, unitEl };
    });
    gridEl.replaceChildren(...nodes);
    renderedMode = mode;
  }

  function syncCells(items, caption = '') {
    if (renderedMode !== mode || cellRefs.length !== items.length) {
      buildCells(items);
    } else {
      items.forEach((item, idx) => {
        const ref = cellRefs[idx];
        const nextVal = String(item.value);
        if (ref.valueEl.textContent !== nextVal) {
          ref.valueEl.textContent = nextVal;
        }
        if (ref.unitEl.textContent !== item.label) {
          ref.unitEl.textContent = item.label;
        }
      });
    }

    if (captionEl) {
      captionEl.hidden = !caption;
      if (captionEl.textContent !== caption) {
        captionEl.textContent = caption;
      }
    }
  }

  function update() {
    const rawStart = getData().startDate;
    const startDate = new Date(rawStart);
    const now = new Date();
    syncStaticLabels(startDate, rawStart);

    const diff = getElapsedBreakdown(now, startDate);

    if (mode === 'elapsed') {
      syncCells(
        [
          { value: diff.years, label: diff.years === 1 ? 'ano' : 'anos' },
          { value: diff.months, label: diff.months === 1 ? 'mês' : 'meses' },
          { value: diff.days, label: diff.days === 1 ? 'dia' : 'dias' },
          { value: diff.hours, label: diff.hours === 1 ? 'hora' : 'horas' },
          { value: diff.minutes, label: diff.minutes === 1 ? 'minuto' : 'minutos' },
          { value: diff.seconds, label: diff.seconds === 1 ? 'segundo' : 'segundos' }
        ],
        ''
      );
      return;
    }

    if (mode === 'signals') {
      const totalDays = Math.floor(diff.totalSec / 86400);
      const totalHours = Math.floor(diff.totalSec / 3600);
      const heartbeatsMillions = (((diff.totalSec / 60) * 72) / 1_000_000).toFixed(1);

      syncCells(
        [
          { value: totalDays.toLocaleString('pt-PT'), label: 'pores do sol' },
          { value: totalHours.toLocaleString('pt-PT'), label: 'horas juntos' },
          { value: `${heartbeatsMillions}M`, label: 'batimentos' }
        ],
        'Estimativa simbólica a 72 batimentos por minuto.'
      );
      return;
    }

    const next = getNextAnniversary(now, startDate);
    const formattedTarget = Number.isNaN(next.targetDate.getTime())
      ? '31 de outubro'
      : fullDateFormatter.format(next.targetDate);

    syncCells(
      [
        { value: next.days, label: next.days === 1 ? 'dia' : 'dias' },
        { value: next.hours, label: next.hours === 1 ? 'hora' : 'horas' },
        { value: next.minutes, label: next.minutes === 1 ? 'minuto' : 'minutos' }
      ],
      `Contagem até ${formattedTarget}.`
    );
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!btn.dataset.mode || btn.dataset.mode === mode) return;
      mode = btn.dataset.mode;
      setUrlParam('contador', mode, 'elapsed');
      syncActiveTabUI();
      update();
    });
  });

  syncActiveTabUI();
  update();
  window.setInterval(update, 1000);
  return { refresh: update };
}
