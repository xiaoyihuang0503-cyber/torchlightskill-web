/* 流放之路 2 国服 · 「刷什么」快捷功能区独立脚本（shelf.js）
   暴露 window.renderShelf(container, items, onSelect)
   纯 DOM 构建、零联网、零假报价/营销标签、未匹配目标自动跳过 */
(function (win) {
  'use strict';

  var SLOTS = [
    { action: '定向刷票', targetName: '胜利的命运', tone: 'primary' },
    { action: '自己做', targetName: '完美健壮符文', tone: 'craft' },
    { action: '跟灵找怪', targetName: '狐狸雕像', tone: 'spirit' }
  ];

  var SAFE_ICON_RE = /^(?:\.\/|\.\.\/|\/)?(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|png|jpg|jpeg|svg)$/;

  function cleanStr(val) {
    return typeof val === 'string' ? val.trim() : '';
  }

  function safeIconPath(icon) {
    var s = cleanStr(icon);
    if (!s || s.indexOf('//') !== -1 || s.indexOf('..', 2) !== -1) return null;
    if (s.indexOf('..') !== -1 && s.slice(0, 3) !== '../') return null;
    return SAFE_ICON_RE.test(s) ? s : null;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function buildArt(item) {
    var box = el('span', 'poe-shelf-art');
    box.setAttribute('aria-hidden', 'true');
    var fallbackChar = (cleanStr(item.name) || '通').slice(0, 1);
    var src = safeIconPath(item.icon);

    if (!src) {
      box.appendChild(el('span', 'poe-shelf-fallback', fallbackChar));
      return box;
    }

    var img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'eager';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', function () {
      clearNode(box);
      box.appendChild(el('span', 'poe-shelf-fallback', fallbackChar));
    });
    box.appendChild(img);
    return box;
  }

  function renderShelf(container, items, onSelect) {
    if (!container || container.nodeType !== 1) return;
    clearNode(container);

    if (!Array.isArray(items) || !items.length) {
      container.hidden = true;
      return;
    }

    var byName = Object.create(null);
    for (var i = 0; i < items.length; i++) {
      var raw = items[i];
      if (!raw || typeof raw !== 'object') continue;
      var name = cleanStr(raw.name);
      var id = cleanStr(raw.id);
      if (!name || !id) continue;
      if (!byName[name]) {
        byName[name] = {
          id: id,
          name: name,
          icon: cleanStr(raw.icon)
        };
      }
    }

    var matched = [];
    for (var j = 0; j < SLOTS.length; j++) {
      var slot = SLOTS[j];
      var found = byName[slot.targetName];
      if (found) {
        matched.push({
          action: slot.action,
          tone: slot.tone,
          item: found
        });
      }
    }

    if (!matched.length) {
      container.hidden = true;
      return;
    }

    container.hidden = false;

    var root = el('section', 'poe-shelf');
    root.setAttribute('aria-label', '刷什么快捷入口');

    var head = el('div', 'poe-shelf-head');
    head.append(
      el('span', 'poe-shelf-label', '刷什么'),
      el('span', 'poe-shelf-rule'),
      el('span', 'poe-shelf-hint', '点选目标直接看刷法')
    );

    var grid = el('div', 'poe-shelf-grid');
    grid.dataset.count = String(matched.length);

    matched.forEach(function (entry) {
      var btn = el('button', 'poe-shelf-card');
      btn.type = 'button';
      btn.dataset.tone = entry.tone;
      btn.dataset.itemId = entry.item.id;
      btn.setAttribute('aria-label', entry.action + '：' + entry.item.name + '，点击查看攻略');

      var copy = el('span', 'poe-shelf-copy');
      copy.append(
        el('span', 'poe-shelf-action', entry.action),
        el('span', 'poe-shelf-item', entry.item.name)
      );

      var arrow = el('span', 'poe-shelf-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');

      btn.append(buildArt(entry.item), copy, arrow);
      btn.addEventListener('click', function () {
        if (typeof onSelect === 'function') {
          onSelect(entry.item.id);
        }
      });

      grid.appendChild(btn);
    });

    root.append(head, grid);
    container.appendChild(root);
  }

  win.renderShelf = renderShelf;
})(window);

;
/* 流放之路 2 国服 · 高价值通货图鉴页运行时
   静态无依赖、零内嵌模拟数据、DOM API 防 XSS、报价时效与赛季失效防护 */
