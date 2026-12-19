(() => {
  'use strict';
  const home = document.querySelector('.poe-home');
  if (!home) return;
  const guides = [...home.querySelectorAll('[data-guide]')];
  const choices = [...home.querySelectorAll('[data-choose-guide]')];
  const memoryKey = 'poe2.home-guide.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(memoryKey)); } catch {}
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
  const persist = () => {
    try { localStorage.setItem(memoryKey, JSON.stringify(saved)); } catch {}
  };
  function setGuide(id) {
    for (const guide of guides) guide.hidden = guide.dataset.guide !== id;
    for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.dataset.chooseGuide === id));
  }
  function readGuide() {
    const requested = new URLSearchParams(location.search).get('guide');
    setGuide(guides.some(guide => guide.dataset.guide === requested) ? requested : guides[0].dataset.guide);
  }
  function updateProgress(guide, mode, progress) {
    const panel = guide.querySelector('[data-checklist="' + mode + '"]');
    const boxes = [...panel.querySelectorAll('input[type=checkbox]')];
    const complete = boxes.filter(box => box.checked).length;
    progress.textContent = '已完成 ' + complete + ' / ' + boxes.length + ' 步';
  }
  for (const guide of guides) {
    const id = guide.dataset.guide;
    const modeButtons = [...guide.querySelectorAll('[data-mode-choice]')];
    const modes = [...guide.querySelectorAll('[data-checklist]')];
    const progress = guide.querySelector('.guide-progress');
    const data = saved[id] ||= { mode: modes[0].dataset.checklist, checks: {} };
    function setMode(mode) {
      if (!modes.some(panel => panel.dataset.checklist === mode)) mode = modes[0].dataset.checklist;
      data.mode = mode;
      for (const panel of modes) panel.hidden = panel.dataset.checklist !== mode;
      for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.modeChoice === mode));
      updateProgress(guide, mode, progress);
    }
    for (const box of guide.querySelectorAll('input[type=checkbox]')) {
      box.checked = Boolean(data.checks[box.id]);
      box.addEventListener('change', () => {
        data.checks[box.id] = box.checked;
        updateProgress(guide, data.mode, progress);
        persist();
      });
    }
    for (const button of modeButtons) button.addEventListener('click', () => {
      setMode(button.dataset.modeChoice);
      persist();
    });
    setMode(data.mode);
  }
  for (const choice of choices) choice.addEventListener('click', () => {
    if (choice.getAttribute('aria-pressed') === 'true') return;
    const url = new URL(location.href);
    const id = choice.dataset.chooseGuide;
    if (id === guides[0].dataset.guide) url.searchParams.delete('guide');
    else url.searchParams.set('guide', id);
    history.pushState(history.state, '', url);
    setGuide(id);
  });
  window.addEventListener('popstate', readGuide);
  readGuide();

  const season = document.querySelector('[data-catalog]').dataset.catalog;
  const prices = window.Poe2ReferencePrices;
  const format = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 3 });
  let expiry;
  let generation = 0;
  let asOf = null;
  let priceStatus = '';
  function showPrices(batch, unavailable) {
    priceStatus = unavailable;
    for (const guide of guides) {
      let hasGemPrice = false;
      for (const row of guide.querySelectorAll('[data-gem]')) {
        const price = prices.value(batch, 'gem', row.dataset.gem);
        row.querySelector('[data-gem-price]').textContent = price === null ? '—' : format.format(price) + ' D';
        hasGemPrice ||= price !== null;
      }
      const ticket = prices.value(batch, 'currency', guide.dataset.ticket);
      const total = ticket === null ? null : ticket * Number(guide.dataset.quantity);
      const stamp = guide.querySelector('[data-sample-time]');

      guide.querySelector('[data-ticket-price]').textContent = total === null ? '—' : '约 ' + format.format(total) + ' D';
      guide.querySelector('[data-sample-state]').textContent = hasGemPrice || ticket !== null ? '采集时间' : unavailable;
      stamp.hidden = !hasGemPrice && ticket === null;
      if (!stamp.hidden) {
        stamp.dateTime = batch.asOf;
        stamp.textContent = prices.time(batch.asOf);
      }
    }
  }
  function clearExpired() {
    asOf = null;
    showPrices(null, '参考估价已过期');
  }
  async function refresh() {
    const request = ++generation;
    const batch = await prices.load(season);
    if (generation !== request) return;
    clearTimeout(expiry);
    if (!batch) {
      const expired = asOf && Date.now() - Date.parse(asOf) >= 4 * 3600000;
      asOf = null;
      showPrices(null, expired || priceStatus === '参考估价已过期' ?
        '参考估价已过期' : '暂无有效参考估价');
      return;
    }
    asOf = batch.asOf;
    showPrices(batch, '暂无有效参考估价');
    expiry = setTimeout(clearExpired, Math.max(0, Date.parse(asOf) + 4 * 3600000 - Date.now()));
  }
  if (prices) {
    refresh();
    setInterval(refresh, 300000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  }
})();
