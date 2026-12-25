import { getData } from './store.js';

export function initCounter() {
  const tabsWrap = document.getElementById('counter-tabs');
  const gridEl = document.getElementById('counter-grid');
  const captionEl = document.getElementById('counter-caption');
  const tabBtns = document.querySelectorAll('.segmented-btn');

  let mode = 'elapsed';
  let renderedMode = null;
  let cellRefs = [];

  function getElapsedBreakdown(now, startDate) {
    let years = now.getFullYear() - startDate.getFullYear();
    let months = now.getMonth() - startDate.getMonth();
    let days = now.getDate() - startDate.getDate();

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
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    return { years: Math.max(0, years), months, days, hours, minutes, seconds, totalSec };
  }

  function getNextAnniversary(now, startDate) {
    let targetYear = now.getFullYear();
    let target = new Date(targetYear, startDate.getMonth(), startDate.getDate(), 0, 0, 0);
    if (target <= now) {
      targetYear += 1;
      target = new Date(targetYear, startDate.getMonth(), startDate.getDate(), 0, 0, 0);
    }
    const diffSec = Math.max(0, Math.floor((target - now) / 1000));
    return {
      days: Math.floor(diffSec / 86400),
      hours: Math.floor((diffSec % 86400) / 3600),
      minutes: Math.floor((diffSec % 3600) / 60),
      targetYear
    };
  }

  function buildCells(items) {
    gridEl.innerHTML = '';
    cellRefs = items.map((item, idx) => {
      const cell = document.createElement('div');
      cell.className = 'counter-cell';
      cell.style.setProperty('--cell-index', String(idx));

      const valueEl = document.createElement('span');
      valueEl.className = 'counter-value';
      valueEl.textContent = String(item.value);

      const unitEl = document.createElement('span');
      unitEl.className = 'counter-unit';
      unitEl.textContent = item.label;

      cell.append(valueEl, unitEl);
      gridEl.appendChild(cell);
      return { valueEl, unitEl };
    });
    renderedMode = mode;
  }

  function syncCells(items, caption) {
    if (renderedMode !== mode || cellRefs.length !== items.length) {
      buildCells(items);
    } else {
      items.forEach((item, idx) => {
        const ref = cellRefs[idx];
        const nextVal = String(item.value);
        if (ref.valueEl.textContent !== nextVal) {
          ref.valueEl.textContent = nextVal;
          ref.valueEl.classList.remove('is-tick');
          void ref.valueEl.offsetWidth;
          ref.valueEl.classList.add('is-tick');
        }
        if (ref.unitEl.textContent !== item.label) {
          ref.unitEl.textContent = item.label;
        }
      });
    }

    if (captionEl.textContent !== caption) {
      captionEl.textContent = caption;
    }
  }

  function update() {
    const startDate = new Date(getData().startDate);
    const now = new Date();
    const diff = getElapsedBreakdown(now, startDate);

    if (mode === 'elapsed') {
      syncCells(
        [
          { value: diff.years, label: diff.years === 1 ? 'ano' : 'anos' },
          { value: diff.months, label: diff.months === 1 ? 'mês' : 'meses' },
          { value: diff.days, label: diff.days === 1 ? 'dia' : 'dias' },
          { value: String(diff.hours).padStart(2, '0'), label: 'horas' },
          { value: String(diff.minutes).padStart(2, '0'), label: 'minutos' },
          { value: String(diff.seconds).padStart(2, '0'), label: 'segundos' }
        ],
        'A contar sem pausa desde 31 de outubro de 2025.'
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
        'Estimativa simbólica dos batimentos cardíacos desde o nosso dia.'
      );
      return;
    }

    const next = getNextAnniversary(now, startDate);
    syncCells(
      [
        { value: next.days, label: 'dias' },
        { value: String(next.hours).padStart(2, '0'), label: 'horas' },
        { value: String(next.minutes).padStart(2, '0'), label: 'minutos' }
      ],
      `Falta este tempo para celebrarmos 31 de outubro de ${next.targetYear}.`
    );
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      if (tabsWrap && btn.dataset.index !== undefined) {
        tabsWrap.style.setProperty('--tab-index', btn.dataset.index);
      }
      tabBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      update();
    });
  });

  update();
  window.setInterval(update, 1000);
  return { refresh: update };
}
