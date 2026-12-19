(() => {
  'use strict';
  const source = document.currentScript;
  const mapUrl = new URL(source.dataset.items, source.src);
  const prices = window.Poe2ReferencePrices;
  if (!prices) return;
  const ttl = 4 * 3600000;
  const amountFormat = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 3 });
  let batch = null;
  let table = null;
  let timer;
  let request = 0;

  function fresh() {
    const age = Date.now() - Date.parse(batch?.asOf);
    return age >= 0 && age < ttl;
  }

  function stamp() {
    return fresh() ? batch.asOf : null;
  }

  function value(kind, name, id) {
    const group = kind === 'gem' ? 'gem' : 'currency';
    const match = table?.[group]?.[name];
    if (typeof match !== 'string' || (group === 'gem' && String(id) !== match)) return null;
    const href = group === 'gem' ? '/poe2/#/gem/' + match : '/poe2/currency/#/item/' + match;
    return { href, amount: fresh() ? prices.value(batch, group, match) : null, asOf: stamp() };
  }

  async function load(season, update) {
    const token = ++request;
    if (!season) {
      clearTimeout(timer);
      batch = table = null;
      return;
    }
    if (batch?.season !== season) {
      batch = table = null;
      clearTimeout(timer);
    }
    const mapping = table ? Promise.resolve(table) : fetch(mapUrl, {credentials: 'omit'})
      .then(response => {
        if (!response.ok) throw new Error('reference item map');
        return response.json();
      }).catch(() => null);
    const [candidate, map] = await Promise.all([prices.load(season), mapping]);
    if (token !== request) return;
    const prior = batch?.asOf;
    const previousTable = table;
    table = map?.season === season ? map : null;
    batch = table ? candidate : null;
    clearTimeout(timer);
    if (batch) timer = setTimeout(() => {
      batch = null;
      update();
    }, Math.max(0, Date.parse(batch.asOf) + ttl - Date.now()));
    if (prior !== batch?.asOf || previousTable !== table) update();
  }

  function ticketCost(option) {
    if (!fresh() || option.complete !== true || !Array.isArray(option.inputsRaw) || !option.inputsRaw.length) return null;
    let total = 0;
    const items = [];
    for (const item of option.inputsRaw) {
      const quote = value('ticket', item.name);
      if (quote?.amount == null || !Number.isSafeInteger(item.qty) || item.qty < 1) return null;
      total += quote.amount * item.qty;
      items.push({ name: item.name, quantity: item.qty, href: quote.href });
    }
    return { total, items, asOf: stamp() };
  }
  window.Poe2BoardReferences = Object.freeze({
    load, value, ticketCost, stamp,
    amount: n => amountFormat.format(n) + ' D',
    time: value => prices.time(value)
  });
})();