(function () {
  'use strict';

  const EXPECTED_SEASON = '瓦尔克拉斯征服者';
  const DATA_URL = './data.json?v=6ad45b424c';
  const PULSE_URL = '../market/pulse.json';
  const THEME_KEY = 'poe.theme';
  const PIN_PREFIX = 'poe2.currency.pins.v1:';
  const LOCAL_PRICE_PREFIX = 'poe2.currency.local.v1:';
  const PRICE_TTL_MS = 4 * 60 * 60 * 1000;
  const FUTURE_SKEW_MS = 10 * 60 * 1000; // 10 minutes tolerance
  const PULSE_TTL_MS = 48 * 60 * 60 * 1000;
  const FRESHNESS_TICK_MS = 60 * 1000;
  const SAFE_ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
  const SAFE_ICON_RE = /^(?:\.\/)?[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*\.(?:webp|png|jpg|jpeg|svg)$/;
  const HAS_TIME_RE = /[T ]\d{2}:\d{2}/;

  const VALID_METHODS = new Set(['定向', '随机', '合成', '兑换']);

  /* ===== DOM Refs ===== */
  const els = {
    seasonTag: document.getElementById('seasonTag'),
    checkedMeta: document.getElementById('checkedMeta'),
    refreshBtn: document.getElementById('refreshBtn'),
    themeToggle: document.getElementById('themeToggle'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    categoryTabs: document.getElementById('categoryTabs'),
    methodGroup: document.getElementById('methodGroup'),
    alertStack: document.getElementById('alertStack'),
    pinnedStrip: document.getElementById('pinnedStrip'),
    pinnedTitle: document.getElementById('pinnedTitle'),
    pinnedList: document.getElementById('pinnedList'),
    clearPinsBtn: document.getElementById('clearPinsBtn'),
    ledgerSummary: document.getElementById('ledgerSummary'),
    clearLocalPricesBtn: document.getElementById('clearLocalPricesBtn'),
    ledgerBody: document.getElementById('ledgerBody'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    detailDrawer: document.getElementById('detailDrawer'),
    drawerIcon: document.getElementById('drawerIcon'),
    drawerTitle: document.getElementById('drawerTitle'),
    drawerMethod: document.getElementById('drawerMethod'),
    drawerCategory: document.getElementById('drawerCategory'),
    drawerRoute: document.getElementById('drawerRoute'),
    drawerPinBtn: document.getElementById('drawerPinBtn'),
    drawerCopyLinkBtn: document.getElementById('drawerCopyLinkBtn'),
    drawerCloseBtn: document.getElementById('drawerCloseBtn'),
    drawerBody: document.getElementById('drawerBody'),
    priceModalBackdrop: document.getElementById('priceModalBackdrop'),
    priceModal: document.getElementById('priceModal'),
    priceModalTitle: document.getElementById('priceModalTitle'),
    priceModalSub: document.getElementById('priceModalSub'),
    priceModalClose: document.getElementById('priceModalClose'),
    priceModalForm: document.getElementById('priceModalForm'),
    modalSellInput: document.getElementById('modalSellInput'),
    modalCostInput: document.getElementById('modalCostInput'),
    modalPriceHint: document.getElementById('modalPriceHint'),
    modalPriceError: document.getElementById('modalPriceError'),
    modalClearBtn: document.getElementById('modalClearBtn'),
    modalCancelBtn: document.getElementById('modalCancelBtn'),
    toast: document.getElementById('toast')
  };

  /* ===== State ===== */
  const state = {
    loading: true,
    error: null,
    season: '',
    checkedAt: '',
    seasonValid: false,
    pulsePending: true,
    cacheStatus: '',
    storageSeason: '',
    seasonReason: '',
    activeSeason: EXPECTED_SEASON,
    items: [],
    itemById: new Map(),
    itemByName: new Map(),
    categories: [],
    category: 'all',
    method: 'all',
    query: '',
    pins: [],
    localPrices: Object.create(null), // { [id]: { sellD: number|null, costD: number|null, updatedAt: number } }
    storageOk: true,
    openItemId: null,
    openMaterials: new Set(),
    modalItemId: null,
    lastFocused: null,
    modalLastFocused: null,
    nowMs: Date.now()
  };

  let toastTimer = null;
  let loadSeq = 0;

  /* ===== Safe Helpers ===== */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function cleanStr(val) {
    return typeof val === 'string' ? val.trim() : '';
  }

  function isValidAmount(v) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e9;
  }

  function parseOptionalAmount(raw) {
    const s = cleanStr(String(raw ?? ''));
    if (s === '') return { ok: true, value: null };
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0 || n > 1e9) {
      return { ok: false, error: '请输入大于等于 0 的有效数字（支持 0）' };
    }
    return { ok: true, value: n };
  }

  function fmtNum(n, maxDec) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
    let dec = maxDec === undefined ? 2 : maxDec;
    if (n !== 0 && Math.abs(n) < 0.01) {
      dec = Math.min(6, Math.max(dec, 1 - Math.floor(Math.log10(Math.abs(n)))));
    }
    const fixed = Number(n.toFixed(dec));
    const norm = Object.is(fixed, -0) ? 0 : fixed;
    return norm.toLocaleString('zh-CN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dec
    });
  }

  function fmtD(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return '未报价';
    return (n > 0 && n < 0.0001 ? '<0.0001' : fmtNum(n, n < 0.1 ? 4 : n < 1 ? 3 : 2)) + ' D';
  }

  function parseAsOfMs(asOf) {
    if (typeof asOf === 'number' && Number.isFinite(asOf) && asOf > 0) {
      return asOf;
    }
    if (typeof asOf === 'string') {
      const s = asOf.trim();
      if (!s || !HAS_TIME_RE.test(s)) return NaN;
      return Date.parse(s);
    }
    return NaN;
  }

  function formatAgeShort(ageMs) {
    if (!Number.isFinite(ageMs)) return '';
    if (ageMs < 60000) return '刚刚';
    const mins = Math.floor(ageMs / 60000);
    if (mins < 60) return mins + ' 分钟前';
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hours < 24) return remMins > 0 ? hours + ' 小时 ' + remMins + ' 分前' : hours + ' 小时前';
    const days = Math.floor(hours / 24);
    return days + ' 天前';
  }

  function safeIconPath(icon) {
    const s = cleanStr(icon);
    if (!s || s.includes('..') || !SAFE_ICON_RE.test(s)) return null;
    return s;
  }

  function renderIconInto(container, item) {
    clearNode(container);
    const fallback = (cleanStr(item.name) || '通').slice(0, 1);
    const src = safeIconPath(item.icon);
    if (!src) {
      container.textContent = fallback;
      return;
    }
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', function () {
      clearNode(container);
      container.textContent = fallback;
    });
    container.appendChild(img);
  }

  function showToast(msg) {
    els.toast.textContent = String(msg);
    els.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2200);
  }

  function copyText(text, successMsg) {
    const done = function () {
      showToast(successMsg || '已复制');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onDone) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onDone();
    } catch (_) {
      showToast('复制失败，请手动复制');
    }
  }

  /* ===== Theme ===== */
  function applyTheme(dark) {
    const theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    els.themeToggle.textContent = dark ? '☀ 浅色' : '☾ 深色';
    els.themeToggle.setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) {
      // ignore
    }
  }

  /* ===== Storage ===== */
  function storageScope() {
    return state.season || EXPECTED_SEASON;
  }

  function loadLocalState() {
    const scope = storageScope();
    // A denied storage write must not silently throw away this tab's edits on refresh.
    if (!state.storageOk && state.storageSeason === scope) return;
    state.storageSeason = scope;
    state.pins = [];
    state.localPrices = Object.create(null);
    try {
      const rawPins = localStorage.getItem(PIN_PREFIX + scope);
      if (rawPins) {
        const parsed = JSON.parse(rawPins);
        if (Array.isArray(parsed)) {
          state.pins = parsed.filter(function (id) {
            return typeof id === 'string' && state.itemById.has(id);
          });
        }
      }
      const rawPrices = localStorage.getItem(LOCAL_PRICE_PREFIX + scope);
      if (rawPrices) {
        const parsed = JSON.parse(rawPrices);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          Object.keys(parsed).forEach(function (id) {
            if (!state.itemById.has(id)) return;
            const entry = parsed[id];
            if (!entry || typeof entry !== 'object') return;
            const sellD = isValidAmount(entry.sellD) ? entry.sellD : null;
            const costD = isValidAmount(entry.costD) ? entry.costD : null;
            if (sellD !== null || costD !== null) {
              state.localPrices[id] = {
                sellD: sellD,
                costD: costD,
                updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now()
              };
            }
          });
        }
      }
    } catch (_) {
      state.storageOk = false;
    }
  }

  function savePins() {
    try {
      localStorage.setItem(PIN_PREFIX + storageScope(), JSON.stringify(state.pins));
    } catch (_) {
      state.storageOk = false;
    }
  }

  function saveLocalPrices() {
    try {
      localStorage.setItem(LOCAL_PRICE_PREFIX + storageScope(), JSON.stringify(state.localPrices));
    } catch (_) {
      state.storageOk = false;
    }
  }

  /* ===== Pricing & Ranking Core ===== */
  function ingredientQuotes(item, nowMs, allowSnapshot) {
    // Only explicit one-round inputs count. Do not recurse into other recipes
    // or mistake a ticket earned at the end of a run for the price to enter it.
    return item.materials.filter(m => m.priceInput).map(m => {
      const target = !m.manualOnly && state.itemByName.get(m.name);
      const sale = target && target.id !== item.id ? resolvePricing(target, nowMs, true) : null;
      const embedded = !m.manualOnly && allowSnapshot && isValidAmount(m.unitD) ? m.unitD : null;
      const unit = sale && sale.effectiveSellD !== null ? sale.effectiveSellD : embedded;
      return { name: m.name, count: m.count, unit: unit, manualOnly: m.manualOnly, local: !!sale && sale.sellSource === 'local' };
    });
  }

  function sumIngredients(parts) {
    if (!parts.length || parts.some(p => !Number.isSafeInteger(p.count) || p.count <= 0 || !isValidAmount(p.unit))) return null;
    const total = parts.reduce((n,p) => n + p.count * p.unit, 0);
    return isValidAmount(total) ? Number(total.toPrecision(14)) : null;
  }

  function resolvePricing(item, nowMs, unitOnly) {
    const local = state.localPrices[item.id] || null;
    const localSellD = local && isValidAmount(local.sellD) ? local.sellD : null;
    const localCostD = local && isValidAmount(local.costD) ? local.costD : null;

    const publicSellD = isValidAmount(item.sellD) ? item.sellD : null;
    const publicCostD = isValidAmount(item.costD) ? item.costD : null;
    const asOfMs = parseAsOfMs(item.asOf);
    const ageMs = Number.isFinite(asOfMs) ? nowMs - asOfMs : NaN;
    const isFresh = Number.isFinite(ageMs) && ageMs >= -FUTURE_SKEW_MS && ageMs < PRICE_TTL_MS;

    let publicState = 'missing';
    if (publicSellD !== null) {
      if (!state.seasonValid && !state.activeSeason) {
        publicState = 'unconfirmed';
      } else if (!state.seasonValid) {
        publicState = 'season-expired';
      } else if (!Number.isFinite(asOfMs)) {
        publicState = 'missing-time';
      } else if (!isFresh) {
        publicState = 'stale';
      } else {
        publicState = 'live';
      }
    }

    let effectiveSellD = null;
    let sellSource = publicState;
    if (localSellD !== null && state.seasonValid) {
      effectiveSellD = localSellD;
      sellSource = 'local';
    } else if (publicState === 'live') {
      effectiveSellD = publicSellD;
      sellSource = 'public';
    }

    const parts = unitOnly ? [] : ingredientQuotes(item, nowMs, state.seasonValid && isFresh);
    const calculated = sumIngredients(parts);
    let effectiveCostD = null;
    let costSource = 'none';
    if (localCostD !== null && state.seasonValid) {
      effectiveCostD = localCostD;
      costSource = 'local';
    } else if (state.seasonValid && calculated !== null) {
      effectiveCostD = calculated;
      costSource = 'materials';
    } else if (!unitOnly && !parts.length && publicCostD !== null && state.seasonValid && isFresh) {
      effectiveCostD = publicCostD;
      costSource = 'public';
    }

    return {
      parts: parts,
      publicSellD: publicSellD,
      publicCostD: publicCostD,
      asOfMs: asOfMs,
      ageMs: ageMs,
      isFresh: isFresh,
      publicState: publicState,
      localSellD: localSellD,
      localCostD: localCostD,
      effectiveSellD: effectiveSellD,
      sellSource: sellSource,
      effectiveCostD: effectiveCostD,
      costSource: costSource,
      hasLocalOverride: localSellD !== null || localCostD !== null
    };
  }


  /* ===== Personal run book. Never mix these cash results with price estimates. ===== */
  const RUN_ROOT = 'poe2.currency.runs.v1:';
  const RUN_CLOCK = 'poe2.currency.timer.v1:';
  const runDialog = document.getElementById('runLog');
  const runForm = document.getElementById('runForm');
  const timeBtn = document.getElementById('runTimer');
  const runClock = document.getElementById('runClock');
  const runSave = document.getElementById('runSave');
  const resumeBtn = document.getElementById('resumeRun');
  const runFeedback = document.getElementById('runFeedback');
  const runHint = document.getElementById('runsHint');
  const runPriceButton = document.getElementById('sortPrice');
  const runHourButton = document.getElementById('sortRuns');
  const allRuns = new Map();
  const runDrafts = new Map();
  let bookSeason = '';
  let bookWritable = true;
  let byRuns = false;
  let runItem = null;
  let currentClock = null;
  let clockHandle = null;
  const runKey = id=>RUN_ROOT+bookSeason+':'+id;
  function goodBatch(v){
    return !!v && Number.isSafeInteger(v.rounds) && v.rounds>0 && v.rounds<=100000 &&
      Number.isFinite(v.minutes) && v.minutes>=0.001 && v.minutes<=1e6 &&
      isValidAmount(v.sold) && isValidAmount(v.spent) && typeof v.first==='boolean' &&
      Number.isSafeInteger(v.at) && v.at>0;
  }
  function restoreRunBook() {
    const scope=storageScope();
    if (bookSeason===scope)return;
    if(runDialog.open)runDialog.close();
    bookSeason=scope;
    currentClock=null;
    allRuns.clear();runDrafts.clear();bookWritable=true;
    try {
      for(let i=0;i<localStorage.length;i++){
        const k = localStorage.key(i);
        if (!k || !k.startsWith(runKey('')))continue;
        const id=k.substring(runKey('').length);
        if(!state.itemById.has(id))continue;
        try{
          const rows=JSON.parse(localStorage.getItem(k));
          if(Array.isArray(rows))allRuns.set(id,rows.filter(goodBatch));
        }catch(_){ /* Ignore an invalid record only for this item. */ }
      }
    } catch(_){ bookWritable=false; }
    try{
      const clock=JSON.parse(sessionStorage.getItem(RUN_CLOCK+bookSeason));
      if(clock && state.itemById.has(clock.id) && Number.isSafeInteger(clock.start) &&
          clock.start>0 && clock.start<=Date.now())currentClock=clock;
    } catch(_){}
    drawTimer();
  }
  function writeRows(id,rows) {
    allRuns.set(id,rows);
    try{
      if(rows.length)localStorage.setItem(runKey(id),JSON.stringify(rows));
      else localStorage.removeItem(runKey(id));
    }catch(_){ bookWritable=false; }
  }
  window.addEventListener('storage',event=>{
    if(!bookSeason || !event.key || !event.key.startsWith(runKey('')))return;
    const id=event.key.substring(runKey('').length);
    if(!state.itemById.has(id))return;
    try{
      const list=JSON.parse(event.newValue || '[]');
      if(!Array.isArray(list))return;
      allRuns.set(id,list.filter(goodBatch));
      if (runDialog.open && runItem===id)showRunStats();
      renderAll(true);
    }catch(_){}
  });
  function runSummary(id) {
    const rows=(allRuns.get(id)||[]).filter(r=>!r.first);
    if(!rows.length)return null;
    let rounds=0,minutes=0,net=0;
    for(const r of rows) {
      rounds+=r.rounds;minutes+=r.minutes;
      net+=r.sold-r.spent;
    }
    net=Number(net.toFixed(8));
    const hourly=Number((net*60/minutes).toFixed(8));
    return {rounds,minutes,net,hourly,average:minutes/rounds};
  }
  function signedD(n) {
    const v=Number(n.toFixed(8));
    return (v<0?'−':v>0?'+':'')+fmtNum(Math.abs(v),Math.abs(v)<.01?8:2)+' D';
  }
  function shortTime(t) {
    if (t<1) return fmtNum(t*60,1)+' 秒';
    return fmtNum(t,2)+' 分';
  }
  function runCell(stat,hasFirst) {
    const cell=el('div','cell-price');
    const val=el('div','price-figure num');
    const meta=el('div','price-meta num');
    if (stat) {
      val.textContent=signedD(stat.hourly)+'/时';
      val.classList.add(stat.hourly<0?'run-loss':'run-gain');
      meta.textContent=stat.rounds+' 轮 · '+shortTime(stat.average)+'/轮';
    }else{
      val.classList.add('is-missing');
      val.textContent=state.seasonValid?(hasFirst?'只有首通':'暂无记录'):'暂停排行';
      meta.textContent=state.seasonValid?(hasFirst?'不计入时薪':'记录实际收支'):'仅供参考';
    }
    cell.append(val,meta);
    return cell;
  }
  function setRunMode(next) {
    byRuns=next;
    runPriceButton.setAttribute('aria-pressed',String(!next));
    runPriceButton.textContent=next?'单件价':'单件价 ↓';
    runHourButton.setAttribute('aria-pressed',String(next));
    runHourButton.textContent=next?'实刷时薪 ↓':'实刷时薪';
    document.getElementById('priceHeading').textContent=next?'净时薪 (D/时)':'单件价 (D)';
    document.getElementById('bulkOpen').hidden=next;
    runHint.hidden=!next;
    renderAll(true);
  }
  runPriceButton.addEventListener('click',()=>setRunMode(false));
  runHourButton.addEventListener('click',()=>setRunMode(true));
  function drawTimer() {
    const item=currentClock && state.itemById.get(currentClock.id);
    resumeBtn.hidden=!item;
    if (clockHandle)clearInterval(clockHandle);
    clockHandle=null;
    const self=!!item && runItem===currentClock.id;
    timeBtn.disabled=!!item&&!self;
    timeBtn.textContent=self?'结束计时':'开始计时';
    const tick=()=>{
      if(!item) {runClock.textContent='从买票、找图时开始，打完回城后停止';return;}
      const sec=Math.max(0,Math.floor((Date.now()-currentClock.start)/1000));
      const clock=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':');
      resumeBtn.textContent='计时中　'+item.name+'　'+clock+'　返回记账 →';
      runClock.textContent=self ? clock+' · 关掉面板仍会计时' : item.name+'正在计时';
    };
    tick();if(item)clockHandle=setInterval(tick,1000);
  }
  function writeClock(clock) {
    currentClock=clock;
    try{
      if(clock)sessionStorage.setItem(RUN_CLOCK+bookSeason,JSON.stringify(clock));
      else sessionStorage.removeItem(RUN_CLOCK+bookSeason);
    }catch(_){}
    drawTimer();previewBatch();
  }
  function readBatch() {
    const form=runForm.elements;
    const candidate={rounds:form.rounds.valueAsNumber,minutes:form.minutes.valueAsNumber,
      spent:form.spent.valueAsNumber,sold:form.sold.valueAsNumber,first:form.first.checked,at:Date.now()};
    return goodBatch(candidate)?candidate:null;
  }
  function previewBatch() {
    const current=readBatch();
    const out=document.getElementById('runPreview');
    const self=currentClock && currentClock.id===runItem;
    const enabled=state.seasonValid && !state.pulsePending;
    runSave.disabled=!enabled || !current || !!self;
    timeBtn.disabled=(!enabled && !self) || (!!currentClock && !self);
    runForm.elements.minutes.readOnly=!!self;
    out.classList.remove('run-loss','run-gain');
    if(!enabled) out.textContent='赛季暂未确认或攻略已经过期，停止新增和排行。';
    else if(self)out.textContent='结束计时后，自动填入本批总耗时。';
    else if(!current)out.textContent='填这整批的收支和时间。没花钱或没卖出就填 0。';
    else {
      const net=current.sold-current.spent;
      out.textContent='本批净收入 '+signedD(net)+'　'+(current.first?'含首通，不排行':signedD(net*60/current.minutes)+'/时');
      out.classList.add(net<0?'run-loss':'run-gain');
    }
  }
  timeBtn.addEventListener('click',()=>{
    if(!runItem)return;
    if (!currentClock) {
      if(!state.seasonValid)return;
      writeClock({id:runItem,start:Date.now()});
    } else if (currentClock.id===runItem) {
      const ms=Date.now()-currentClock.start;
      runForm.elements.minutes.value= ms>=1000?String(Number((ms/60000).toFixed(6))):'';
      writeClock(null);
      runFeedback.textContent=ms<1000?'计时不足 1 秒，请手填。':'已填入计时，可手动修正。';
    }
  });
  function showRunStats() {
    const hist=document.getElementById('runHistory');
    const total=document.getElementById('runAggregate');
    const list=allRuns.get(runItem)||[];
    const stat=runSummary(runItem);
    total.replaceChildren();
    if(stat){
      total.append(el('b','num '+(stat.net<0?'run-loss':'run-gain'),signedD(stat.hourly)+'/时'),
        el('span','',stat.rounds+' 轮 · 共 '+shortTime(stat.minutes)+' · 平均 '+shortTime(stat.average)+'/轮'),
        el('span','', '累计净收入 '+signedD(stat.net)+'，首通批次不计入。'));
    } else total.append(el('span','',list.length?'目前只有首通记录。复刷时请单独记一批。':'用实际卖出的收入减掉门票和耗材，再按总耗时折算。'));
    hist.replaceChildren();
    if(!list.length)return;
    hist.appendChild(el('h3','', '已记 '+list.length+' 批'));
    const details=el('div','run-batches');
    list.forEach((r,i)=>{
      const row=el('div','run-row');
      const summary=el('div','');
      const date=new Date(r.at);
      summary.append(el('strong','', (r.first?'首通 · ':'')+date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'　'+r.rounds+' 轮 · '+shortTime(r.minutes)),
        el('small','', '收入 '+fmtD(r.sold)+'　开销 '+fmtD(r.spent)+'　净 '+signedD(r.sold-r.spent)));
      const btn=el('button','text-btn','移除');btn.type='button';
      btn.addEventListener('click',()=>{
        if (!btn.hasAttribute('data-confirm')) {
          btn.dataset.confirm='yes';btn.textContent='确认移除';
          btn.addEventListener('blur',()=>{delete btn.dataset.confirm;btn.textContent='移除';},{once:true});
          return;
        }
        writeRows(runItem,list.filter((_,j)=>i!==j));showRunStats();
        runFeedback.textContent=bookWritable?'已移除该批。':'只在本页移除了该批，浏览器存储受限。';
        renderAll(true);
      });
      row.append(summary,btn);details.appendChild(row);
    });
    hist.appendChild(details);
  }
  function showBook(id) {
    const item=state.itemById.get(id);
    if(!item)return;
    runItem=id;
    runForm.reset();
    const draft=runDrafts.get(id);
    runForm.elements.first.checked=item.route.startsWith('首通') && !allRuns.get(id)?.length;
    runForm.elements.rounds.value='1';
    if(draft) {
      for(const key of ['rounds','minutes','sold','spent'])runForm.elements[key].value=draft[key];
      runForm.elements.first.checked=draft.first;
    }
    document.getElementById('runTitle').textContent=item.name;
    document.getElementById('runLabel').textContent=storageScope()+' · 本机实刷记录';
    runFeedback.textContent=bookWritable?'':'存储受限，刷新可能丢失记录。';
    showRunStats();drawTimer();previewBatch();
    runDialog.showModal();
    runDialog.scrollTop=0;
    document.getElementById('runClose').focus({preventScroll:true});
  }
  runDialog.addEventListener('close',()=>{
    if(!runItem)return;
    const f=runForm.elements;
    runDrafts.set(runItem,{rounds:f.rounds.value,minutes:f.minutes.value,sold:f.sold.value,spent:f.spent.value,first:f.first.checked});
    runItem=null;
    drawTimer();
  });
  document.getElementById('runClose').addEventListener('click',()=>runDialog.close());
  resumeBtn.addEventListener('click',()=>{if(currentClock)showBook(currentClock.id);});
  runForm.addEventListener('input',()=>{runFeedback.textContent='';previewBatch();});
  runForm.addEventListener('submit',e=>{
    e.preventDefault();
    const batch=readBatch();
    if(!state.seasonValid || state.pulsePending || !runItem || !batch || currentClock?.id===runItem)return;
    writeRows(runItem,[batch,...(allRuns.get(runItem)||[])]);
    runForm.reset();runForm.elements.rounds.value='1';runForm.elements.first.checked=false;
    previewBatch();showRunStats();
    runFeedback.textContent=bookWritable?(batch.first?'已记首通，不参与排行。':'已保存，实刷时薪已更新。'):'只记在此页，存储受限。';
    renderAll(true);
  });

  function rankingValue(row) {
    if (byRuns) return row.stat ? row.stat.hourly : null;
    return row.pricing.effectiveSellD;
  }
  function compareEnriched(a, b) {
    const pa = rankingValue(a);
    const pb = rankingValue(b);
    if (pa !== null && pb !== null) {
      if (pb !== pa) return pb - pa;
      return a.idx - b.idx;
    }
    if (pa !== null) return -1;
    if (pb !== null) return 1;
    return a.idx - b.idx;
  }

  function buildRankedList() {
    const nowMs = state.nowMs;
    const enriched = state.items.map(function (item) {
      return {
        item: item,
        stat: state.seasonValid ? runSummary(item.id) : null,
        idx: item._idx,
        pricing: resolvePricing(item, nowMs)
      };
    });
    enriched.sort(compareEnriched);

    let lastPrice = null;
    let currentRank = 0;
    enriched.forEach(function (entry, i) {
      const p = rankingValue(entry);
      if (p === null) {
        entry.rank = null;
      } else {
        if (lastPrice === null || p !== lastPrice) {
          currentRank = i + 1;
          lastPrice = p;
        }
        entry.rank = currentRank;
      }
    });
    return enriched;
  }

  /* ===== Normalization & Validation ===== */

  /* ===== Expedition: compare real inscription order, no implied roll odds ===== */
  const runeDialog = document.getElementById('shapeLookup');
  const usageDialog=document.getElementById('usageLookup');
  usageDialog.querySelector('.close-btn').onclick=()=>usageDialog.close();
  usageDialog.addEventListener('click',ev=>{
    if(ev.target!==usageDialog)return;
    const r=usageDialog.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)usageDialog.close();
  });
  function attachUsageButton(box){
    const head=box.querySelector('.poe-shelf-head');
    if(!head)return;
    const counts=new Map();
    state.items.forEach(row=>{
      const names=new Set(row.materials.map(m=>m.name));
      names.delete(row.name);
      names.forEach(k=>counts.set(k,(counts.get(k)||0)+1));
    });
    const stock=state.items.filter(row=>counts.has(row.name)).sort((a,b)=>counts.get(b.name)-counts.get(a.name));
    if(!stock.length)return;
    const open=el('button','usage-trigger','门票与材料查用途 →');
    open.type='button';open.setAttribute('aria-haspopup','dialog');
    open.addEventListener('click',()=>{
      const grid=usageDialog.querySelector('.usage-grid');
      clearNode(grid);
      stock.forEach(row=>{
        const go=el('button','usage-option'),pic=el('span','use-pic');
        go.type='button';go.dataset.material=row.id;renderIconInto(pic,row);
        const count=counts.get(row.name);
        go.setAttribute('aria-label',row.name+'，'+count+' 条相关路线');
        go.append(pic,el('strong','',row.name),el('span','num',count));
        go.addEventListener('click',()=>{
          usageDialog.close();
          navigateToItem(row.id);
          const panel=els.drawerBody.querySelector('.use-panel');
          if(panel){
            panel.tabIndex=-1;
            panel.focus({preventScroll:true});
            panel.scrollIntoView({block:'start',behavior:'instant'});
          }
        });
        grid.appendChild(go);
      });
      usageDialog.showModal();grid.scrollTop=0;
    });
    head.querySelector('.poe-shelf-hint')?.remove();
    head.appendChild(open);
  }
  const runeLevel = document.getElementById('shapeLevel');
  const runeCount = document.getElementById('shapeCount');
  const runePosition = document.getElementById('shapePos');
  const runePicker = document.getElementById('glyphPicker');
  let selectedGlyph = '';
  let shapeOrigin = '';
  let loadedShapes = [];

  function normalizedShapes(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const value of raw.slice(0,50)) {
      if (!value || !Array.isArray(value.glyphs) || value.glyphs.length < 2 || value.glyphs.length > 10) continue;
      const {minLevel, maxLevel, quantity} = value;
      if (!Number.isSafeInteger(minLevel) || minLevel < 1 || minLevel > 100 ||
          (maxLevel !== null && (!Number.isSafeInteger(maxLevel) || maxLevel<minLevel || maxLevel>100)) ||
          !Number.isSafeInteger(quantity) || quantity<1 || quantity>100) continue;
      const glyphs = value.glyphs.map(g => ({name:cleanStr(g && g.name), icon:safeIconPath(g && g.icon)}));
      if (glyphs.some(g=> !g.name || g.name.length>5 || !/^art\/glyph-[a-z]+\.webp$/.test(g.icon || ''))) continue;
      out.push({minLevel,maxLevel,quantity,glyphs});
    }
    return out;
  }

  function shapeLimits(shape) {
    return (shape.maxLevel ? shape.minLevel+'～'+shape.maxLevel : shape.minLevel+'+')+' 级';
  }

  function runeTile(g,index,interactive) {
    const tile = el(interactive?'button':'span','rune-tile');
    const pic = el('img','');
    pic.alt = '';
    pic.src = g.icon;
    pic.width = 36;
    pic.height = 36;
    if (interactive) {
      tile.type = 'button';
      tile.setAttribute('aria-pressed',String(selectedGlyph===g.name));
      tile.addEventListener('click',()=>{
        selectedGlyph = selectedGlyph === g.name ? '' : g.name;
        runePicker.open = false;
        refreshShapes();
        document.getElementById('glyphCaption').focus({preventScroll:true});
      });
    } else {
      tile.title = '第 '+(index+1)+' 格 · '+g.name+'符文';
      tile.appendChild(el('i','num',String(index+1)));
    }
    tile.append(pic,el('span','',g.name));
    return tile;
  }

  function drawPattern(shape) {
    const line = el('div','rune-line');
    line.style.setProperty('--glyphs', String(shape.glyphs.length));
    line.setAttribute('aria-label','铭文顺序');
    shape.glyphs.forEach((g,n)=>line.appendChild(runeTile(g,n,false)));
    return line;
  }

  function shapeDetail(item) {
    const section=el('section','drawer-section rune-detail');
    const head=el('div','sec-head');
    const open=el('button','text-btn',shapeOrigin===item.id ? '返回反查结果' : '残片反查');
    open.type='button';
    open.addEventListener('click',()=>openShapes());
    head.append(el('h3','', '维金残片 · 铭文顺序'),open);
    section.append(head,el('p','rune-hint','先数总槽位，再从左到右核对铭文。这些图案不用买。只有游戏里预览到对应奖励，才能选择这组。'));
    const show=el('div','rune-detail-body');
    const controls=el('div','rune-controls');
    const draw = idx=>{
      const shape=item.runeshapes[idx];
      controls.querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-pressed',String(idx===n)));
      const meta=el('div','rune-recipe-head');
      meta.append(el('span','',shapeLimits(shape)+' · '+shape.glyphs.length+' 槽'),el('b','',item.name+' × '+shape.quantity));
      show.replaceChildren(meta,drawPattern(shape));
    };
    if (item.runeshapes.length>1) {
      item.runeshapes.forEach((shape,idx)=>{
        const button=el('button','row-btn',shape.glyphs.length+' 槽 · ×'+shape.quantity);
        button.type='button';
        button.addEventListener('click',()=>{chosenPattern=shape;draw(idx);});
        controls.appendChild(button);
      });
      section.appendChild(controls);
    }
    section.appendChild(show);
    draw(Math.max(0,item.runeshapes.findIndex(x=>x===chosenPattern)));
    return section;
  }

  function selectOptions(node,count,unit) {
    const selected=node.value;
    while(node.children.length>1)node.lastElementChild.remove();
    for(let i=unit==='槽'?2:1;i<=count;i++){
      const o=el('option','',unit==='槽'?i+' 槽':'第 '+i+' 格');
      o.value=String(i);
      node.appendChild(o);
    }
    node.value=Number(selected)>count?'':selected;
  }

  function initShapes() {
    loadedShapes=state.items.flatMap(item=>item.runeshapes.map(shape=>({item,shape})));
    document.getElementById('shapeOpen').hidden=!loadedShapes.length;
    if(!loadedShapes.length)return;
    selectOptions(runeCount,10,'槽');
    selectOptions(runePosition,Number(runeCount.value)||10,'格');
    const all=new Map();
    loadedShapes.forEach(r=>r.shape.glyphs.forEach(g=>all.set(g.name,g)));
    if(!all.has(selectedGlyph))selectedGlyph='';
    const picker=document.getElementById('glyphOptions');
    picker.replaceChildren();
    [...all.values()].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN')).forEach(g=>picker.appendChild(runeTile(g,0,true)));
  }

  let chosenPattern=null;
  function refreshShapes() {
    if (!runeDialog.open) return;
    const count=Number(runeCount.value);
    const pos=Number(runePosition.value);
    const level=Number(runeLevel.value);
    const results=document.getElementById('shapeResults');
    const stats=document.getElementById('shapeStats');
    const now=Date.now();
    results.replaceChildren();
    runePosition.disabled=!selectedGlyph;
    document.getElementById('glyphCaption').textContent=selectedGlyph ? '已有铭文 · '+selectedGlyph+'符文　换一个' : '选残片上已有的铭文';
    document.querySelectorAll('#glyphOptions button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===selectedGlyph)));
    if (!runeLevel.validity.valid) {
      stats.textContent='区域等级请输入 1 至 100 的整数。';
      return;
    }
    const found=[];
    for (const {item,shape} of loadedShapes) {
      if (count && shape.glyphs.length!==count) continue;
      if (level && (level<shape.minLevel || (shape.maxLevel && level>shape.maxLevel)))continue;
      if (selectedGlyph && !shape.glyphs.some((g,n)=>g.name===selectedGlyph && (!pos || pos===n+1)))continue;
      const unit=resolvePricing(item,now,true).effectiveSellD;
      found.push({item,shape,value:unit===null?null:unit*shape.quantity});
    }
    const hasValues=found.some(x=>x.value!==null);
    const valid=state.seasonValid;
    stats.textContent=(!valid ? (state.activeSeason?'历史赛季 · 仅供参考　':'赛季待核 · 仅供参考　') : '')+
      (found.length ? found.length+' 组 · '+new Set(found.map(x=>x.item.id)).size+' 种奖励'+
      (hasValues?'　按整组估价排序，未计出现几率':'　按槽数排列，点奖励看刷法') :
      '已收录的组合里没有匹配项。检查区域等级或取消铭文限制。');
    found.sort((a,b)=> {
      if ((a.value===null)!==(b.value===null))return a.value===null ? 1:-1;
      return (b.value||0)-(a.value||0) || a.shape.glyphs.length-b.shape.glyphs.length || a.item._idx-b.item._idx;
    });
    const output=document.createDocumentFragment();
    found.forEach(({item,shape,value})=>{
      const btn=el('button','rune-result');
      btn.type='button';
      const head=el('span','rune-result-head');
      const art=el('span','item-icon');
      renderIconInto(art,item);
      const label=el('span','rune-name-block');
      label.append(el('b','',item.name+' × '+shape.quantity),el('small','',shapeLimits(shape)+' · '+shape.glyphs.length+' 槽'));
      const price=el('span','num',value===null?'看刷法 →':'约 '+fmtD(value)+' →');
      head.append(art,label,price);
      btn.append(head,drawPattern(shape));
      if(selectedGlyph)shape.glyphs.forEach((g,i)=>{
        if(g.name===selectedGlyph && (!pos || pos===i+1))btn.querySelectorAll('.rune-tile')[i].classList.add('is-found');
      });
      btn.addEventListener('click',()=>{
        shapeOrigin=item.id;
        chosenPattern=shape;
        runeDialog.close();
        navigateToItem(item.id);
        const section=els.drawerBody.querySelector('.rune-detail');
        if(section) section.scrollIntoView({block:'nearest'});
      });
      output.appendChild(btn);
    });
    results.appendChild(output);
    results.scrollTop=0;
  }
  function openShapes() {
    if(!loadedShapes.length)return;
    if(!runeDialog.open)runeDialog.showModal();
    refreshShapes();
    document.getElementById('shapeClose').focus({preventScroll:true});
  }
  document.getElementById('shapeOpen').addEventListener('click',openShapes);
  document.getElementById('shapeClose').addEventListener('click',()=>runeDialog.close());
  runeDialog.addEventListener('click',ev=>{if(ev.target===runeDialog){
    const r=runeDialog.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)runeDialog.close();
  }});
  document.getElementById('shapeReset').addEventListener('click',()=>{
    runeLevel.value=''; runeCount.value=''; selectedGlyph=''; runePosition.value='';
    runePicker.open=false; selectOptions(runePosition,10,'格'); refreshShapes();
  });
  runeCount.addEventListener('change',()=>{
    selectOptions(runePosition,Number(runeCount.value)||10,'格');
    refreshShapes();
  });
  runePosition.addEventListener('change',refreshShapes);
  runeLevel.addEventListener('input',refreshShapes);

  function normalizeItem(raw, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const id = cleanStr(raw.id);
    const name = cleanStr(raw.name);
    if (!SAFE_ID_RE.test(id) || !name) return null;

    const category = cleanStr(raw.category) || '通货';
    const methodRaw = cleanStr(raw.method);
    const method = VALID_METHODS.has(methodRaw) ? methodRaw : '待核';

    const steps = Array.isArray(raw.steps)
      ? raw.steps
          .map(function (s) {
            if (!s || typeof s !== 'object') return null;
            const title = cleanStr(s.title);
            const body = cleanStr(s.body);
            if (!title && !body) return null;
            return { title: title || '步骤', body: body };
          })
          .filter(Boolean)
      : [];

    const materials = Array.isArray(raw.materials)
      ? raw.materials
          .map(function (m) {
            if (!m || typeof m !== 'object') return null;
            const mName = cleanStr(m.name);
            if (!mName) return null;
            const count = typeof m.count === 'number' && Number.isFinite(m.count) && m.count > 0 ? m.count : null;
            const how = cleanStr(m.how);
            return { name: mName, count: count, how: how, icon:safeIconPath(m.icon),
              priceInput:m.priceInput === true, manualOnly:m.manualOnly === true,
              unitD:isValidAmount(m.unitD) ? m.unitD : null };
          })
          .filter(Boolean)
      : [];

    const minutes = typeof raw.minutes === 'number' && Number.isFinite(raw.minutes) && raw.minutes > 0 ? raw.minutes : null;
    const sellD = isValidAmount(raw.sellD) ? raw.sellD : null;
    const costD = isValidAmount(raw.costD) ? raw.costD : null;
    const asOf = typeof raw.asOf === 'string' || typeof raw.asOf === 'number' ? raw.asOf : null;

    const searchParts = [
      name,
      id,
      category,
      method,
      cleanStr(raw.route),
      cleanStr(raw.intro),
      cleanStr(raw.risk),
      cleanStr(raw.repeat)
    ];
    steps.forEach(function (s) {
      searchParts.push(s.title, s.body);
    });
    materials.forEach(function (m) {
      searchParts.push(m.name, m.how);
    });
    const runeshapes=normalizedShapes(raw.runeshapes);
    const group=raw.trial;
    const trial=group && group.ticket==='inscribed-ultimatum' && group.rooms===10 && group.maxSegments===3 &&
      Array.isArray(group.rewards) && group.rewards.length===3 &&
      ['victorious-fate','cowardly-fate','deadly-fate'].every(k=>group.rewards.includes(k)) &&
      (id===group.ticket || group.rewards.includes(id)) ? group : null;
    const catalyst=raw.catalyst && ['珠宝','戒指或项链'].includes(raw.catalyst.target) &&
      typeof raw.catalyst.alternate==='string' && SAFE_ID_RE.test(raw.catalyst.alternate)
        ? {target:raw.catalyst.target,alternate:raw.catalyst.alternate} : null;
    if(runeshapes.length) searchParts.push('维金残片 先祖秘藏 符文组合',...runeshapes.map(shape=>shape.glyphs.length+'槽'));

    return {
      _idx: idx,
      _searchText: searchParts.join(' ').toLowerCase(),
      id: id,
      name: name,
      category: category,
      method: method,
      icon: cleanStr(raw.icon) || null,
      route: cleanStr(raw.route) || '未指定入口',
      intro: cleanStr(raw.intro) || '',
      steps: steps,
      runeshapes: runeshapes,
      trial,
      gemRoutes:normalizeGemRoutes(raw.gemRoutes),
      catalyst: catalyst,
      materials: materials,
      risk: cleanStr(raw.risk) || '',
      repeat: cleanStr(raw.repeat) || '',
      minutes: minutes,
      sellD: sellD,
      costD: costD,
      asOf: asOf
    };
  }

  async function readOptionalPulse() {
    try {
      const res = await fetch(PULSE_URL, { cache: 'no-store', credentials: 'omit', signal: typeof AbortSignal!=='undefined' && typeof AbortSignal.timeout==='function' ? AbortSignal.timeout(18000) : undefined });
      if (!res.ok) return null;
      const meta = await res.json();
      if (!meta || typeof meta !== 'object') return null;
      const checkedMs = Date.parse(meta.checkedAt || '');
      const age = Date.now() - checkedMs;
      if (!Number.isFinite(age) || age < -FUTURE_SKEW_MS || age > PULSE_TTL_MS) return null;
      if (typeof meta.active === 'string' && meta.active.trim()) {
        return meta.active.trim();
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function evaluateSeason(data, pulseActiveSeason) {
    const season = cleanStr(data.season);
    const explicitActive = cleanStr(data.activeSeason);
    const activeSeason = pulseActiveSeason || explicitActive;
    state.season = season;
    state.activeSeason = activeSeason;

    if (data.seasonExpired === true || data.seasonValid === false) {
      state.seasonValid = false;
      state.seasonReason = '数据已标记为旧赛季失效，所有公开报价停止参与现价排行，刷法仅供参考。';
      return;
    }
    if (!activeSeason) {
      state.seasonValid=false;
      state.seasonReason='赛季状态暂时无法核实，以下攻略仅供参考。';
      return;
    }
    if (!season) {
      state.seasonValid = false;
      state.seasonReason = '数据缺少赛季标识，无法核验是否属于现行赛季（' + activeSeason + '），所有公开报价已停止参与现价排行。';
      return;
    }
    if (season !== activeSeason) {
      state.seasonValid = false;
      state.seasonReason =
        '当前数据所属赛季「' +
        season +
        '」已失效（现行赛季：' +
        activeSeason +
        '），所有公开报价已停止参与现价排行，刷法仅供历史参考。';
      return;
    }
    state.seasonValid = true;
    state.seasonReason = '';
  }

  /* ===== Data Loading ===== */
  async function loadData(isManualRefresh) {
    if (!isManualRefresh && (runDialog.open || runeDialog.open || usageDialog.open || fx.dialog.open || batch.open)) return;
    const seq = ++loadSeq;
    state.loading = true;
    state.error = null;
    els.refreshBtn.disabled = true;
    if (!state.items.length) {
      renderSkeleton();
    }

    try {
      let ready=false, pulseActive=null;
      const pulsePromise=readOptionalPulse().then(active=>{ready=true;pulseActive=active;});
      const res=await fetch(DATA_URL, {cache:'no-cache',credentials:'omit'});
      if (seq !== loadSeq) return;
      if (!res.ok) {
        throw new Error('读取 data.json 失败（HTTP ' + res.status + '）');
      }
      const data = await res.json();
      if (seq !== loadSeq) return;
      if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
        throw new Error('data.json 格式不正确，缺少 items 数组');
      }

      state.nowMs = Date.now();
      state.checkedAt = cleanStr(data.checkedAt);
      state.cacheStatus = cleanStr(data.privateState);
      if (!state.cacheStatus && window.Poe2ReferencePrices) {
        const prices = await window.Poe2ReferencePrices.load(data.season);
        if (seq !== loadSeq) return;
        if (prices) for (const item of data.items) {
          item.sellD = window.Poe2ReferencePrices.value(prices, 'currency', item.id);
          item.costD = null;
          const unit = window.Poe2ReferencePrices.value(prices, 'inputs', item.id);
          const inputs = item.materials?.filter(m => m.priceInput === true);
          const material = item.id === 'concentrated-liquid-fear' && inputs?.length === 1 ? inputs[0] : null;
          const supported = material?.name === '液化绝望' && material.count === 3 && !material.manualOnly;
          if (supported && unit !== null) material.unitD = unit;
          item.asOf = item.sellD !== null || (supported && unit !== null) ? prices.asOf : null;
        }
      }
      state.conversion = state.cacheStatus==='ready' && data.conversion ? {
        value:data.conversion.exaltedPerDivine, at:parseAsOfMs(data.conversion.asOf)
      } : null;
      state.pulsePending=!ready;
      evaluateSeason(data, pulseActive);
      if(!ready){
        state.seasonReason='正在核对国服赛季。先看攻略，确认后再参与比价。';
        pulsePromise.then(()=>{
          if(seq!==loadSeq || state.error)return;
          state.pulsePending=false;
          evaluateSeason(data,pulseActive);
          state.nowMs = Date.now();
          renderHeaderMeta();
          const ranked=buildRankedList();
          renderAlerts(ranked);
          renderPinnedStrip(new Map(ranked.map(entry=>[entry.item.id,entry])));
          renderLedger(ranked);
          if (state.openItemId) renderDrawerContent(state.openItemId, true);
          if (runeDialog.open) refreshShapes();
          if (runDialog.open) previewBatch();
        });
      }

      const seen = new Set();
      const items = [];
      data.items.forEach(function (raw, idx) {
        const norm = normalizeItem(raw, idx);
        if (!norm || seen.has(norm.id)) return;
        seen.add(norm.id);
        items.push(norm);
      });

      if (!items.length) throw new Error('暂无有效物品');
      state.items = items;
      if (typeof window.renderShelf === 'function') {
        const box=document.getElementById('quickShelf');
        try {box.replaceChildren();window.renderShelf(box,items,id=>navigateToItem(id));attachUsageButton(box);}catch(e){box.hidden=true;}
      }
      state.itemByName = new Map(items.map(it => [it.name, it]));
      state.itemById = new Map(
        items.map(function (it) {
          return [it.id, it];
        })
      );

      const catSet = new Set();
      items.forEach(function (it) {
        catSet.add(it.category);
      });
      state.categories = Array.from(catSet);
      if (state.category !== 'all' && !catSet.has(state.category)) {
        state.category = 'all';
      }

      loadLocalState();
      restoreRunBook();
      initShapes();
      state.loading = false;
      renderAll();
      syncRouteFromUrl();
      if (isManualRefresh) {
        showToast('已刷新数据');
      }
    } catch (err) {
      if (seq !== loadSeq) return;
      state.loading = false;
      state.error = err && err.message ? err.message : '无法读取通货数据';
      renderAll();
    } finally {
      if (seq === loadSeq) {
        els.refreshBtn.disabled = false;
      }
    }
  }

  /* ===== Rendering ===== */
  function renderSkeleton() {
    clearNode(els.ledgerBody);
    for (let i = 0; i < 8; i++) {
      const row = el('div', 'skeleton-row');
      const b1 = el('div', 'skel-bar');
      b1.style.width = '24px';
      const b2 = el('div', 'skel-bar');
      b2.style.width = '18%';
      const b3 = el('div', 'skel-bar');
      b3.style.width = '38%';
      const b4 = el('div', 'skel-bar');
      b4.style.width = '12%';
      b4.style.marginLeft = 'auto';
      row.append(b1, b2, b3, b4);
      els.ledgerBody.appendChild(row);
    }
  }

  function renderHeaderMeta() {
    if (state.error && !state.items.length) {
      els.seasonTag.textContent = '数据未就绪';
      els.seasonTag.classList.add('is-invalid');
      els.checkedMeta.textContent = '';
      return;
    }
    if (state.seasonValid) {
      els.seasonTag.textContent = (state.season || EXPECTED_SEASON) + ' · 现行赛季';
      els.seasonTag.classList.remove('is-invalid');
    } else {
      els.seasonTag.textContent = (state.season || '未知赛季') + (state.activeSeason?' · 历史参考':' · 赛季待核');
      els.seasonTag.classList.add('is-invalid');
    }
    els.checkedMeta.textContent = state.checkedAt ? '核验 ' + state.checkedAt : '';
  }

  function renderAlerts(rankedAll) {
    clearNode(els.alertStack);

    if (state.error) {
      const bar = el('div', 'alert-bar is-danger');
      const left = el('div');
      left.append(el('strong', '', '数据读取失败：'), document.createTextNode(state.error + '。请检查网络后重试。'));
      const retry = el('button', 'row-btn', '重试');
      retry.type = 'button';
      retry.addEventListener('click', function () {
        loadData(true);
      });
      bar.append(left, retry);
      els.alertStack.appendChild(bar);
      return;
    }

    if (!state.seasonValid) {
      const bar = el('div', 'alert-bar is-danger');
      const text = el('div');
      if(state.pulsePending)bar.className='alert-bar';
      text.append(document.createTextNode(state.seasonReason));
      bar.appendChild(text);
      els.alertStack.appendChild(bar);
    } else {
      let staleCount = 0;
      let missingTsCount = 0;
      rankedAll.forEach(function (entry) {
        if (entry.pricing.localSellD !== null) return;
        if (entry.pricing.publicState === 'stale') staleCount++;
        else if (entry.pricing.publicState === 'missing-time') missingTsCount++;
      });
      if (state.cacheStatus && state.cacheStatus !== 'ready') {
        const bar = el('div', 'alert-bar is-warn');
        const explain = {
          stale: '本机行情已满 2 小时，旧估价已退出排序。更新本机行情后再点刷新。',
          invalid: '当前行情文件无法核验，暂时只显示手填价。',
          missing: '本机还没有行情。可先手填，数据更新后再点刷新。',
          mismatch: '行情所属赛季不符，只显示本赛季手填价。'
        };
        bar.textContent = Object.prototype.hasOwnProperty.call(explain, state.cacheStatus) ? explain[state.cacheStatus] : '本机行情暂不可用，可先手填单价。';
        els.alertStack.appendChild(bar);
      } else if (staleCount > 0 || missingTsCount > 0) {
        const bar = el('div', 'alert-bar is-warn');
        const text = el('div');
        const parts = [];
        if (staleCount > 0) parts.push(staleCount + ' 件估价已超过 4 小时');
        if (missingTsCount > 0) parts.push(missingTsCount + ' 件公开价缺少时间戳');
        text.append(
          el('strong', '', '公开价过期提示：'),
          document.createTextNode(parts.join('，') + '，已自动退出现价排行；点行内「填价」可录入本机报价。')
        );
        bar.appendChild(text);
        els.alertStack.appendChild(bar);
      }
    }

    if (!state.storageOk) {
      const bar = el('div', 'alert-bar is-warn');
      const text = el('div');
      text.append(
        el('strong', '', '本地存储受限：'),
        document.createTextNode('当前浏览器环境无法写入 localStorage，置顶与手填报价仅在本次打开有效。')
      );
      bar.appendChild(text);
      els.alertStack.appendChild(bar);
    }
  }

  function renderCategoryTabs() {
    const scroll=els.categoryTabs.scrollLeft;
    clearNode(els.categoryTabs);
    const counts = Object.create(null);
    state.items.forEach(function (it) {
      counts[it.category] = (counts[it.category] || 0) + 1;
    });

    const defs = [{ key: 'all', label: '全部', count: state.items.length }].concat(
      state.categories.map(function (c) {
        return { key: c, label: c, count: counts[c] || 0 };
      })
    );

    defs.forEach(function (def) {
      const active = state.category === def.key;
      const btn = el('button', 'cat-tab' + (active ? ' active' : ''));
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(active));
      btn.dataset.category = def.key;
      btn.append(document.createTextNode(def.label), el('span', 'cnt num', def.count));
      els.categoryTabs.appendChild(btn);
    });
    els.categoryTabs.scrollLeft=scroll;
  }

  function renderMethodButtons() {
    els.methodGroup.querySelectorAll('.method-btn').forEach(function (btn) {
      const active = btn.dataset.method === state.method;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderPinnedStrip(rankedMap) {
    const validPins = state.pins.filter(function (id) {
      return state.itemById.has(id);
    });
    if (!validPins.length) {
      els.pinnedStrip.hidden = true;
      clearNode(els.pinnedList);
      return;
    }

    els.pinnedStrip.hidden = false;
    els.pinnedTitle.textContent = '置顶目标 · ' + validPins.length + ' 项';
    clearNode(els.pinnedList);

    validPins.forEach(function (id) {
      const entry = rankedMap.get(id);
      if (!entry) return;
      const item = entry.item;
      const p = entry.pricing;

      const chip = el('div', 'pin-chip');
      const openBtn = el('button', 'pin-chip-open');
      openBtn.type = 'button';
      openBtn.title = '查看「' + item.name + '」刷法';
      openBtn.addEventListener('click', function () {
        navigateToItem(item.id);
      });

      openBtn.append(
        el('span', 'pin-chip-name', item.name),
        el('span', 'pin-chip-route', item.route)
      );
      const priceSpan = el(
        'span',
        'pin-chip-price num' + (rankingValue(entry) === null ? ' is-empty' : ''),
        byRuns ? (entry.stat ? signedD(entry.stat.hourly)+'/时' : '未记录') : (p.effectiveSellD !== null ? fmtD(p.effectiveSellD) : '未报价')
      );
      openBtn.appendChild(priceSpan);

      const rmBtn = el('button', 'pin-chip-rm', '×');
      rmBtn.type = 'button';
      rmBtn.setAttribute('aria-label', '取消置顶 ' + item.name);
      rmBtn.addEventListener('click', function () {
        togglePin(item.id);
      });

      chip.append(openBtn, rmBtn);
      els.pinnedList.appendChild(chip);
    });
  }

  function matchesFilter(item) {
    if (state.category !== 'all' && item.category !== state.category) return false;
    if (state.method !== 'all' && item.method !== state.method) return false;
    if (state.query) {
      const tokens = state.query.toLowerCase().split(/\s+/).filter(Boolean);
      for (let i = 0; i < tokens.length; i++) {
        if (!item._searchText.includes(tokens[i])) return false;
      }
    }
    return true;
  }

  function buildPriceDisplay(pricing) {
    const wrap = el('div', 'cell-price');
    const fig = el('div', 'price-figure num');
    const meta = el('div', 'price-meta num');

    if (pricing.effectiveSellD !== null) {
      fig.textContent = fmtD(pricing.effectiveSellD);
      if (pricing.sellSource === 'local') {
        fig.classList.add('is-local');
        const parts = ['本机自填'];
        if (pricing.effectiveCostD !== null) {
          parts.push((pricing.costSource === 'materials' ? '备料 ' : '成本 ') + fmtD(pricing.effectiveCostD));
        }
        meta.textContent = parts.join(' · ');
        meta.classList.add('is-local');
      } else {
        const parts = ['参考估价'];
        const ageText = window.Poe2ReferencePrices?.time(pricing.asOfMs) || formatAgeShort(pricing.ageMs);
        if (ageText) parts.push(ageText);
        if (pricing.effectiveCostD !== null) {
          parts.push((pricing.costSource === 'materials' ? '备料 ' : '成本 ') + fmtD(pricing.effectiveCostD));
        }
        meta.textContent = parts.join(' · ');
      }
    } else if (pricing.publicState === 'unconfirmed') {
      fig.textContent = '赛季待核';
      meta.textContent = '暂停比价';
    } else if (pricing.publicState === 'season-expired') {
      fig.textContent = '赛季失效';
      fig.classList.add('is-expired-season');
      meta.textContent = '公开价不参与排行';
      meta.classList.add('is-danger');
    } else if (pricing.publicState === 'stale') {
      fig.textContent = '公开价过期';
      fig.classList.add('is-stale');
      meta.textContent = '超 4 小时 · 不排行';
      meta.classList.add('is-warn');
    } else if (pricing.publicState === 'missing-time') {
      fig.textContent = '时效未明';
      fig.classList.add('is-stale');
      meta.textContent = '缺时间戳 · 不排行';
      meta.classList.add('is-warn');
    } else {
      fig.textContent = '未报价';
      fig.classList.add('is-missing');
      meta.textContent = pricing.effectiveCostD !== null
        ? (pricing.costSource === 'materials' ? '备料 ' : '成本 ') + fmtD(pricing.effectiveCostD)
        : '按需填价';
    }

    wrap.append(fig, meta);
    return wrap;
  }

  function renderLedger(rankedAll) {
    clearNode(els.ledgerBody);

    if (state.error && !state.items.length) {
      const box = el('div', 'ledger-state');
      box.append(
        el('h2', '', '暂时无法加载通货列表'),
        el('p', '', state.error)
      );
      const btn = el('button', 'btn-primary', '重新载入');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        loadData(true);
      });
      box.appendChild(btn);
      els.ledgerBody.appendChild(box);
      els.ledgerSummary.textContent = '读取失败';
      return;
    }

    const visible = rankedAll.filter(function (entry) {
      return matchesFilter(entry.item);
    });

    const pricedCount = visible.filter(function (e) {
      return e.pricing.effectiveSellD !== null;
    }).length;
    const localCount = visible.filter(e=>e.pricing.sellSource==='local').length;
    els.clearLocalPricesBtn.hidden = byRuns || !Object.keys(state.localPrices).length;

    els.ledgerSummary.textContent =
      '显示 ' +
      visible.length +
      ' / ' +
      state.items.length +
      ' 件 · ' +
      pricedCount +
      ' 件可比价' +
      (localCount > 0 && state.seasonValid ? '（含 ' + localCount + ' 件本机填价）' : '');
    if (visible.length && !pricedCount && state.seasonValid && !state.cacheStatus &&
        !state.items.some(v=>v.sellD!==null)) {
      els.ledgerSummary.textContent=visible.length+' / '+state.items.length+' 件 · 暂无公开价，填价后排序';
    }
    if (byRuns) {
      const known=visible.filter(e=>e.stat).length;
      els.ledgerSummary.textContent=known+' / '+visible.length+' 条路线有复刷记录';
      runHint.textContent=state.seasonValid ?
        (known ? '按本机累计净收入 ÷ 总耗时排序。首通不计，空跑要记。每条都显示样本轮数。' :
          '点「记一笔」填写轮数、时间和实际收支。没有复刷记录的路线不排名。') :
        '赛季状态待核或已结束。本机记录不参与当前排行。';
    }

    if (!visible.length) {
      const box = el('div', 'ledger-state');
      box.append(
        el('h2', '', state.items.length ? '没有匹配的通货条目' : '通货目录暂未更新'),
        el('p', '', state.items.length ? '试试清空关键词或切换分类、获取方式筛选。' : '稍后刷新即可。')
      );
      if (state.items.length) {
        const resetBtn = el('button', 'btn-ghost', '重置全部筛选');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', function () {
          state.category = 'all';
          state.method = 'all';
          state.query = '';
          els.searchInput.value = '';
          els.searchClear.hidden = true;
          renderAll();
        });
        box.appendChild(resetBtn);
      }
      els.ledgerBody.appendChild(box);
      return;
    }

    const frag = document.createDocumentFragment();
    visible.forEach(function (entry) {
      const item = entry.item;
      const pricing = entry.pricing;
      const pinned = state.pins.includes(item.id);
      const isActive = state.openItemId === item.id;

      const row = el(
        'article',
        'ledger-row' +
          (pinned ? ' is-pinned' : '') +
          (isActive ? ' is-active' : '') +
          (entry.rank === null ? ' is-unranked' : '')
      );
      row.setAttribute('role', 'listitem');
      row.dataset.itemId = item.id;

      // Rank
      const rankEl = el(
        'div',
        'row-rank num' + (entry.rank !== null && entry.rank <= 3 ? ' is-top' : ''),
        entry.rank !== null ? String(entry.rank) : '—'
      );

      // Item column
      const itemCell = el('div', 'cell-item');
      const iconBox = el('div', 'item-icon');
      renderIconInto(iconBox, item);

      const nameCol = el('div', 'item-name-col');
      const nameBtn = el('button', 'item-name-btn', item.name);
      nameBtn.type = 'button';
      nameBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        navigateToItem(item.id);
      });

      const subline = el('div', 'item-subline');
      const methodEl = el('span', 'method-mark', item.method);
      methodEl.dataset.method = item.method;
      subline.append(methodEl, document.createTextNode('·'), el('span', 'cat-mark', item.category));
      nameCol.append(nameBtn, subline);
      itemCell.append(iconBox, nameCol);

      // Route & Intro
      const routeCell = el('div', 'cell-route');
      routeCell.append(
        el('div', 'route-main', item.route),
        el('div', 'route-intro', item.intro || '点击查看详细刷法步骤')
      );

      // Prep (materials & minutes)
      const prepCell = el('div', 'cell-prep num');
      const matText = item.materials.length > 0 ? item.materials.length + ' 种门票/材料' : '无固定票价';
      prepCell.appendChild(el('span', '', matText));
      if (item.minutes !== null) {
        prepCell.appendChild(el('span', 'prep-sub', '约 ' + fmtNum(item.minutes, 1) + ' 分/轮'));
      } else {
        prepCell.appendChild(el('span', 'prep-sub', item.steps.length + ' 步流程'));
      }

      // Price
      const priceCell = byRuns ? runCell(entry.stat,!!allRuns.get(item.id)?.length) : buildPriceDisplay(pricing);

      // Ops
      const opsCell = el('div', 'cell-ops');
      const quoteBtn = el(
        'button',
        'row-btn' + ((byRuns ? !!entry.stat : pricing.hasLocalOverride) ? ' has-local' : ''),
        byRuns ? '记一笔' : (pricing.hasLocalOverride ? '改价' : '填价')
      );
      quoteBtn.type = 'button';
      quoteBtn.setAttribute('aria-label', '为 ' + item.name + (byRuns ? ' 记一笔' : ' 填写本机报价'));
      quoteBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if(byRuns) showBook(item.id);
        else openPriceModal(item.id, quoteBtn);
      });

      const pinBtn = el('button', 'row-btn' + (pinned ? ' is-pinned' : ''), pinned ? '★' : '☆');
      pinBtn.type = 'button';
      pinBtn.setAttribute('aria-pressed', String(pinned));
      pinBtn.setAttribute('aria-label', (pinned ? '取消置顶 ' : '置顶 ') + item.name);
      pinBtn.title = pinned ? '取消置顶' : '置顶目标';
      pinBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        togglePin(item.id);
      });

      opsCell.append(quoteBtn, pinBtn);

      row.append(rankEl, itemCell, routeCell, prepCell, priceCell, opsCell);
      row.addEventListener('click', function () {
        navigateToItem(item.id);
      });

      frag.appendChild(row);
    });

    els.ledgerBody.appendChild(frag);
  }

  function renderAll(preserveDraft) {
    renderHeaderMeta();
    const rankedAll = buildRankedList();
    const rankedMap = new Map(
      rankedAll.map(function (entry) {
        return [entry.item.id, entry];
      })
    );
    renderAlerts(rankedAll);
    renderCategoryTabs();
    renderMethodButtons();
    renderPinnedStrip(rankedMap);
    renderLedger(rankedAll);

    if (state.openItemId && state.itemById.has(state.openItemId)) {
      renderDrawerContent(state.openItemId, preserveDraft === true);
    }
  }

  /* ===== Pinning ===== */
  function togglePin(id) {
    const item = state.itemById.get(id);
    if (!item) return;
    const idx = state.pins.indexOf(id);
    if (idx >= 0) {
      state.pins.splice(idx, 1);
      savePins();
      showToast('已取消置顶：' + item.name);
    } else {
      state.pins.unshift(id);
      savePins();
      showToast('已置顶目标：' + item.name);
    }
    renderAll(true);
  }

  function clearAllPins() {
    if (!state.pins.length) return;
    state.pins = [];
    savePins();
    showToast('已清空全部置顶');
    renderAll();
  }

  /* ===== Detail Drawer & Deep Link ===== */
  function parseItemIdFromLocation() {
    const hash = location.hash || '';
    const match = hash.match(/^#\/item\/([a-z0-9][a-z0-9-]{0,79})$/);
    if (match) return { id: match[1], fromQuery: false };

    const params = new URLSearchParams(location.search);
    const qId = cleanStr(params.get('item'));
    if (qId && SAFE_ID_RE.test(qId)) return { id: qId, fromQuery: true };
    return { id: null, fromQuery: false };
  }

  function navigateToItem(id, replace, fromId) {
    if (!id || !state.itemById.has(id)) return;
    const targetHash = '#/item/' + id;
    const url = new URL(location.href);
    url.searchParams.delete('item');
    url.hash = targetHash;
    if (location.hash !== targetHash || location.search !== url.search) {
      const from = fromId && state.openItemId === fromId ? fromId : null;
      if (from) {
        history.replaceState({ ...(history.state || {}), parentId: from, pos: els.drawerBody.scrollTop,
          expanded: Array.from(state.openMaterials) }, '', location.href);
      }
      history[replace ? 'replaceState' : 'pushState'](from ? {from} : null, '', url.pathname + url.search + url.hash);
    }
    openDrawer(id);
  }

  function navigateToCatalog(replace) {
    const url = new URL(location.href);
    url.searchParams.delete('item');
    url.hash = '';
    if (location.hash || new URLSearchParams(location.search).has('item')) {
      history[replace ? 'replaceState' : 'pushState'](null, '', url.pathname + url.search);
    }
    closeDrawer();
  }

  function syncRouteFromUrl() {
    const parsed = parseItemIdFromLocation();
    if (!parsed.id) {
      if (state.openItemId !== null) closeDrawer();
      return;
    }
    if (!state.itemById.has(parsed.id)) {
      if (!state.loading && state.items.length) {
        showToast('未找到对应通货条目，已返回列表');
        navigateToCatalog(true);
      }
      return;
    }
    if (parsed.fromQuery) {
      navigateToItem(parsed.id, true);
    } else {
      openDrawer(parsed.id);
    }
  }

  function openDrawer(id) {
    const item = state.itemById.get(id);
    if (!item) return;
    const switching = state.openItemId !== id;
    if (state.openItemId === null) {
      state.lastFocused = document.activeElement;
      document.body.classList.add('modal-open');
    }
    state.openItemId = id;
    const resume = history.state && history.state.parentId === id ? history.state : null;
    if (switching) {
      state.openMaterials = new Set(resume && Array.isArray(resume.expanded) ? resume.expanded : []);
    }
    els.drawerBackdrop.hidden = false;
    renderDrawerContent(id);
    document.title = item.name + ' · 高价值通货图鉴';
    if (switching) {
      els.drawerBody.scrollTop = resume && Number.isFinite(resume.pos) ? resume.pos : 0;
      els.detailDrawer.focus({ preventScroll: true });
    }
    updateActiveRowHighlight();
  }

  function closeDrawer() {
    if (state.openItemId === null && els.drawerBackdrop.hidden) return;
    state.openItemId = null;
    els.drawerBackdrop.hidden = true;
    document.body.classList.remove('modal-open');
    document.title = '高价值通货图鉴 · 流放之路 2 国服';
    updateActiveRowHighlight();
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus({ preventScroll: true });
    }
    state.lastFocused = null;
  }

  function updateActiveRowHighlight() {
    els.ledgerBody.querySelectorAll('.ledger-row').forEach(function (row) {
      row.classList.toggle('is-active', row.dataset.itemId === state.openItemId);
    });
  }

  // URLs always stay on the site's own allowlisted guide paths.
  function normalizeGemRoutes(raw) {
    if(!Array.isArray(raw))return [];
    const rows=[], ids=new Set();
    for(const row of raw){
      if(!row || typeof row.id!=='string' || !SAFE_ID_RE.test(row.id) || ids.has(row.id))continue;
      const name=cleanStr(row.name), role=cleanStr(row.role), caption=cleanStr(row.caption);
      if(!name || !role || !caption || !Array.isArray(row.gems))continue;
      const gems=row.gems.filter(g=>g && Number.isSafeInteger(g.id) && g.id>0 && g.id<=99999 && cleanStr(g.name))
        .map(g=>({id:g.id,name:cleanStr(g.name)}));
      if(!gems.length || gems.length!==row.gems.length)continue;
      ids.add(row.id);rows.push({id:row.id,name,role,caption,gems});
    }
    return rows;
  }

  function gemLinks(item){
    if(!item.gemRoutes.length)return null;
    const section=el('section','drawer-section related-gems');
    const header=el('div','sec-head');
    header.append(el('h3','','首领走位和相关宝石'),el('small','','宝石按几率掉落'));
    section.append(header);
    const multi=item.gemRoutes.length>1;
    if(multi)section.append(el('p','gem-help','先看日志揭示的海域。目标岛没有出现时，再确认定向预兆和下一本日志。点首领展开走位图。'));
    for(const r of item.gemRoutes){
      const route=el('details','gem-route');
      route.open=!multi;
      const summary=el('summary','');
      const names=el('div','gem-role');
      names.append(el('strong','',r.name),el('span','',r.role));
      summary.append(names,el('span','gem-labels',r.gems.map(g=>g.name).join('、')));
      const notes={
        '顺路奖励':'日志是顺路奖励，不能用它指定斯泰恩。进有先祖秘藏的普通地图找他。',
        '首通任务三选一':'三选一是任务奖励。下列宝石看首领掉落，无法在奖励中点选。',
        '可选定向预兆':'已有目标岛可以直接去打，无需重复购买预兆。',
        '同场掉落':'这件物品和下面的宝石出自同一场战斗，各自有掉落机会。'
      };
      route.append(summary);
      if(Object.hasOwn(notes,r.role))route.append(el('p','gem-help',notes[r.role]));
      const figure=el('figure','gem-diagram');
      const map=el('img','');
      map.loading='lazy';map.decoding='async';map.width=400;map.height=154;
      map.alt=r.name+'走位示意图';
      map.addEventListener('error',()=>{map.hidden=true;});
      map.src='../art/'+r.id+'.svg';
      figure.append(map,el('figcaption','',r.caption));
      const links=el('div','gem-drops');
      for(const g of r.gems){
        const a=el('a','gem-link',g.name+' ↗');
        a.href='../#/gem/'+g.id;
        a.setAttribute('aria-label','查看'+g.name+'的宝石攻略');
        links.append(a);
      }
      const more=el('a','boss-link','查看'+r.name+'完整路线 →');
      more.href='../#/route/'+r.id;
      route.append(figure,links,more);
      section.append(route);
    }
    return section;
  }

  function renderDrawerContent(id, preserveDraft) {
    const item = state.itemById.get(id);
    if (!item) return;
    const pricing = resolvePricing(item, state.nowMs);
    const pinned = state.pins.includes(id);
    const drafts = new Map();
    const scrollTop = els.drawerBody.scrollTop;
    if (preserveDraft) {
      els.drawerBody.querySelectorAll('input[name], select[name]').forEach(input => {
        drafts.set(input.name, {value: input.value, focused: document.activeElement === input});
      });
    }

    // Header
    renderIconInto(els.drawerIcon, item);
    els.drawerTitle.textContent = item.name;
    els.drawerMethod.textContent = item.method;
    els.drawerMethod.dataset.method = item.method;
    els.drawerCategory.textContent = item.category;
    els.drawerRoute.textContent = item.route;

    els.drawerPinBtn.textContent = pinned ? '★ 已置顶' : '☆ 置顶目标';
    els.drawerPinBtn.classList.toggle('is-pinned', pinned);
    els.drawerPinBtn.setAttribute('aria-pressed', String(pinned));

    // Body
    clearNode(els.drawerBody);
    const from = history.state && state.itemById.get(history.state.from);
    if (from && (from.materials.some(m => m.name === item.name) || item.materials.some(m => m.name === from.name) || item.catalyst?.alternate===from.id)) {
      const back = el('button','row-btn part-back','← 返回' + from.name);
      back.type = 'button';
      back.addEventListener('click', () => history.back());
      els.drawerBody.appendChild(back);
    }

    const pair=catalystPair(item);
    if(pair)els.drawerBody.appendChild(pair);
    // Intro
    if (item.intro) {
      els.drawerBody.appendChild(el('p', 'drawer-intro', item.intro));
    }

    // 1. Price & Local Cost Workbench
    const viewPrice=el('button','tool-btn quote-jump',pricing.effectiveSellD===null?'填价算成本 ↓':'单件 '+fmtD(pricing.effectiveSellD)+' · 核算成本 ↓');
    const calc=buildDrawerPriceSection(item, pricing);
    viewPrice.addEventListener('click',()=>{calc.scrollIntoView({block:'start'});});
    const drawerTools = el('div','drawer-local-actions');
    const runBtn=el('button','tool-btn run-quick',currentClock?.id===item.id?'计时中 · 记账':'计时 / 记一笔');
    runBtn.type='button';
    runBtn.addEventListener('click',()=>showBook(item.id));
    drawerTools.append(viewPrice,runBtn);
    const trial=buildTrial(item);
    if(trial){
      const jump=el('button','tool-btn trial-jump','算续关 ↓');
      jump.type='button';
      jump.addEventListener('click',()=>trial.scrollIntoView({block:'start'}));
      drawerTools.append(jump);
    }
    const uses=buildUses(item,from);
    const gems=gemLinks(item);
    if(gems){
      const jump=el('button','tool-btn gem-jump','首领走位和宝石 ↓');
      jump.type='button';
      jump.addEventListener('click',()=>gems.scrollIntoView({block:'start'}));
      drawerTools.append(jump);
    }
    if(uses){
      const jump=el('button','tool-btn uses-jump','查用途 '+uses.dataset.total+' ↓');
      jump.type='button';
      jump.addEventListener('click',()=>uses.scrollIntoView({block:'start'}));
      drawerTools.appendChild(jump);
    }
    els.drawerBody.appendChild(drawerTools);

    // 2. Steps Flow
    const mainShape = item.runeshapes.length && item.route.includes('维金残片');
    if (mainShape) els.drawerBody.appendChild(shapeDetail(item));
    els.drawerBody.appendChild(buildDrawerStepsSection(item));
    if (item.runeshapes.length && !mainShape) els.drawerBody.appendChild(shapeDetail(item));

    // 3. Clickable Materials / Tickets
    els.drawerBody.appendChild(buildDrawerMaterialsSection(item));
    if (trial) els.drawerBody.appendChild(trial);
    if (gems) els.drawerBody.appendChild(gems);
    if (uses) els.drawerBody.appendChild(uses);

    // 4. Risk & Repeat
    if (item.risk || item.repeat) {
      const sec = el('section', 'drawer-section');
      const head = el('div', 'sec-head');
      head.append(el('h3', '', '避坑与再刷'), el('small', '', '复刷前核对'));
      const split = el('div', 'fact-split');
      if (item.risk) {
        const box = el('div', 'fact-box is-risk');
        box.append(el('h4', 'fact-title', '避坑提醒'), el('p', 'fact-body', item.risk));
        split.appendChild(box);
      }
      if (item.repeat) {
        const box = el('div', 'fact-box is-repeat');
        box.append(el('h4', 'fact-title', '如何再刷'), el('p', 'fact-body', item.repeat));
        split.appendChild(box);
      }
      sec.append(head, split);
      els.drawerBody.appendChild(sec);
    }
    els.drawerBody.appendChild(calc);
    if (preserveDraft) {
      els.drawerBody.querySelectorAll('input[name], select[name]').forEach(input => {
        const draft = drafts.get(input.name);
        if (!draft) return;
        input.value = draft.value;
        if (draft.focused) input.focus({preventScroll:true});
      });
      const first = calc.querySelector('.cost-parts input');
      if (first && state.seasonValid) first.dispatchEvent(new Event('input'));
      if(trial)trial.dispatchEvent(new Event('input'));
      els.drawerBody.scrollTop = scrollTop;
    }
  }

  // Compare mutually exclusive ways to reach the same boss. Only the amount explicitly
  // selected by the player can replace a per-run cost. None of these fields record sales.
  function compareTicket(ritual, costField, refresh) {
    const node=el('div','alt-ticket');
    const route=ritual?'自己刷碎片':'自己修票';
    const name=ritual?'君王之颅':'破损三耀之火';
    const target=state.itemByName.get(name);
    const quoted=target ? resolvePricing(target,Date.now(),true).effectiveSellD : null;
    const title=el('div','parts-title');
    title.append(el('strong','',route),el('small','',ritual?'与直接买 5 份二选一':'与买成品二选一'));
    node.append(title);
    function field(key, label, fallback, limit) {
      const row=el('label','field alt-row');
      const input=document.createElement('input');
      input.name=key;
      input.type='number';
      input.min='0';
      input.step=limit?'1':'any';
      input.max=limit ? String(limit) : '1000000000';
      input.inputMode=limit?'numeric':'decimal';
      input.setAttribute('aria-label',label);
      input.placeholder=fallback===null?'必填':String(fallback);
      input.addEventListener('input',refresh);
      row.append(el('span','',label),input);
      node.append(row);
      return () => {
        const value=input.value===''?fallback:input.valueAsNumber;
        input.setAttribute('aria-invalid',String(!input.validity.valid));
        return input.validity.valid && isValidAmount(value) ? value : null;
      };
    }
    const key=field('alt-key',name+' × 1（D）',quoted);
    const maps=ritual && field('alt-maps','这一组开图总花费（D）',null);
    const collected=ritual && field('alt-count','本组拿到几份（0–6）',5,6);
    const info=el('div','alt-info');
    const footer=el('div','parts-footer');
    const total=el('output','num parts-total');
    total.setAttribute('aria-live','polite');
    const choose=el('button','row-btn','用这笔成本');
    choose.type='button';
    footer.append(total,choose);
    const hint=ritual ?
      '默认按拿齐 5 份算，少了就按上方单价补买，多出的留到下轮。开图总花费含本组所有引路石和额外耗材。自有头颅按现金支出可填 0。' :
      '在维金锻砧用 1 件普通破损三耀之火修票。只比较材料费，自己去打欧罗什的时间另记。';
    node.append(info,footer,el('div','workbench-note',hint));
    let result=null;
    function update(direct, unit) {
      const actual=ritual ? collected() : 0;
      const more=ritual && actual!==null ? Math.max(0,5-actual) : 0;
      const lines=[{count:1,unit:key()}];
      if(ritual)lines.push({count:1,unit:maps()});
      if(more)lines.push({count:more,unit});
      result=actual===null?null:sumIngredients(lines);
      choose.disabled=result===null || !state.seasonValid;
      total.textContent=result===null?'待补费用':'合计 '+fmtD(result);
      const parts=[];
      if(ritual && actual!==null)parts.push(more?'需补买 '+more+' 份':actual>5?'余 1 份留到下轮':'无需补买');
      if(actual===null)parts.push('份数填 0 到 6 的整数');
      else if(result===null)parts.push('缺少费用或输入超出范围，没花钱请填 0');
      else if(direct===null)parts.push('填上方单价可比较');
      else {
        const delta=Number((direct-result).toPrecision(12));
        parts.push(Math.abs(delta)<1e-12?'两种花费相同':(delta>0?route:'直接买票')+'少花 '+fmtD(Math.abs(delta)));
      }
      info.textContent=parts.join(' · ');
    }
    choose.addEventListener('click',()=>{
      refresh();
      if(result===null || !state.seasonValid)return;
      costField.value=String(result);
      costField.focus();
      showToast('已填入'+route+'的成本，保存后生效');
    });
    return {node,update};
  }

  // This is an all-clear comparison, separate from the user's actual run ledger.
  // All rewards share the same ticket and their prices stay local to the current form.
  function buildTrial(item) {
    const t=item.trial;
    if(!t || !state.seasonValid || !state.itemById.has(t.ticket))return null;
    const rewards=t.rewards.map(id=>state.itemById.get(id));
    if(rewards.some(row=>!row))return null;
    const section=el('section','drawer-section trial-panel');
    const header=el('div','sec-head');
    header.append(el('h3','','打完十关，要不要续？'),el('small','','同一张十关战书'));
    const lead=el('p','trial-lead','先看票面写的是哪种命运。每续完十关再拿一种，三段全通集齐三种，票钱只扣一次。');
    const inputs=el('div','trial-ticket');
    const first=el('select','');
    first.name='trial-first';
    first.setAttribute('aria-label','首段命运');
    const names=el('label','field');
    names.append(el('span','','首段命运'),first);
    const select=el('option','','按票面选');select.value='';first.append(select);
    for(const r of rewards){
      const option=el('option','',r.name);option.value=r.id;
      first.append(option);
      if(r.id===item.id)first.value=r.id;
    }
    function numberField(name,label,money,fallback,holder) {
      const lab=el('label','field');
      const input=document.createElement('input');
      input.type='number';input.inputMode='decimal';input.step='any';
      input.name='trial-'+name;input.min=money?'0':'0.01';input.max=money?'1000000000':'1000000';
      input.setAttribute('aria-label',label);
      if(money)input.dataset.money='1';
      input.placeholder=fallback===null?holder:String(fallback);
      lab.append(el('span','',label),input);
      return {lab,input,value(){
        const x=input.value===''?fallback:input.valueAsNumber;
        input.setAttribute('aria-invalid',String(!input.validity.valid));
        return input.validity.valid && isValidAmount(x) && (money || x>0) ? x : null;
      }};
    }
    const ticket=numberField('ticket','十关票实付 · D',true,null,'整张价');
    inputs.append(names,ticket.lab);
    const prices=el('div','trial-prices');
    const quotes=rewards.map((r,i)=>{
      const val=resolvePricing(r,Date.now(),true).effectiveSellD;
      const q=numberField('price-'+i,r.name+'卖价 D',true,val,'缺单价');
      const label=q.lab.firstChild;label.textContent=r.name.replace(/的命运$/,'');
      const icon=el('i','trial-icon');
      renderIconInto(icon,r);
      label.prepend(icon);
      prices.append(q.lab);
      return q;
    });
    const priceLabel=el('div','parts-title trial-price-title');
    const convert=el('button','row-btn','换算崇高石');
    convert.type='button';convert.addEventListener('click',()=>openConverter('trial',item.id));
    priceLabel.append(el('strong','','每片能卖多少 D'),convert);
    const time=el('div','trial-ticket');
    const a=numberField('minutes','首十关用时 · 分',false,null,'含买票和进场');
    const b=numberField('extra','再打二十关 · 分',false,null,'只填追加时间');
    time.append(a.lab,b.lab);
    const results=el('div','trial-results');
    results.setAttribute('aria-live','polite');
    const choice=el('div','trial-conclusion');
    const note=el('div','workbench-note','按通关并卖出碎片试算。单片有估价会以灰字带入，卖不掉可填 0。未计其他掉落、额外押注或失败。试算不写入时薪榜，实刷按整张票记一笔。');
    section.append(header,lead,inputs,priceLabel,prices,time,results,choice,note);
    function scenario(title,net,minutes) {
      const box=el('div','trial-case');
      const label=el('span','',title+' · 扣票后');
      const value=el('strong','num',net===null?'待补价':signedD(net));
      if(net!==null && net<0)value.classList.add('run-loss');
      const rate=el('span','num',net===null?'—':minutes===null?'填时间可折算':signedD(net*60/minutes)+'/时');
      box.append(label,value,rate);
      results.append(box);
    }
    function compute(){
      const idx=t.rewards.indexOf(first.value);
      const cost=ticket.value(), values=quotes.map(q=>q.value());
      const t10=a.value(), plus=b.value();
      const t30=t10!==null && plus!==null?t10+plus:null;
      const firstValue=idx>=0?values[idx]:null;
      const solo=cost!==null && firstValue!==null?Number((firstValue-cost).toFixed(10)):null;
      const all=cost!==null && !values.includes(null)?
        Number((values.reduce((n,e)=>n+e,0)-cost).toFixed(10)):null;
      quotes.forEach((q,k)=>q.lab.classList.toggle('is-first',idx===k));
      clearNode(results);
      scenario('十关收手',solo,t10);
      scenario('三十关全通',all,t30);
      let tip;
      if(section.querySelector('[aria-invalid="true"]'))tip='金额不能小于 0，用时必须大于 0。请核对标出的输入。';
      else if(idx<0)tip='按票面选择首段命运，才能比较十关和三十关。';
      else if(cost===null)tip='先填十关战书买价。自刷的票只算现金支出可填 0。';
      else if(all===null)tip='还缺'+rewards.filter((r,k)=>values[k]===null).map(r=>'「'+r.name+'」').join('、')+'的卖价。';
      else if(all<0)tip='即使拿齐三片，卖出还差 '+fmtD(-all)+' 才够票钱。';
      else if(all===0)tip='三片合计刚够票钱，还要考虑打完三十关的时间。';
      else if(solo<=0)tip='只卖首片没有正收益。连过三十关后，三片合计扣票可余 '+fmtD(all)+'。';
      else if(all===solo)tip='另两片按 0 计算，续关不会增加这笔收入。';
      else if(t10===null)tip='输入首十关用时，就能算出再打二十关最多值得花多久。';
      else {
        const limit=t10*(all-solo)/solo;
        const comparison=plus===null?'':Math.abs(plus-limit)<1e-9?'按所填用时，两种时薪相同。':
          plus<limit?'按所填用时，三十关全通时薪更高。':'按所填用时，十关收手时薪更高。';
        const display=limit<1/600?'不到 0.1 秒':limit<1?'约 '+shortTime(limit):'约 '+fmtNum(limit,2)+' 分钟';
        tip=comparison+'两种时薪持平时，后两段合计用时'+display+'。';
      }
      choice.textContent=tip;
    }
    section.addEventListener('input',compute);
    first.addEventListener('change',compute);
    compute();
    return section;
  }

  function buildCostParts(item, pricing, costField) {
    const sheet = el('div', 'cost-parts');
    const rune = pricing.parts.some(p=>p.name==='萃取石');
    const tome = pricing.parts.some(p=>p.manualOnly && p.name==='灵核');
    const shield = pricing.parts.some(p=>p.manualOnly && p.name==='幻芒圣盾');
    const gift = item.name === '启示孕育赠礼';
    const single = pricing.parts.length === 1 ? pricing.parts[0] : null;
    const ritual = single?.name==='暗影呼唤' && single.count===5;
    const star = single?.name==='重铸三耀之火' && single.count===1;
    const ticket = item.method !== '合成';
    const label = rune ? '卖一枚散件要买什么' : tome ? '尝试一次的耗材' :
      ritual ? '直接买票 · 5 份开一场' : star ? '直接买票 · 1 件开一场' :
      ticket ? '复刷一场的门票' : '合成一件要买什么';
    const title = el('div', 'parts-title');
    title.append(el('strong', '', label), el('small', '', '填买入单价 · D'));
    sheet.appendChild(title);
    const inputs = pricing.parts.map((part, idx) => {
      const row = el('label', 'part-row field');
      const name = el('span', 'part-name', part.name);
      name.appendChild(el('b', 'num', ' × ' + (part.count || '待核')));
      const input = document.createElement('input');
      input.name = 'buy-' + idx;
      input.type = 'number';
      input.step = 'any';
      input.min = '0';
      input.max = '1000000000';
      input.inputMode = 'decimal';
      input.setAttribute('aria-label', part.name + '买入单价 D');
      input.placeholder = part.manualOnly ? '填实付' : part.unit === null ? '缺单价' : String(part.unit);
      const subtotal = el('span', 'num part-value');
      row.append(name,input,subtotal);
      sheet.appendChild(row);
      return {part, input, subtotal};
    });
    const footer = el('div', 'parts-footer');
    const total = el('output', 'num parts-total');
    const apply = el('button', 'row-btn', '填入单轮成本');
    apply.type = 'button';
    let amount = null;
    let alternative = null;
    function refresh() {
      const values = inputs.map(({part, input, subtotal}) => {
        const value = input.value === '' ? part.unit : input.valueAsNumber;
        const valid = input.validity.valid && isValidAmount(value);
        const line = {count:part.count,unit:valid ? value : null};
        const sub = sumIngredients([line]);
        subtotal.textContent = sub === null ? '待补' : fmtD(sub);
        input.setAttribute('aria-invalid', String(!input.validity.valid));
        return line;
      });
      amount = sumIngredients(values);
      const missing = values.filter(p => p.unit === null).length;
      total.textContent = amount !== null ? '合计 ' + fmtD(amount) : missing ? '还缺 ' + missing + ' 项单价' : '请核对用量或单价';
      apply.disabled = amount === null || !state.seasonValid;
      if (alternative) alternative.update(amount, values[0].unit);
    }
    inputs.forEach(({input})=>input.addEventListener('input', refresh));
    apply.addEventListener('click', () => {
      refresh();
      if (amount === null || !state.seasonValid) return;
      costField.value = String(amount);
      costField.focus({preventScroll:true});
      showToast('已填入，点保存后按这笔成本计算');
    });
    footer.append(total,apply);
    sheet.appendChild(footer);
    const message = rune ? '按单孔出售算三种材料，另加底材和交易开销。自用免萃取，第三项可填 0。' :
      tome ? '手填本次选用的灵核价格。可能摧毁底材，花一份成本不保证出圣典。' :
      shield ? '盾牌要未腐化并有空增幅器槽，按你找到的那一面填价。制作会消耗原盾。' :
      gift ? '这笔只算 300 片。培育还需虫巢之血，别把赠礼当作成品裂隙石。' :
      ritual ? '复刷算 5 份单价。首通交五种任务部件，打王不保证掉目标雕像。' :
      star ? '按能交易的成品票算，首通任务版不计。畸变者可能掉其他物品。' :
      ticket ? '这里只计入场票。即使没掉目标，票也会消耗。' : '按上面的数量乘单价，其他开销可自行加到单轮成本。';
    const ref = pricing.parts.some(p=>p.unit !== null) ? '灰字沿用单件估价，实际买价可直接改。' : '材料单价仅用于这次试算。';
    sheet.appendChild(el('div','workbench-note', ref+message));
    if (ritual || star) {
      alternative = compareTicket(ritual, costField, refresh);
      sheet.appendChild(alternative.node);
    }
    refresh();
    return sheet;
  }

  function buildDrawerPriceSection(item, pricing) {
    const sec = el('section', 'drawer-section');
    const head = el('div', 'sec-head');
    head.append(el('h3', '', '报价与本机核算'), el('small', '', '单件估价不等于每轮收益'));

    const box = el('div', 'price-workbench');

    // Readout row
    const readout = el('div', 'price-readout-row');

    // Cell 1: Effective Sell Price
    const c1 = el('div', 'metric-cell');
    c1.appendChild(el('span', 'metric-label', '单件卖价'));
    const v1 = el('span', 'metric-val num');
    const s1 = el('span', 'metric-sub');
    if (pricing.effectiveSellD !== null) {
      v1.textContent = fmtD(pricing.effectiveSellD);
      s1.textContent = pricing.sellSource === 'local' ? '本机自填' : '参考估价 · ' + (window.Poe2ReferencePrices?.time(pricing.asOfMs) || formatAgeShort(pricing.ageMs));
    } else if (pricing.publicState === 'unconfirmed') {
      v1.textContent = '赛季待核';
      s1.textContent = '暂停比价';
    } else if (pricing.publicState === 'season-expired') {
      v1.textContent = '赛季失效';
      v1.classList.add('is-danger');
      s1.textContent = '公开价已停用';
    } else if (pricing.publicState === 'stale') {
      v1.textContent = '已过期';
      v1.classList.add('is-warn');
      s1.textContent = '超过 4 小时未排行';
    } else if (pricing.publicState === 'missing-time') {
      v1.textContent = '缺时间戳';
      v1.classList.add('is-warn');
      s1.textContent = '未参与排行';
    } else {
      v1.textContent = '未报价';
      v1.classList.add('is-muted');
      s1.textContent = '可下方手填';
    }
    c1.append(v1, s1);

    // Cell 2: Cost per run
    const c2 = el('div', 'metric-cell');
    c2.appendChild(el('span', 'metric-label', pricing.costSource === 'materials' ? (item.method === '合成' ? '单轮材料费' : '复刷票费') : '单轮成本'));
    const v2 = el('span', 'metric-val num');
    const s2 = el('span', 'metric-sub');
    if (pricing.effectiveCostD !== null) {
      v2.textContent = fmtD(pricing.effectiveCostD);
      s2.textContent = pricing.costSource === 'local' ? '本机自填' : pricing.costSource === 'materials' ? '按单价估算' : '公开参考';
    } else {
      v2.textContent = '未填写';
      v2.classList.add('is-muted');
      s2.textContent = item.minutes !== null ? '参考 ' + fmtNum(item.minutes, 1) + ' 分/轮' : '耗时未测';
    }
    c2.append(v2, s2);

    // Cell 3: Arithmetic difference ONLY when both exist, else time
    const c3 = el('div', 'metric-cell');
    if (pricing.effectiveSellD !== null && pricing.effectiveCostD !== null) {
      const diff = Number((pricing.effectiveSellD - pricing.effectiveCostD).toFixed(8));
      c3.appendChild(el('span', 'metric-label', '出 1 件时的差额'));
      const v3 = el('span', 'metric-val num ' + (diff < 0 ? 'is-neg' : 'is-pos'), (diff > 0 ? '+' : '') + fmtNum(diff, Math.abs(diff) < 0.01 ? 8 : 4) + ' D');
      const random = item.method !== '合成' || pricing.parts.some(p=>p.manualOnly && p.name==='灵核');
      c3.append(v3, el('span', 'metric-sub', random ? '未计掉率和空跑' : '未扣额外开销'));
    } else {
      c3.appendChild(el('span', 'metric-label', '参考单轮耗时'));
      const sample=state.seasonValid && runSummary(item.id);
      const v3 = el('span', 'metric-val num is-muted', sample ? shortTime(sample.average) : item.minutes !== null ? fmtNum(item.minutes, 1) + ' 分钟' : '暂无实测');
      c3.append(v3, el('span', 'metric-sub',sample?'本机 '+sample.rounds+' 轮均值':'无数据时不推算'));
    }
    readout.append(c1, c2, c3);

    // Inline edit form
    const form = el('form', 'inline-price-form');
    form.noValidate = true;

    const fSell = el('label', 'field');
    fSell.appendChild(el('span', '', '手填单件价 (D)'));
    const inSell = document.createElement('input');
    inSell.type = 'number';
    inSell.min = '0';
    inSell.step = 'any';
    inSell.inputMode = 'decimal';
    inSell.name = 'sellD';
    inSell.placeholder = '如 15 或 0';
    inSell.value = pricing.localSellD !== null ? String(pricing.localSellD) : '';
    fSell.appendChild(inSell);

    const fCost = el('label', 'field');
    fCost.appendChild(el('span', '', '手填单轮成本 (D)'));
    const inCost = document.createElement('input');
    inCost.type = 'number';
    inCost.min = '0';
    inCost.step = 'any';
    inCost.inputMode = 'decimal';
    inCost.name = 'costD';
    inCost.placeholder = '如 2.5';
    inCost.value = pricing.localCostD !== null ? String(pricing.localCostD) : '';
    fCost.appendChild(inCost);

    const saveBtn = el('button', 'btn-primary', '保存');
    saveBtn.type = 'submit';

    const clearBtn = el('button', 'btn-ghost', '清空');
    clearBtn.type = 'button';
    clearBtn.disabled = !pricing.hasLocalOverride;

    const errMsg = el('div', 'modal-error');
    errMsg.hidden = true;

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const sRes = parseOptionalAmount(inSell.value);
      const cRes = parseOptionalAmount(inCost.value);
      if (!sRes.ok) {
        errMsg.textContent = '单件价：' + sRes.error;
        errMsg.hidden = false;
        return;
      }
      if (!cRes.ok) {
        errMsg.textContent = '单轮成本：' + cRes.error;
        errMsg.hidden = false;
        return;
      }
      errMsg.hidden = true;
      setItemLocalPrice(item.id, sRes.value, cRes.value);
    });

    clearBtn.addEventListener('click', function () {
      setItemLocalPrice(item.id, null, null);
    });

    form.append(fSell, fCost, saveBtn, clearBtn);

    // Status note
    const note = el('div', 'workbench-note');
    if (pricing.publicState === 'season-expired') {
      note.classList.add('is-danger');
      note.textContent = '提示：当前数据所属赛季已失效，公开报价已退出排行；手填本机价仅作个人记录。';
    } else if (pricing.publicState === 'stale') {
      note.classList.add('is-warn');
      note.textContent = '提示：估价已超过 4 小时（' + formatAgeShort(pricing.ageMs) + '），已退出排行；填本机价可恢复个人排序。';
    } else if (pricing.publicState === 'missing-time') {
      note.classList.add('is-warn');
      note.textContent = '提示：公开价缺少有效时间戳，未参与排行；可在此手填本机报价。';
    } else {
      note.textContent = '0 D 算有效报价。手填成本优先，清空后保存可恢复自动试算。';
    }

    box.appendChild(readout);
    if (pricing.parts.length && state.seasonValid) box.appendChild(buildCostParts(item, pricing, inCost));
    const convert=el('button','fx-open drawer-fx','按崇高石或整组换算 →');
    convert.type='button';
    convert.addEventListener('click',()=>openConverter('item',item.id));
    box.append(convert,form,errMsg,note);
    sec.append(head, box);
    return sec;
  }

  function buildDrawerStepsSection(item) {
    const sec = el('section', 'drawer-section how-section');
    const head = el('div', 'sec-head');
    head.append(el('h3', '', '刷法步骤'), el('small', '', item.steps.length + ' 步 · 点击节点可定位'));

    if (!item.steps.length) {
      sec.append(head, el('p', 'no-mat-note', '暂无分步流程说明。'));
      return sec;
    }

    const rail = el('div', 'step-rail');
    const list = el('ol', 'step-list');
    const stepNodes = [];
    const stepRows = [];

    item.steps.forEach(function (step, idx) {
      const numLabel = String(idx + 1).padStart(2, '0');

      const node = el('button', 'step-node');
      node.type = 'button';
      node.append(el('span', 'step-node-num num', numLabel), el('span', 'step-node-title', step.title));
      node.addEventListener('click', function () {
        stepNodes.forEach(function (n, j) {
          n.classList.toggle('active', j === idx);
        });
        stepRows.forEach(function (r, j) {
          r.classList.toggle('is-highlight', j === idx);
        });
        stepRows[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      stepNodes.push(node);
      rail.appendChild(node);

      const li = el('li', 'step-item');
      const idxBadge = el('div', 'step-idx num', String(idx + 1));
      const content = el('div', 'step-content');
      content.append(el('h4', '', step.title), el('p', '', step.body));
      li.append(idxBadge, content);
      stepRows.push(li);
      list.appendChild(li);
    });

    sec.append(head, rail, list);
    return sec;
  }

  function catalystPair(item) {
    if(!item.catalyst)return null;
    const other=state.itemById.get(item.catalyst.alternate);
    if(!other || other===item || other.catalyst?.alternate!==item.id ||
       other.catalyst.target===item.catalyst.target ||
       other.name.replace(/^精炼/,'')!==item.name.replace(/^精炼/,''))return null;
    const group=el('div','catalyst-pair');
    group.setAttribute('role','group');
    group.setAttribute('aria-label','按使用部位选择催化剂');
    const options=item.catalyst.target==='珠宝'?[other,item]:[item,other];
    options.forEach(dest=>{
      const p=resolvePricing(dest,state.nowMs,true);
      const tab=el('button','catalyst-tab');
      tab.type='button';tab.dataset.variant=dest.id;
      tab.setAttribute('aria-pressed',String(dest.id===item.id));
      const pic=el('span','use-pic');renderIconInto(pic,dest);
      const lines=el('span','');
      lines.append(el('strong','',dest.catalyst.target),el('span','',dest.name));
      const price=el('span','num variant-amount',(p.sellSource==='local'?'手填 ':'')+fmtD(p.effectiveSellD));
      if(p.effectiveSellD===null)price.classList.add('no-value');
      tab.append(pic,lines,price);
      if(dest===item)tab.disabled=true;
      else tab.addEventListener('click',()=>{
        if(history.state?.from===dest.id)history.back();
        else navigateToItem(dest.id,false,item.id);
      });
      group.appendChild(tab);
    });
    return group;
  }

  // Reverse the same links as the materials panel. A listed use can be an
  // alternative route; it must never be counted as a guaranteed output.
  function buildUses(item,from) {
    const related=state.items.filter(x=>x.id!==item.id && x.materials.some(m=>m.name===item.name));
    if (!related.length) return null;
    const groups=new Map();
    related.forEach(dest=>{
      const kind=dest.name.endsWith('的命运')?'命运':dest.catalyst?'催化剂':dest.category;
      if(!groups.has(kind))groups.set(kind,[]);
      const p=resolvePricing(dest,state.nowMs,true);
      groups.get(kind).push({dest,price:p.effectiveSellD,own:p.sellSource==='local'});
    });
    const box=el('section','drawer-section use-panel');
    box.dataset.total=String(related.length);
    const head=el('div','sec-head');
    head.append(el('h3','','拿到后能刷什么'),el('small','',related.length+' 条相关路线'));
    const advice=el('p','use-notes');
    const up=el('button','use-up',item.id==='inscribed-ultimatum'?'↑ 选票与续关':'↑ 查看获取步骤');
    up.type='button';
    up.addEventListener('click',()=>{
      const sec=els.drawerBody.querySelector('.how-section');
      if(sec){
        sec.tabIndex=-1;
        sec.focus({preventScroll:true});
        sec.scrollIntoView({block:'start'});
      }
    });
    const bar=el('div','use-subhead');
    bar.append(up,el('span','','按单件价排列'));
    box.append(head,bar);
    const tabs=el('div','use-tabs'),list=el('div','use-list');
    const pref=item.id+':use:',more=pref+'more';
    const options=Array.from(groups.keys());
    if(groups.has('催化剂'))options.sort((a,b)=>Number(b==='催化剂')-Number(a==='催化剂'));
    let active=options.find(v=>state.openMaterials.has(pref+v)) || options[0];
    const buttons=new Map();
    if (options.length>1){
      tabs.setAttribute('role','group');tabs.setAttribute('aria-label','用途分类');
      options.forEach(v=>{
        const tab=el('button','row-btn',v+' '+groups.get(v).length);
        tab.type='button';buttons.set(v,tab);
        tab.addEventListener('click',()=>{
          if(active===v)return;
          options.forEach(key=>state.openMaterials.delete(pref+key));
          state.openMaterials.delete(more);state.openMaterials.add(pref+v);active=v;
          draw();
        });
        tabs.appendChild(tab);
      });
      box.appendChild(tabs);
    }
    box.append(advice,list);
    function draw(){
      clearNode(list);
      advice.textContent=item.id==='inscribed-ultimatum'
        ? (active==='命运'?'挑区域等级 75 以上的十关票。看票上的命运提示，决定第一段第十关打谁。':'灵核看掉落等级和结算奖励。目标要求 65 级时，区域等级 65 至 74 的七关票也能用，不必专买命运票。')
        : (active==='催化剂'?'普通版用在戒指、项链，精炼版用在珠宝。通货槽会随机出货。':'点目标看用法。部分路线也能用其他材料，单价不含消耗与掉率。');
      buttons.forEach((b,v)=>b.setAttribute('aria-pressed',String(active===v)));
      const all=groups.get(active);
      all.sort((a,b)=>(b.price??-1)-(a.price??-1));
      const expanded=state.openMaterials.has(more);
      all.slice(0,expanded?all.length:4).forEach(({dest,price,own})=>{
        const go=el('button','use-target');
        go.type='button';go.dataset.target=dest.id;
        const pic=el('span','use-pic'),desc=el('span','use-desc');
        renderIconInto(pic,dest);
        desc.append(el('strong','',dest.name),el('span','',dest.route));
        const value=el('span','use-price num',(own?'手填 ':'')+fmtD(price));
        if (price===null)value.classList.add('no-value');
        const back=from && dest.id===from.id;
        go.append(pic,desc,value,el('span','use-arrow',back?'↩':'→'));
        go.addEventListener('click',()=>back?history.back():navigateToItem(dest.id,false,item.id));
        list.appendChild(go);
      });
      if(all.length>4){
        const expand=el('button','row-btn use-more',expanded?'收起列表':'查看其余 '+(all.length-4)+' 条');
        expand.type='button';expand.setAttribute('aria-expanded',String(expanded));
        expand.addEventListener('click',()=>{
          const before=els.drawerBody.scrollTop;
          if(expanded)state.openMaterials.delete(more);else state.openMaterials.add(more);
          draw();
          if(expanded){
            box.scrollIntoView({block:'start'});
            list.querySelector('.use-more').focus({preventScroll:true});
          }else{
            els.drawerBody.scrollTop=before;
            list.querySelectorAll('.use-target')[4].focus({preventScroll:true});
          }
        });
        list.appendChild(expand);
      }
    }
    draw();return box;
  }

  function buildDrawerMaterialsSection(item) {
    const sec = el('section', 'drawer-section');
    const head = el('div', 'sec-head');
    head.append(el('h3', '', '门票与关键材料'), el('small', '', item.materials.length ? '点材料看来源' : '无固定门票'));

    if (!item.materials.length) {
      sec.append(head, el('p', 'no-mat-note', '该目标不需要专用门票或入场道具，按上方步骤直接推进即可。'));
      return sec;
    }

    const list = el('div', 'mat-list');
    item.materials.forEach(function (mat, idx) {
      const matKey = item.id + ':' + idx;
      const isOpen = state.openMaterials.has(matKey);

      const card = el('div', 'mat-item' + (isOpen ? ' is-open' : ''));
      const trigger = el('button', 'mat-trigger');
      trigger.type = 'button';
      trigger.setAttribute('aria-expanded', String(isOpen));

      const titleWrap = el('span', 'mat-title-wrap');
      titleWrap.appendChild(el('span', 'mat-name', mat.name));
      if (mat.count !== null) {
        titleWrap.appendChild(el('span', 'mat-count num', '× ' + fmtNum(mat.count, 0)));
      }
      const chevron = el('span', 'mat-chevron', isOpen ? '收起说明 ▴' : '如何获得 ▾');
      trigger.append(titleWrap, chevron);

      const panel = el('div', 'mat-panel');
      panel.hidden = !isOpen;
      panel.appendChild(el('p', 'mat-how', mat.how || '暂无额外获取说明。'));

      const ops = el('div', 'mat-panel-ops');
      const match = state.items.find(x=>x.name===mat.name && x.id!==item.id);
      if(mat.icon){
        const pic=el('img','');pic.alt='';pic.src=mat.icon;pic.width=30;pic.height=30;pic.style.objectFit='contain';titleWrap.prepend(pic);
      }
      if(match){
        const more=el('button','row-btn','查看刷法 →');
        more.type='button';more.addEventListener('click',()=>{
          if(history.state?.from===match.id)history.back();
          else navigateToItem(match.id, false, item.id);
        });
        ops.appendChild(more);
        const v=resolvePricing(match,state.nowMs).effectiveSellD;
        if(v!==null) panel.appendChild(el('p','mat-how','单件参考 '+fmtD(v)+(mat.count>1?' · '+mat.count+' 件合计 '+fmtD(v*mat.count):'')));
      }
      const copyBtn = el('button', 'row-btn', '复制名称');
      copyBtn.type = 'button';
      copyBtn.addEventListener('click', function () {
        copyText(mat.name, '已复制：' + mat.name);
      });
      ops.appendChild(copyBtn);
      panel.appendChild(ops);

      trigger.addEventListener('click', function () {
        const nowOpen = !state.openMaterials.has(matKey);
        if (nowOpen) state.openMaterials.add(matKey);
        else state.openMaterials.delete(matKey);
        card.classList.toggle('is-open', nowOpen);
        trigger.setAttribute('aria-expanded', String(nowOpen));
        chevron.textContent = nowOpen ? '收起说明 ▴' : '如何获得 ▾';
        panel.hidden = !nowOpen;
      });

      card.append(trigger, panel);
      list.appendChild(card);
    });

    sec.append(head, list);
    return sec;
  }

  /* ===== Local Price Editing ===== */
  function setItemLocalPrice(id, sellD, costD) {
    const item = state.itemById.get(id);
    if (!item) return;
    if (sellD === null && costD === null) {
      delete state.localPrices[id];
      saveLocalPrices();
      showToast('已清空本机报价：' + item.name);
    } else {
      state.localPrices[id] = {
        sellD: sellD,
        costD: costD,
        updatedAt: Date.now()
      };
      saveLocalPrices();
      showToast('已保存本机报价：' + item.name);
    }
    renderAll();
  }

  function clearAllLocalPrices() {
    if (!Object.keys(state.localPrices).length) return;
    state.localPrices = Object.create(null);
    saveLocalPrices();
    showToast('已清空全部本机填价');
    renderAll();
  }

  function openPriceModal(id, triggerEl) {
    const item = state.itemById.get(id);
    if (!item) return;
    const pricing = resolvePricing(item, state.nowMs);
    state.modalItemId = id;
    state.modalLastFocused = triggerEl || document.activeElement;

    els.priceModalTitle.textContent = '手填报价 · ' + item.name;
    els.priceModalSub.textContent = item.route + ' · 仅保存在当前浏览器';
    els.modalSellInput.value = pricing.localSellD !== null ? String(pricing.localSellD) : '';
    els.modalCostInput.value = pricing.localCostD !== null ? String(pricing.localCostD) : '';
    els.modalClearBtn.disabled = !pricing.hasLocalOverride;
    els.modalPriceError.hidden = true;

    if (pricing.publicState === 'live') {
      els.modalPriceHint.textContent = '当前公开现价：' + fmtD(pricing.publicSellD) + '（' + formatAgeShort(pricing.ageMs) + '）。填入数字将覆盖用于本机排序，0 有效。';
    } else if (pricing.publicState === 'stale') {
      els.modalPriceHint.textContent = '估价已超过 4 小时且未参与排行；填入本机单件价 D 后可按自填价参与排序。';
    } else if (pricing.publicState === 'season-expired') {
      els.modalPriceHint.textContent = '当前数据所属赛季已失效，公开价已停用；填入本机价仅作个人记录。';
    } else {
      els.modalPriceHint.textContent = 'data.json 当前未提供有效报价。可手填单件卖价 D 与单轮成本 D（0 有效，留空不填）。';
    }

    els.priceModalBackdrop.hidden = false;
    document.body.classList.add('modal-open');
    els.modalSellInput.focus({ preventScroll: true });
    els.modalSellInput.select();
  }

  function closePriceModal() {
    if (els.priceModalBackdrop.hidden) return;
    state.modalItemId = null;
    els.priceModalBackdrop.hidden = true;
    if (state.openItemId === null) {
      document.body.classList.remove('modal-open');
    }
    if (state.modalLastFocused && typeof state.modalLastFocused.focus === 'function') {
      state.modalLastFocused.focus({ preventScroll: true });
    }
    state.modalLastFocused = null;
  }

  /* ===== Events ===== */
  els.themeToggle.addEventListener('click', function () {
    applyTheme(document.documentElement.dataset.theme !== 'dark');
  });

  els.refreshBtn.addEventListener('click', function () {
    loadData(true);
  });

  els.searchInput.addEventListener('input', function () {
    state.query = els.searchInput.value.trim();
    els.searchClear.hidden = !state.query;
    renderAll();
  });

  els.searchClear.addEventListener('click', function () {
    state.query = '';
    els.searchInput.value = '';
    els.searchClear.hidden = true;
    renderAll();
    els.searchInput.focus();
  });

  els.categoryTabs.addEventListener('click', function (ev) {
    const btn = ev.target.closest('.cat-tab');
    if (!btn) return;
    state.category = btn.dataset.category || 'all';
    renderAll();
  });

  els.methodGroup.addEventListener('click', function (ev) {
    const btn = ev.target.closest('.method-btn');
    if (!btn) return;
    state.method = btn.dataset.method || 'all';
    renderAll();
  });

  els.clearPinsBtn.addEventListener('click', clearAllPins);
  els.clearLocalPricesBtn.addEventListener('click', clearAllLocalPrices);

  els.drawerCloseBtn.addEventListener('click', function () {
    navigateToCatalog(false);
  });

  els.drawerBackdrop.addEventListener('click', function (ev) {
    if (ev.target === els.drawerBackdrop) {
      navigateToCatalog(false);
    }
  });

  els.drawerPinBtn.addEventListener('click', function () {
    if (state.openItemId) togglePin(state.openItemId);
  });

  els.drawerCopyLinkBtn.addEventListener('click', function () {
    if (!state.openItemId) return;
    const url = new URL(location.pathname + '#/item/' + state.openItemId, location.origin).href;
    copyText(url, '已复制详情链接');
  });

  els.priceModalClose.addEventListener('click', closePriceModal);
  els.modalCancelBtn.addEventListener('click', closePriceModal);
  els.priceModalBackdrop.addEventListener('click', function (ev) {
    if (ev.target === els.priceModalBackdrop) closePriceModal();
  });

  els.modalClearBtn.addEventListener('click', function () {
    if (!state.modalItemId) return;
    const id = state.modalItemId;
    closePriceModal();
    setItemLocalPrice(id, null, null);
  });

  els.priceModalForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!state.modalItemId) return;
    const sRes = parseOptionalAmount(els.modalSellInput.value);
    const cRes = parseOptionalAmount(els.modalCostInput.value);
    if (!sRes.ok) {
      els.modalPriceError.textContent = '单件价：' + sRes.error;
      els.modalPriceError.hidden = false;
      return;
    }
    if (!cRes.ok) {
      els.modalPriceError.textContent = '单轮成本：' + cRes.error;
      els.modalPriceError.hidden = false;
      return;
    }
    els.modalPriceError.hidden = true;
    const id = state.modalItemId;
    closePriceModal();
    setItemLocalPrice(id, sRes.value, cRes.value);
  });

  document.addEventListener('keydown', function (ev) {
    if (fx.dialog.open || usageDialog.open || runeDialog.open || runDialog.open || document.getElementById('batch').open) return;
    if (ev.key === 'Escape') {
      if (!els.priceModalBackdrop.hidden) {
        ev.preventDefault();
        closePriceModal();
        return;
      }
      if (!els.drawerBackdrop.hidden) {
        ev.preventDefault();
        navigateToCatalog(false);
        return;
      }
    }
    if (
      ev.key === '/' &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey &&
      els.drawerBackdrop.hidden &&
      els.priceModalBackdrop.hidden &&
      document.activeElement !== els.searchInput &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement ? document.activeElement.tagName : '')
    ) {
      ev.preventDefault();
      els.searchInput.focus();
    }
  });

  window.addEventListener('hashchange', syncRouteFromUrl);
  window.addEventListener('popstate', syncRouteFromUrl);

  // Periodic freshness re-check (2-hour TTL auto-enforcement)
  function recheckPrices() {
    if (!state.items.length) return;
    const previous = state.nowMs;
    state.nowMs = Date.now();
    const crossed = state.items.some(it => {
      const expires = parseAsOfMs(it.asOf) + PRICE_TTL_MS;
      return previous < expires && expires <= state.nowMs;
    });
    if (runeDialog.open && crossed) refreshShapes();
    if (fx.dialog.open) previewConversion();
    if (batch.open) quoteRate(batchRate);
    if(els.drawerBackdrop.hidden && els.priceModalBackdrop.hidden) renderAll();
    else if (crossed) renderAll(true);
  }
  setInterval(recheckPrices, FRESHNESS_TICK_MS);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheckPrices();});


  // Keep a manual exchange ratio in this tab only. The calculation never
  // fetches prices and a snapshot is valid only while its own clock is fresh.
  let typedRate=null;
  const fx={
    dialog:document.getElementById('convertQuote'), form:document.getElementById('convertForm'),
    field:document.getElementById('fxField'), name:document.getElementById('fxItem'),
    d:document.getElementById('fxD'), e:document.getElementById('fxE'),
    qty:document.getElementById('fxCount'), qtyRow:document.getElementById('fxCountRow'),
    qtyText:document.getElementById('fxCountLabel'), output:document.getElementById('fxOutput'),
    apply:document.getElementById('fxSubmit'), mode:null, item:null, options:[]
  };
  function rateField(id){
    const wrap=document.getElementById(id+'RateBox');
    const label=el('label','field rate-field'), input=el('input','');
    input.id=id+'Rate';input.type='number';input.inputMode='decimal';
    input.min='0';input.step='any';input.max='1000000000';input.autocomplete='off';
    const tip=el('small','rate-note');
    label.append(el('span','','1 神圣石 D 可换多少崇高石 E'),input);
    wrap.append(label,tip);
    const pair={input,tip};
    input.addEventListener('input',()=>quoteRate(pair));
    return pair;
  }
  const fxRate=rateField('fx'),batchRate=rateField('batch');
  function currentRate(r) {
    if(!state.seasonValid || state.pulsePending || !r || !isValidAmount(r.value) || !r.value)return false;
    const age=Date.now()-r.at;
    return Number.isFinite(age) && age>=-FUTURE_SKEW_MS && age<PRICE_TTL_MS;
  }
  function quoteRate(pair) {
    const {input,tip}=pair;
    const saved=typedRate?.season===state.season && currentRate(typedRate)?typedRate:null;
    const cached=currentRate(state.conversion)?state.conversion:null;
    const fallback=saved||cached;
    input.placeholder=fallback?String(fallback.value):'用 E 时填写';
    if(input.validity.badInput || input.value!==''){
      const n=input.valueAsNumber;
      if(!isValidAmount(n) || n<=0){
        tip.textContent='汇率需要大于零。';return null;
      }
      tip.textContent='采用手填汇率。本页可复用两小时，刷新后清空。';
      return n;
    }
    if(!fallback){
      tip.textContent='只用神圣石时无需汇率。';return null;
    }
    const time=new Date(fallback.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai',hour12:false});
    tip.textContent=(saved?'沿用本页手填':'本机缓存估算')+' · 北京时间 '+time+'，可手填覆盖。';
    return fallback.value;
  }
  function keepRate(pair) {
    if(pair.input.value!==''){
      const value=quoteRate(pair);
      if (value)typedRate={value,at:Date.now(),season:state.season};
    }
  }
  function toDivines(div,ex,qty,ratio){
    if(!isValidAmount(div)||!isValidAmount(ex)||!Number.isSafeInteger(qty)||qty<1||qty>1000000)return null;
    if(ex>0 && (!isValidAmount(ratio)||ratio<=0))return null;
    const result=(div+(ex?ex/ratio:0))/qty;
    if(!isValidAmount(result))return null;
    if(result===0 && (div>0||ex>0))return null;
    return Number(result.toPrecision(14));
  }
  function fxTarget() {
    const dest=fx.options[Number(fx.field.value)];
    if(!dest)return null;
    let root=null;
    if((fx.mode==='item' || fx.mode==='trial') && state.openItemId===fx.item && !els.drawerBackdrop.hidden)root=els.drawerBody;
    if(fx.mode==='modal' && state.modalItemId===fx.item && !els.priceModalBackdrop.hidden)root=els.priceModalBackdrop;
    if(fx.mode==='run' && runDialog.open && runItem===fx.item)root=runForm;
    return root?.querySelector('input[name="'+dest.key+'"]')||null;
  }
  function previewConversion() {
    const dest=fx.options[Number(fx.field.value)];
    const rate=quoteRate(fxRate);
    const total=fx.mode==='run';
    fx.qtyRow.hidden=total;
    fx.qtyText.textContent=dest?.key==='costD'?'这笔费用覆盖几轮':'这组有几件';
    const qty=total?1:fx.qty.valueAsNumber;
    fx.apply.disabled=true;fx.output.dataset.ok="no";
    function reject(reason){fx.output.textContent=reason;return null;}
    if(!state.seasonValid||state.pulsePending)return reject('等当前赛季确认后再换算。');
    if(!fxTarget())return reject('原表已关闭，请回物品页重新选择。');
    if(fx.d.validity.badInput||fx.e.validity.badInput)return reject('金额请填有效数字。');
    if(!fx.d.value&&!fx.e.value)return reject('填一项或两项总额。没卖出可以填零。');
    const div=fx.d.value===''?0:fx.d.valueAsNumber;
    const ex=fx.e.value===''?0:fx.e.valueAsNumber;
    if(!isValidAmount(div)||!isValidAmount(ex))return reject('金额不能为负，最大 10 亿。');
    if(!Number.isSafeInteger(qty)||qty<1||qty>1000000)return reject('数量需为 1 到 100 万之间的整数。');
    if(ex>0&&!rate)return reject('先填写 1 D 能换多少 E。');
    const value=toDivines(div,ex,qty,rate);
    if(value===null)return reject('结果超出可填范围，请检查金额和汇率。');
    const amount=fmtNum(value,8);
    fx.output.textContent=(total?'本批合计':dest.key==='costD'?'平均每轮':'每件')+' '+(value>0 && Number(amount.replace(/,/g,''))===0?'<0.00000001':amount)+' D';
    fx.apply.disabled=false;fx.output.dataset.ok="yes";
    return value;
  }
  function openConverter(mode,id) {
    const item=state.itemById.get(id);
    if(!item)return;
    fx.item=id;fx.mode=mode;fx.name.textContent=item.name;
    fx.options=mode==='run'
      ? [{key:'spent',label:'本批总开销'},{key:'sold',label:'本批已卖收入'}]
      : [{key:'sellD',label:'单件卖价'},{key:'costD',label:'单轮成本'}];
    if(mode==='trial'){
      fx.options=Array.from(els.drawerBody.querySelectorAll('.trial-panel input[data-money]'),n=>({
        key:n.name,label:n.getAttribute('aria-label')
      })).filter(o=>/^trial-(?:ticket|price-[0-2])$/.test(o.key));
      if(!fx.options.length)return;
    }
    if(mode==='item'){
      els.drawerBody.querySelectorAll('.cost-parts input').forEach(input=>{
        if(/^(?:buy-\d+|alt-key|alt-maps)$/.test(input.name))fx.options.push({key:input.name,label:input.getAttribute('aria-label')||'材料单价'});
      });
    }
    clearNode(fx.field);
    fx.options.forEach((option,index)=>{
      const node=el('option','',option.label);node.value=String(index);fx.field.appendChild(node);
    });
    fx.form.reset();fx.field.value='0';fxRate.input.value='';
    fx.dialog.showModal();previewConversion();fx.e.focus();
  }
  document.getElementById('modalConvert').onclick=()=>openConverter('modal',state.modalItemId);
  document.getElementById('runConvert').onclick=()=>openConverter('run',runItem);
  document.getElementById('fxClose').onclick=()=>fx.dialog.close();
  fx.dialog.addEventListener('click',ev=>{
    if(ev.target!==fx.dialog)return;
    const r=fx.dialog.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)fx.dialog.close();
  });
  fx.form.addEventListener('input',previewConversion);
  fx.field.addEventListener('change',previewConversion);
  fx.form.addEventListener('submit',ev=>{
    ev.preventDefault();
    const n=previewConversion();
    const target=fxTarget();
    if(n===null||!target)return;
    if(fx.e.valueAsNumber>0)keepRate(fxRate);
    target.value=String(n);
    target.dispatchEvent(new Event('input',{bubbles:true}));
    fx.dialog.close();
    target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
  });
  const batch = document.getElementById('batch');
  document.getElementById('bulkOpen').onclick=()=>{
    batchRate.input.value='';quoteRate(batchRate);
    document.getElementById('batchFeedback').textContent='';
    batch.showModal();document.getElementById('batchText').focus();
  };
  document.getElementById('bulkClose').onclick=()=>batch.close();
  document.getElementById('bulkSave').onclick=()=>{
    const text=document.getElementById('batchText');
    const feedback=document.getElementById('batchFeedback');
    const pending=new Map();
    if(!state.seasonValid||state.pulsePending){feedback.textContent='赛季未确认，暂不写入报价。';return;}
    const rate=quoteRate(batchRate);
    let usedRate=false;
    const rows=text.value.trim().split(/[\r\n]+/);
    for (const [idx,line] of rows.entries()){
      const match=line.trim().match(/^(.+?)[ \t，,：:]+(\d+(?:\.\d{1,8})?)\s*([dDeE]|崇高石|神圣石)?(?:\s*[/／]\s*([1-9]\d{0,6}))?$/);
      const entry=match&&state.items.find(x=>x.name===match[1].trim());
      if(!entry||!isValidAmount(Number(match[2]))||pending.has(entry.id)){
        feedback.textContent='请检查第 '+(idx+1)+' 行的全名、重复项、金额或件数。本次没有保存。';return;
      }
      const isE=/^(?:[eE]|崇高石)$/.test(match[3]||'');
      const amount=Number(match[2]);
      if(isE&&amount>0&&!rate){
        feedback.textContent='第 '+(idx+1)+' 行用了崇高石。请先补汇率，本次没有保存。';return;
      }
      const value=toDivines(isE?0:amount,isE?amount:0,Number(match[4]||'1'),rate);
      if(value===null){feedback.textContent='第 '+(idx+1)+' 行换算超出范围，本次没有保存。';return;}
      usedRate=usedRate||(isE&&amount>0);
      pending.set(entry.id,value);
    }
    if(usedRate)keepRate(batchRate);
    for (const [id,value] of pending) {
      const old=state.localPrices[id];
      state.localPrices[id]={sellD:value,costD:old?old.costD:null,updatedAt:Date.now()};
    }
    saveLocalPrices();text.value='';feedback.textContent='';batch.close();renderAll();showToast('已按 '+pending.size+' 条自填单价重新排序');
  };
  setInterval(()=>{if(!document.hidden && !state.loading && els.drawerBackdrop.hidden && els.priceModalBackdrop.hidden && !batch.open && !runeDialog.open && !usageDialog.open)loadData(false)},300000);
  /* ===== Boot ===== */
  applyTheme(document.documentElement.dataset.theme !== 'light');
  loadData(false);
})();
