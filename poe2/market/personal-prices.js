/* Personal prices for the static market. Only explicit edits are saved, on this device. */
(function (win) {
  'use strict';
  const prefix = 'poe2.prices.v1:';
  const originals = new WeakMap();
  const valid = n => Number.isFinite(n) && n >= 0;
  const finite = n => Number.isFinite(n) ? n : null;
  const rateItem = q => q.kind === 'rate' || q.name === '神圣石';
  const current = (row, season) => (!row.validity || row.validity === 'current') &&
    (!row.season || row.season === season);
  let active, dialog, onRecalc, installed = false;

  function read(key) {
    try {
      const data = JSON.parse(win.localStorage.getItem(key));
      if (data && typeof data === 'object' && !Array.isArray(data)) return new Map(Object.entries(data));
    } catch (_) { /* Storage can be disabled. Report a failed write in the editor. */ }
    return new Map();
  }

  function convert(value, unit, fx) {
    if (!valid(value)) return null;
    if (unit === 'D' || value === 0) return value;
    return fx > 0 ? finite(value / fx) : null;
  }

  function calculateRoute(route, prices) {
    // A partial basket never qualifies as a free ticket or a complete sale.
    function total(items, side, factor = 'qty') {
      if (!Array.isArray(items) || !items.length) return null;
      let sum = 0, counted = false;
      for (const item of items) {
        const n = item[factor];
        if (factor === 'rate' && n === 0) continue;
        const price = prices.get(item.name)?.[side];
        if (!valid(price) || !valid(n) || !n || (factor === 'rate' && n > 1)) return null;
        sum += price * n;
        counted = true;
      }
      return counted ? finite(sum) : null;
    }

    const options = (route.options || []).map(opt => {
      const costD = opt.complete === true ? total(opt.inputsRaw, 'buyD') : null;
      return { ...opt, costD, cost10D: costD == null ? null : finite(costD * 10),
        outputD: total(opt.outputsRaw, 'sellD') };
    });
    let best;
    for (const opt of options) {
      if (opt.costD != null && (!best || opt.costD < best.costD)) best = opt;
    }
    const grossD = total(route.drops, 'sellD', 'rate');
    const dph = best && grossD != null && valid(route.seconds) && route.seconds > 0
      ? finite((grossD - best.costD) * 3600 / route.seconds) : null;
    const notes = [route.note];
    if (best) notes.push('本机自填，按' + best.label + '计算，十轮按单价线性估算，未计档位和库存。');
    else notes.push('缺完整门票报价或必要开支。');
    const sales = options.filter(o => o.outputD != null)
      .map(o => o.label + ' ' + Number(o.outputD.toFixed(4)) + ' D');
    if (sales.length) notes.push('自填卖价，方案互斥，未计档位。' + sales.join('、') + '。');
    if (dph != null) notes.push('时薪按旧掉率与耗时估算，非实测。');
    else if (route.drops?.length && grossD == null) notes.push('缺掉落卖价或汇率，暂不估算时薪。');
    const inputs = best ? best.inputs || best.inputsRaw.map(i => i.name + ' × ' + i.qty).join(' + ') : route.inputs;
    return { ...route, options, inputs, costD: best?.costD ?? null, cost10D: best?.cost10D ?? null,
      grossD, dph, note: notes.filter(Boolean).join('') };
  }

  function apply(board) {
    board = originals.get(board) || board;
    active = null;
    if (!board?.season || !board.league || !current(board.edition || {}, board.season)) return board;
    const key = prefix + JSON.stringify([board.realm || 'cn', board.season, board.league]);
    const saved = read(key);
    const rate = saved.get('神圣石')?.ask;
    const fx = valid(rate) && rate > 0 ? rate : null;
    const prices = new Map();
    const quotes = (board.quotes || []).map((q, priceIndex) => {
      const row = saved.get(q.name);
      const isRate = rateItem(q);
      const unit = isRate ? 'E' : row?.unit;
      const usable = unit === 'D' || unit === 'E';
      const ask = isRate ? fx : usable && valid(row?.ask) ? row.ask : null;
      const bid = isRate ? fx : usable && valid(row?.bid) ? row.bid : null;
      const quote = { ...q, priceIndex };
      if (ask != null || bid != null) {
        const needFx = !isRate && unit === 'E' && !fx && (ask > 0 || bid > 0);
        Object.assign(quote, { ask, bid, unit, askQty: null, bidQty: null,
          time: null, state: ask == null || bid == null ? 'partial' : 'manual',
          note: needFx ? '本机自填，需补神圣石汇率。' : '本机自填，未计档位。',
          sellD: isRate ? null : convert(bid, unit, fx) });
      }
      prices.set(q.name, { ...quote, buyD: isRate ? null : convert(ask, unit, fx) });
      return quote;
    });
    const routes = (board.routes || []).map(r => current(r, board.season) ? calculateRoute(r, prices) : r);
    const community = (board.community || []).map(card => {
      if (card.validity !== 'current' || card.season !== board.season || !Array.isArray(card.prices)) return card;
      return { ...card, prices: card.prices.map(material => {
        const q = prices.get(material.name);
        if (!q) return material;
        const { ask, bid, unit, time, note, priceIndex } = q;
        return { ...material, ask, bid, unit, time, note, priceIndex };
      }) };
    });
    const result = { ...board, quotes, routes, community };
    originals.set(result, board);
    active = { key, quotes, league: board.league };
    return result;
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function edit(trigger, index) {
    const quote = active?.quotes[index];
    if (!quote || dialog?.open) return;
    const { key, league } = active;
    const isRate = rateItem(quote);
    if (!dialog) {
      dialog = el('dialog', 'gd-dialog');
      dialog.style.maxWidth = 'min(440px, calc(100vw - 24px))';
      dialog.setAttribute('aria-labelledby', 'personal-price-title');
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      });
      document.body.append(dialog);
    }
    const head = el('div', 'gd-dialog-head');
    const title = el('h2', 'gd-dialog-title', quote.name + ' · 自填报价');
    title.id = 'personal-price-title';
    const close = el('button', 'gd-dialog-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭报价');
    close.onclick = () => dialog.close();
    head.append(title, close);
    const form = el('form', 'gd-dialog-body');
    form.autocomplete = 'off';
    form.append(el('p', 'gd-dialog-goal', league + ' · 只保存在本浏览器，未计交易档位与库存。'));
    function field(label, input) {
      const wrapper = el('label', 'gd-sec', label);
      input.className = 'search-input';
      input.style.fontSize = '16px';
      wrapper.append(input);
      form.append(wrapper);
      return input;
    }
    function amount(label, value) {
      const input = el('input');
      input.type = 'number';
      input.inputMode = 'decimal';
      input.min = '0';
      input.step = 'any';
      input.placeholder = isRate ? '填写正数' : '留空表示未知';
      input.value = value ?? '';
      return field(label, input);
    }
    const unit = el('select');
    for (const [code, text] of [['D', 'D · 神圣石'], ['E', 'E · 崇高石']]) {
      const option = el('option', '', text);
      option.value = code;
      unit.append(option);
    }
    unit.value = isRate || quote.unit === 'E' ? 'E' : 'D';
    if (!isRate) field('买卖单价单位', unit);
    const ask = amount(isRate ? '1 D 能换多少 E' : '买入单价', quote.ask);
    const bid = isRate ? null : amount('卖出单价（卖不掉填 0）', quote.bid);
    const error = el('p', 'gd-dialog-goal');
    error.setAttribute('role', 'alert');
    const buttons = el('div');
    buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px';
    const save = el('button', 'btn-action is-primary', '保存到本机');
    const clear = el('button', 'btn-action', '清除本项');
    save.type = 'submit';
    clear.type = 'button';
    buttons.append(save, clear);
    form.append(error, buttons);
    function commit(value) {
      if (active?.key !== key) {
        error.textContent = '赛季已切换，请关闭后重新选择物品。';
        return;
      }
      const rows = read(key);
      if (value) rows.set(quote.name, value);
      else rows.delete(quote.name);
      try {
        if (rows.size) win.localStorage.setItem(key, JSON.stringify(Object.fromEntries(rows)));
        else win.localStorage.removeItem(key);
      } catch (_) {
        error.textContent = '浏览器未能保存，请允许本站使用本地存储或检查剩余空间。';
        return;
      }
      dialog.close();
      onRecalc();
    }
    form.onsubmit = event => {
      event.preventDefault();
      const buy = ask.value === '' ? null : ask.valueAsNumber;
      const sell = !bid || bid.value === '' ? null : bid.valueAsNumber;
      if (isRate ? !(buy > 0) : buy == null && sell == null) {
        error.textContent = isRate ? '汇率必须大于 0。' : '请至少填一项，或点清除本项。';
        ask.focus();
        return;
      }
      commit({ unit: unit.value, ask: buy, bid: isRate ? buy : sell });
    };
    clear.onclick = () => commit(null);
    dialog.onclose = () => {
      const target = trigger.isConnected ? trigger : document.querySelector('[data-price-index="' + index + '"]');
      target?.focus({ preventScroll: true });
    };
    dialog.replaceChildren(head, form);
    dialog.showModal();
    ask.focus();
  }

  function install(recalc) {
    onRecalc = recalc;
    if (installed) return;
    installed = true;
    document.addEventListener('click', event => {
      const trigger = event.target.closest?.('[data-price-index]');
      if (!trigger || !/^\d+$/.test(trigger.dataset.priceIndex)) return;
      event.preventDefault();
      edit(trigger, Number(trigger.dataset.priceIndex));
    });
  }
  win.PoePrices = Object.freeze({ apply, install });
})(window);
