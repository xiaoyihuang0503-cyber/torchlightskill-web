(() => {
  'use strict';
  const home = document.querySelector('.poe-home');
  if (!home) return;
  const guides = [...home.querySelectorAll('[data-guide]')];
  const memoryKey = 'poe2.home-guide.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(memoryKey)); } catch {}
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
  const persist = () => {
    try { localStorage.setItem(memoryKey, JSON.stringify(saved)); } catch {}
  };
  for (const guide of guides) {
    const data = saved[guide.dataset.guide] ||= { checks: {} };
    for (const panel of guide.querySelectorAll('[data-checklist]')) {
      const progress = panel.querySelector('.guide-progress');
      const boxes = [...panel.querySelectorAll('input[type=checkbox]')];
      function updateProgress() {
        const complete = boxes.filter(box => box.checked).length;
        progress.textContent = '已完成 ' + complete + ' / ' + boxes.length + ' 步';
      }
      for (const box of boxes) {
        box.checked = Boolean(data.checks[box.id]);
        box.addEventListener('change', () => {
          data.checks[box.id] = box.checked;
          updateProgress();
          persist();
        });
      }
      updateProgress();
    }
  }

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
    refresh().then(() => window.dispatchEvent(new Event('poe2:home-loaded')));
    setInterval(refresh, 300000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  } else {
    window.dispatchEvent(new Event('poe2:home-loaded'));
  }
})();
