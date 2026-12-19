// Shared POE2 navigation
(() => {
  'use strict';

  // A cached document can point to a newer application with a different DOM.
  if (!document.getElementById('boardCount')) {
    const legacy = document.createElement('script');
    legacy.src = new URL('market-legacy.6419e46b30fda50b.js', document.currentScript.src);
    legacy.integrity = 'sha256-ZBnkazD9pQtsmMSBvY4Yct0oPEQqDc6zbEQVxAFKDSk=';
    document.head.append(legacy);
    return;
  }
  const API_URL = './board.json';
  let verifiedBoard = null;
  const AUTO_REFRESH_MS = 5 * 60 * 1000;
  const FETCH_TIMEOUT_MS = 15000;
  const VALID_VIEWS = ['community', 'market', 'routes'];

  const STATE_META = Object.freeze({
    ok: { label: '正常', cls: 'tag-state-ok' },
    partial: { label: '单边', cls: 'tag-state-partial' },
    stale: { label: '偏旧', cls: 'tag-state-stale' },
    invalid: { label: '异常', cls: 'tag-state-invalid' },
    missing: { label: '缺价', cls: 'tag-state-missing' },
    manual: { label: '自填', cls: 'tag-state-manual' }
  });

  const KIND_META = Object.freeze({
    gem: { label: '宝石', glyph: '宝', order: 0 },
    ticket: { label: '门票', glyph: '票', order: 1 },
    rate: { label: '汇率', glyph: '汇', order: 2 }
  });

  const SAFE_SITE_ROUTE_RE = /^\/poe2\/(?:#\/(?:gem\/[1-9]\d*|route\/[a-z0-9-]+|item\/[a-z0-9-]+))?$/;

  /* ===== DOM Refs ===== */
  const leaguePillEl = document.getElementById('leaguePill');
  const boardMetaEl = document.getElementById('boardMeta');
  const syncStatusEl = document.getElementById('syncStatus');
  const refreshBtn = document.getElementById('refreshBtn');
  const refreshBtnLabel = document.getElementById('refreshBtnLabel');
  const globalAlertsEl = document.getElementById('globalAlerts');
  const footerSourceEl = document.getElementById('footerSource');

  const tabButtons = Array.from(document.querySelectorAll('.poe-nav [data-board-view]'));
  const panels = {
    community: document.getElementById('panel-community'),
    market: document.getElementById('panel-market'),
    routes: document.getElementById('panel-routes')
  };
  const boardCount = document.getElementById('boardCount');

  // Community refs
  const communityModeBadgeEl = document.getElementById('communityModeBadge');
  const communityMetaTextEl = document.getElementById('communityMetaText');
  const communitySortGroup = document.getElementById('communitySortGroup');
  const realmFilterGroup = document.getElementById('realmFilterGroup');
  const communityContentEl = document.getElementById('communityContent');

  // Market refs
  const rateStripEl = document.getElementById('rateStrip');
  const kindFilterGroup = document.getElementById('kindFilterGroup');
  const marketSearchInput = document.getElementById('marketSearch');
  const marketSearchClearBtn = document.getElementById('marketSearchClear');
  const marketContentEl = document.getElementById('marketContent');

  // Routes refs
  const routesSummaryBarEl = document.getElementById('routesSummaryBar');
  const routesContentEl = document.getElementById('routesContent');

  /* ===== State ===== */
  const state = {
    view: readViewFromLocation(),
    board: null,
    loading: true,
    refreshing: false,
    error: null,
    lastLoadedAt: null,
    nextLocalRefreshAt: null,
    archive: new URLSearchParams(location.search).get('season')==='history',
    commSort: 'latest', // 'latest' | 'hot' | 'observed'
    commRealm: 'all',   // 'all' | 'map' | 'boss' | 'ticket'
    marketKind: 'all',  // 'all' | 'gem' | 'ticket' | 'rate'
    marketQuery: ''
  };

  let requestSeq = 0;
  let activeAbort = null;
  let refreshTimer = null;

  /* ===== Safe DOM & Formatting Helpers ===== */
  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function cleanStr(v) {
    return typeof v === 'string' ? v.trim() : '';
  }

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

  function safeInternalRoute(raw) {
    const s = cleanStr(raw);
    if (!s) return null;
    return SAFE_SITE_ROUTE_RE.test(s) || s === '/poe2/?view=efficiency&kind=sale' ? s : null;
  }

  function fmtNum(n, maxDecimals = 2) {
    if (!isFiniteNum(n)) return '—';
    if (n !== 0 && Math.abs(n)<0.01) maxDecimals = Math.min(8,Math.max(maxDecimals,1-Math.floor(Math.log10(Math.abs(n)))));
    const fixed = Number(n.toFixed(maxDecimals));
    const normalized = Object.is(fixed, -0) ? 0 : fixed;
    return normalized.toLocaleString('zh-CN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals
    });
  }

  function fmtQty(n) {
    if (!isFiniteNum(n)) return '—';
    return Math.round(n).toLocaleString('zh-CN');
  }

  function fmtUnit(unit) {
    const u = cleanStr(unit).toUpperCase();
    if (u === 'D' || u === 'E') return u;
    return cleanStr(unit);
  }

  function fmtPriceWithUnit(val, unit) {
    if (!isFiniteNum(val)) return '—';
    const u = fmtUnit(unit);
    return u ? `${fmtNum(val, 2)} ${u}` : fmtNum(val, 2);
  }

  function fmtD(val) {
    if (!isFiniteNum(val)) return '缺失';
    return `${fmtNum(val, 2)} D`;
  }

  function fmtDuration(sec) {
    if (!isFiniteNum(sec) || sec <= 0) return '缺失';
    const total = Math.round(sec);
    if (total < 60) return `${total} 秒`;
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const rem = total % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours} 时 ${mins} 分` : `${hours} 时`;
    }
    return rem > 0 ? `${mins} 分 ${String(rem).padStart(2, '0')} 秒` : `${mins} 分`;
  }

  const BJ_SHORT_FMT = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const BJ_TIME_ONLY_FMT = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  function parseTimestamp(raw) {
    const s = cleanStr(raw);
    if (!s) return null;
    const ms = Date.parse(s);
    return Number.isFinite(ms) ? ms : null;
  }

  function formatBeijing(raw, mode = 'short') {
    const ms = typeof raw === 'number' ? (Number.isFinite(raw) ? raw : null) : parseTimestamp(raw);
    if (ms === null) return '';
    try {
      const date = new Date(ms);
      if (mode === 'time') {
        return BJ_TIME_ONLY_FMT.format(date);
      }
      const parts = BJ_SHORT_FMT.formatToParts(date);
      const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
      return `${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
    } catch {
      return '';
    }
  }

  function normalizeKind(raw) {
    const k = cleanStr(raw).toLowerCase();
    return Object.prototype.hasOwnProperty.call(KIND_META, k) ? k : 'other';
  }

  function normalizeState(raw) {
    const s = cleanStr(raw).toLowerCase();
    return Object.prototype.hasOwnProperty.call(STATE_META, s) ? s : 'missing';
  }

  /* ===== View Routing (?view=community|market|routes) ===== */
  function readViewFromLocation() {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      if (v && VALID_VIEWS.includes(v)) return v;
    } catch {
      // ignore
    }
    return 'community';
  }

  function syncUrlView(view, replace = false) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', view);
      if (url.href !== window.location.href) {
        window.history[replace ? 'replaceState' : 'pushState']({ view }, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore if history API unavailable
    }
  }

  function setView(view, opts = {}) {
    const next = VALID_VIEWS.includes(view) ? view : 'community';
    state.view = next;
    window.Poe2Nav?.marketView?.(next);
    if (document.querySelector('.gd-dialog[open]')) document.querySelector('.gd-dialog-close')?.click();

    for (const key of VALID_VIEWS) {
      panels[key].hidden = key !== next;
    }

    if (opts.syncUrl !== false) {
      syncUrlView(next, Boolean(opts.replace));
    }

    renderAll();
  }

  for (const link of tabButtons) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setView(link.dataset.boardView);
    });
  }

  window.addEventListener('popstate', () => {
    state.archive = new URLSearchParams(location.search).get('season') === 'history';
    setView(readViewFromLocation(), { syncUrl: false });
  });

  /* ===== Data Fetching & Auto Refresh ===== */
  function scheduleNextRefresh() {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    state.nextLocalRefreshAt = Date.now() + AUTO_REFRESH_MS;
    refreshTimer = window.setTimeout(() => {
      loadBoard({ manual: false });
    }, AUTO_REFRESH_MS);
  }

  function describeFetchError(err, status) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return '当前似乎处于离线状态，无法连接网站。';
    }
    if (status) {
      return `接口返回异常状态（HTTP ${status}），请稍后重试。`;
    }
    if (err && err.name === 'AbortError') {
      return '请求超时（超过 15 秒未响应），请检查网络后重试。';
    }
    return '攻略数据暂时无法加载，请刷新重试。';
  }

  function normalizeBoard(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.schemaVersion !== 2) {
      throw new Error('接口返回的 JSON 结构无效');
    }
    return {
      league: cleanStr(raw.league),
      season:cleanStr(raw.season),
      fetchedAt: cleanStr(raw.fetchedAt),
      nextAt: cleanStr(raw.nextAt),
      warning: cleanStr(raw.warning),
      source: cleanStr(raw.source),
      archives: Array.isArray(raw.archives) ? raw.archives.filter(x=>x && x.validity!=='current' && x.name && x.buy && x.steps && !x.url) : [],
      edition:raw.edition || {}, communityMode: cleanStr(raw.communityMode), scanWarning: cleanStr(raw.scanWarning),
      communityAt: cleanStr(raw.communityAt),
      community: Array.isArray(raw.community) ? raw.community.filter(x => x && x.validity==='current' && x.season===raw.season && x.name && x.buy && Array.isArray(x.steps) && x.steps.length>=3 && !x.url && !x.title) : [],
      quotes: Array.isArray(raw.quotes) ? raw.quotes.filter((x) => x && typeof x === 'object') : [],
      routes: Array.isArray(raw.routes) ? raw.routes.filter((x) => x && typeof x === 'object') : []
    };
  }

  async function loadBoard({ manual = false } = {}) {
    const seq = ++requestSeq;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeAbort = controller;
    const timeoutId = controller
      ? window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
      : null;

    if (!state.board) {
      state.loading = true;
    }
    state.refreshing = true;
    renderHeader();
    if (!state.board) {
      renderActiveView();
    }

    let httpStatus = 0;
    try {
      const resp = await fetch(API_URL, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined
      });
      if (!resp.ok) {
        httpStatus = resp.status;
        throw new Error(`HTTP ${resp.status}`);
      }
      if (!window.readPublicEdition) throw new Error('赛季校验资源未加载');
      const base = await window.readPublicEdition(await resp.json(),controller?.signal);
      if (seq !== requestSeq) return;
      verifiedBoard = base.season ? base : null;
      const data = window.PoePrices?.apply(base) ?? base;
      if (!data.community.length && data.archives.length && !data.season) state.archive=true;
      if (seq !== requestSeq) return;

      const priorSeason = state.board?.season;
      state.board = normalizeBoard(data);
      window.Poe2BoardReferences?.load(state.board.season ? state.board.league : null, renderAll);
      state.error = null;
      state.loading = false;
      if (priorSeason !== undefined && priorSeason !== state.board.season) document.querySelector('.gd-dialog-close')?.click();
      state.lastLoadedAt = Date.now();
    } catch (err) {
      if (seq !== requestSeq) return;
      state.loading = false;
      verifiedBoard = null;
      window.Poe2BoardReferences?.load(null, renderAll);
      state.error = describeFetchError(err, httpStatus);
      if (state.board) {
        const b=state.board;
        document.querySelector('.gd-dialog-close')?.click();
        b.archives.push(...b.community.map(x=>({...x,validity:'unknown',seasonTag:'赛季待核',
          prices:[],related:[],authors:0,netDph:null})));
        b.community=[]; b.routes=[]; b.quotes=[];
        b.league='赛季待核';
        b.warning='离线期间暂停显示榜单和价格，可从历史参考查看步骤。';
      }
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
      if (seq === requestSeq) {
        activeAbort = null;
        state.refreshing = false;
        scheduleNextRefresh();
        renderAll();
      }
    }
  }

  refreshBtn.addEventListener('click', () => {
    loadBoard({ manual: true });
  });

  window.addEventListener('online', () => {
    if (state.error) {
      loadBoard({ manual: false });
    }
  });

  /* ===== Header & Global Alerts ===== */
  function renderHeader() {
    const titles = { community: state.archive ? '历史刷法参考' : '社区刷法', market: '行情与我的报价', routes: '刷图收益' };
    document.querySelector('.site-title').textContent = titles[state.view];
    document.title = titles[state.view] + ' · 流放刷宝玩法攻略';
    const b = state.board;
    boardCount.hidden = !b;
    const referenceTime = document.getElementById('boardReferenceTime');
    const sample = window.Poe2BoardReferences?.stamp();
    referenceTime.hidden = !sample;
    if (sample) {
      referenceTime.dateTime = sample;
      referenceTime.textContent = '参考估价采集于 ' + window.Poe2BoardReferences?.time(sample);
    }
    if (b) {
      const counts = {
        community: state.archive ? b.archives.length + ' 条历史刷法' : b.community.length + ' 条社区刷法',
        market: b.quotes.length + ' 项可填报价',
        routes: b.routes.length + ' 条收益路线'
      };
      boardCount.textContent = counts[state.view];
    }

    refreshBtn.disabled = state.refreshing;
    refreshBtn.classList.toggle('is-loading', state.refreshing);
    refreshBtnLabel.textContent = state.refreshing ? '刷新中…' : '刷新';

    if (b && b.league) {
      leaguePillEl.textContent = b.league;
      leaguePillEl.hidden = false;
    } else {
      leaguePillEl.hidden = true;
    }

    if (b) {
      boardMetaEl.textContent=state.view==='market' ?
        '按游戏市集单价填写。报价只保存在本浏览器，按赛季分开，不会上传。' :
        '按「我的报价」比较门票成本。没有可靠样本的路线只算投入。';
      if (state.view === 'community') {
        boardMetaEl.textContent = state.archive ? '旧赛季的门票、掉落可能已经变化。下单前先查当季攻略。' : '点开玩法，看门票、流程、掉落和卖法。';
      }
      footerSourceEl.textContent = b.source ? `报价方式：${b.source}` : '';

    } else if (state.loading) {
      boardMetaEl.textContent = '正在读取攻略数据…';
    } else {
      boardMetaEl.textContent = '暂未获取到数据 · 可点击右侧刷新重试';
    }

    if (state.refreshing) {
      syncStatusEl.textContent = '刷新页面…';
    } else if (state.error && state.board) {
      syncStatusEl.textContent = '上次刷新失败';
    } else if (state.error) {
      syncStatusEl.textContent = '连接失败';
    } else if (state.lastLoadedAt) {
      syncStatusEl.textContent = `页面刷新 ${formatBeijing(state.lastLoadedAt, 'time')}`;
    } else {
      syncStatusEl.textContent = '每 5 分钟更新';
    }
  }

  function renderGlobalAlerts() {
    clearNode(globalAlertsEl);

    if (state.view !== 'community' && state.board && state.board.warning) {
      const warnBar = el('div', 'alert-banner is-warn');
      warnBar.setAttribute('role', 'status');
      warnBar.appendChild(el('span', '', `提示：${state.board.warning}`));
      globalAlertsEl.appendChild(warnBar);
    }

    if (state.error && state.board) {
      const errBar = el('div', 'alert-banner is-error');
      errBar.setAttribute('role', 'alert');
      errBar.appendChild(el('span', '', '刷新失败，赛季待核。可查看历史参考。'));
      const retry = el('button', 'alert-retry-btn', '立即重试');
      retry.type = 'button';
      retry.addEventListener('click', () => loadBoard({ manual: true }));
      errBar.appendChild(retry);
      globalAlertsEl.appendChild(errBar);
    }
  }

  function renderLoadingSkeleton(container) {
    clearNode(container);
    const wrap = el('div', 'skeleton-list');
    wrap.setAttribute('role', 'status');
    wrap.setAttribute('aria-label', '正在加载数据');
    for (let i = 0; i < 4; i++) {
      wrap.appendChild(el('div', 'skeleton-card'));
    }
    container.appendChild(wrap);
  }

  function renderInitialError(container) {
    clearNode(container);
    const card = el('div', 'state-card');
    card.setAttribute('role', 'alert');
    card.appendChild(el('h2', '', '暂时无法加载看板数据'));
    card.appendChild(el('p', '', state.error || '请求失败，请检查网络后重试。'));
    const actions = el('div', 'state-actions');
    const retry = el('button', 'btn-action is-primary', '立即重试');
    retry.type = 'button';
    retry.addEventListener('click', () => loadBoard({ manual: true }));
    actions.appendChild(retry);
    card.appendChild(actions);
    container.appendChild(card);
  }

  /* ===== Panel 1: 社区刷法 ===== */
  communitySortGroup.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-comm-sort]');
    if (!btn) return;
    const mode = btn.dataset.commSort;
    if (mode !== 'latest' && mode !== 'hot' && mode !== 'observed') return;
    state.commSort = mode;
    updateCommunityToolbar();
    renderCommunity();
  });

  realmFilterGroup.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-realm]');
    if (!btn) return;
    const realm = btn.dataset.realm;
    if (!['all', 'map', 'boss', 'ticket'].includes(realm)) return;
    state.commRealm = realm;
    updateCommunityToolbar();
    renderCommunity();
  });

  const seasonGroup = document.getElementById('seasonGroup');
  seasonGroup.addEventListener('click', ev => {
    const btn=ev.target.closest('button[data-season-tab]');
    if (!btn) return;
    state.archive = btn.dataset.seasonTab==='archives';
    state.commRealm='all';
    state.commSort='latest';
    const u=new URL(location.href);
    if(state.archive) u.searchParams.set('season','history'); else u.searchParams.delete('season');
    u.searchParams.delete('guide');
    history.replaceState(null,'',u);
    renderAll();
  });
  function updateCommunityToolbar() {
    communitySortGroup.querySelectorAll('button[data-comm-sort]').forEach((btn) => {
      const active = btn.dataset.commSort === state.commSort;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    realmFilterGroup.querySelectorAll('button[data-realm]').forEach((btn) => {
      const active = btn.dataset.realm === state.commRealm;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderCommunity() {
    updateCommunityToolbar();
    if (state.loading && !state.board) {
      renderLoadingSkeleton(communityContentEl);
      return;
    }
    if (!state.board) {
      renderInitialError(communityContentEl);
      return;
    }

    const b = state.board;
    const allItems=state.archive ? b.archives : b.community;
    for (const btn of seasonGroup.querySelectorAll('button')) {
      const hist=btn.dataset.seasonTab==='archives';
      btn.classList.toggle('active',hist===state.archive);
      btn.setAttribute('aria-pressed',String(hist===state.archive));
      btn.textContent=(hist?'历史参考 ':'本赛季 ')+(hist?b.archives.length:b.community.length);
    }
    document.getElementById('communitySortGroup').hidden=state.archive;
    communityModeBadgeEl.textContent=state.archive?'不参与当季排名':b.league;
    communityModeBadgeEl.hidden=false;
    const commTime = formatBeijing(b.communityAt);
    const metaDesc=state.archive?'旧玩法只留步骤，不套用当季价格。':
      (commTime?'最近检查 '+commTime+'（北京） · ':'')+'热度按近 7 天检索到的相关内容条数计算，仅供参考。';
    communityMetaTextEl.textContent=[b.scanWarning,metaDesc].filter(Boolean).join(' · ');

    // Update realm filter counts
    const realmCounts = { all: allItems.length, map: 0, boss: 0, ticket: 0 };
    for (const item of allItems) {
      const r = item.category;
      realmCounts[r] = (realmCounts[r] || 0) + 1;
    }
    realmFilterGroup.querySelectorAll('[data-realm-cnt]').forEach((cntEl) => {
      const key = cntEl.dataset.realmCnt;
      cntEl.textContent = String(realmCounts[key] || 0);
    });

    // Apply realm filter
    const realmFiltered = state.commRealm === 'all'
      ? allItems.slice()
      : allItems.filter((item) => item.category === state.commRealm);

    clearNode(communityContentEl);

    if (allItems.length === 0) {
      const empty = el('div', 'state-card');
      empty.appendChild(el('h2', '', state.archive?'暂无往季攻略':'当季攻略正在核对'));
      empty.appendChild(el('p', '', state.archive?'赛季结束后，当季攻略会自动归到这里。':'玩法、门票和掉落确定后才会展示。旧版可在历史参考查看。'));
      communityContentEl.appendChild(empty);
      return;
    }

    let list = realmFiltered;

    if (state.commSort === 'observed') {
      // Strictly observed + non-null netDph ONLY. Never rank by claimDph.
      list = realmFiltered
        .filter((item) => isFiniteNum(item.netDph))
        .sort((a, bItem) => {
          if (bItem.netDph !== a.netDph) return bItem.netDph - a.netDph;
          const ra = isFiniteNum(a.runs) ? a.runs : -1;
          const rb = isFiniteNum(bItem.runs) ? bItem.runs : -1;
          if (rb !== ra) return rb - ra;
          return (parseTimestamp(bItem.published) ?? -Infinity) - (parseTimestamp(a.published) ?? -Infinity);
        });

      if (list.length === 0) {
        const totalObservedAllRealms = allItems.filter(
          (item) => isFiniteNum(item.netDph)
        ).length;

        const empty = el('div', 'state-card');
        empty.appendChild(el('h2', '', '实测效率榜暂为空'));
        empty.appendChild(
          el(
            'p',
            '',
            totalObservedAllRealms > 0 && state.commRealm !== 'all'
              ? `这个分类还没有可核对的实测记录（全部玩法共有 ${totalObservedAllRealms} 条）。`
              : '暂时没有能复算净收益的国服记录。需要确认刷了几轮、共花多少时间、消耗多少，以及最终卖了多少。'
          )
        );

        const actions = el('div', 'state-actions');
        if (totalObservedAllRealms > 0 && state.commRealm !== 'all') {
          const resetRealm = el('button', 'btn-action is-primary', '查看全部玩法实测');
          resetRealm.type = 'button';
          resetRealm.addEventListener('click', () => {
            state.commRealm = 'all';
            renderCommunity();
          });
          actions.appendChild(resetRealm);
        }
        const toLatest = el('button', 'btn-action is-primary', '查看近期玩法');
        toLatest.type = 'button';
        toLatest.addEventListener('click', () => {
          state.commSort = 'latest';
          renderCommunity();
        });
        const toHot = el('button', 'btn-action', '按热议刷法看');
        toHot.type = 'button';
        toHot.addEventListener('click', () => {
          state.commSort = 'hot';
          renderCommunity();
        });
        actions.appendChild(toLatest);
        actions.appendChild(toHot);
        empty.appendChild(actions);
        communityContentEl.appendChild(empty);
        return;
      }
    } else if (state.commSort === 'hot') {
      list.sort((a, bItem) => {
        const aa = isFiniteNum(a.authors) ? a.authors : -1;
        const ba = isFiniteNum(bItem.authors) ? bItem.authors : -1;
        if (ba !== aa) return ba - aa;
        return (parseTimestamp(bItem.published) ?? -Infinity) - (parseTimestamp(a.published) ?? -Infinity);
      });
    } else {
      // default: latest published first
      list.sort((a, bItem) => {
        const ta = parseTimestamp(a.published);
        const tb = parseTimestamp(bItem.published);
        if (ta === null && tb === null) return 0;
        if (ta === null) return 1;
        if (tb === null) return -1;
        return tb - ta;
      });
    }

    if (list.length === 0) {
      const empty = el('div', 'state-card');
      empty.appendChild(el('h2', '', '这个分类还没有攻略'));
      empty.appendChild(el('p', '', '可以切换回「全部玩法」查看当前收录的所有攻略。'));
      const actions = el('div', 'state-actions');
      const reset = el('button', 'btn-action is-primary', '显示全部玩法');
      reset.type = 'button';
      reset.addEventListener('click', () => {
        state.commRealm = 'all';
        renderCommunity();
      });
      actions.appendChild(reset);
      empty.appendChild(actions);
      communityContentEl.appendChild(empty);
      return;
    }

    const isRanked = state.commSort === 'observed';
    const grid = el('div', 'comm-grid' + (isRanked ? ' is-ranked' : ''));
    let rankPos = 0;
    list.forEach((item, idx) => {
      if (isRanked) {
        if (idx === 0 || item.netDph !== list[idx - 1].netDph) {
          rankPos = idx + 1;
        }
      }
      if (window.makeGuideCard) {
        grid.appendChild(window.makeGuideCard(item, isRanked ? rankPos : null));
      } else {
        const card = el('article', 'gd-card');
        const guide = el('a', 'gd-title-btn', item.name || '查看站内刷法');
        guide.href = '/poe2/';
        card.append(guide, el('p', '', '社区攻略详情暂时无法加载。'));
        grid.appendChild(card);
      }
    });
    communityContentEl.appendChild(grid);
    const guideId=new URLSearchParams(location.search).get('guide');
    if (guideId && state.openedGuide !== guideId) {
      const i=list.findIndex(x=>x.id===guideId);
      if (i>=0) {
        state.openedGuide=guideId;
        grid.children[i].click();
      }
    }
  }

  /* ===== Panel 2: 国服行情 ===== */
  kindFilterGroup.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-kind]');
    if (!btn) return;
    const kind = btn.dataset.kind;
    if (!['all', 'gem', 'ticket', 'rate'].includes(kind)) return;
    state.marketKind = kind;
    updateMarketToolbar();
    renderMarket();
  });

  marketSearchInput.addEventListener('input', () => {
    state.marketQuery = marketSearchInput.value.trim();
    marketSearchClearBtn.hidden = state.marketQuery.length === 0;
    renderMarket();
  });

  marketSearchClearBtn.addEventListener('click', () => {
    marketSearchInput.value = '';
    state.marketQuery = '';
    marketSearchClearBtn.hidden = true;
    marketSearchInput.focus();
    renderMarket();
  });

  function updateMarketToolbar() {
    kindFilterGroup.querySelectorAll('button[data-kind]').forEach((btn) => {
      const active = btn.dataset.kind === state.marketKind;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    marketSearchClearBtn.hidden = state.marketQuery.length === 0;
  }

  function buildQuoteIcon(q, normKind) {
    if (q.icon && typeof q.icon === 'object' && isFiniteNum(q.icon.x) && isFiniteNum(q.icon.y)) {
      const wrap = el('span', 'gem-icon-wrap');
      wrap.setAttribute('aria-hidden', 'true');
      const crop = el('span', 'gem-icon-crop');
      const size = isFiniteNum(q.icon.size) && q.icon.size > 0 ? q.icon.size : 51;
      const x = Math.round(q.icon.x);
      const y = Math.round(q.icon.y);
      crop.style.width = `${size}px`;
      crop.style.height = `${size}px`;
      crop.style.backgroundPosition = `-${x}px -${y}px`;
      crop.style.transform = `scale(${(36 / size).toFixed(6)})`;
      wrap.appendChild(crop);
      return wrap;
    }
    const km = KIND_META[normKind] || { glyph: '◇' };
    const glyph = el('span', 'kind-glyph' + (normKind === 'rate' ? ' is-rate' : ''), km.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    return glyph;
  }

  function renderRateStrip(quotes) {
    clearNode(rateStripEl);
    const rates = quotes.filter(q => normalizeKind(q.kind) === 'rate' && (isFiniteNum(q.bid) || isFiniteNum(q.ask)));
    if (rates.length === 0) {
      rateStripEl.hidden = true;
      return;
    }

    rateStripEl.hidden = false;
    rateStripEl.appendChild(el('span', 'rate-strip-label', '汇率速览'));

    rates.forEach((r) => {
      const chip = el('div', 'rate-chip');
      chip.appendChild(el('strong', '', cleanStr(r.name) || '通货汇率'));
      const unit = fmtUnit(r.unit);
      const parts = [];
      if (isFiniteNum(r.bid)) parts.push(`即卖 ${fmtPriceWithUnit(r.bid, unit)}`);
      if (isFiniteNum(r.ask)) parts.push(`买入 ${fmtPriceWithUnit(r.ask, unit)}`);
      if (parts.length > 0) {
        chip.appendChild(el('span', 'rate-nums num', parts.join(' / ')));
      } else {
        chip.appendChild(el('span', 'rate-meta', '未手填'));
      }
      const st = STATE_META[normalizeState(r.state)];
      if (st) {
        chip.appendChild(el('span', `tag ${st.cls}`, st.label));
      }
      const note = cleanStr(r.note);
      if (note) {
        chip.appendChild(el('span', 'rate-meta', note));
      }
      rateStripEl.appendChild(chip);
    });
  }

  function buildQuoteRow(q) {
    const normKind = normalizeKind(q.kind);
    const km = KIND_META[normKind] || { label: '其他', glyph: '◇', order: 9 };
    const normState = normalizeState(q.state);
    const sm = STATE_META[normState] || STATE_META.missing;
    const unit = fmtUnit(q.unit);

    const row = el('article', 'quote-row');

    // Col 1: Item icon + name + gem link + kind/time
    const itemCell = el('div', 'quote-item-cell');
    itemCell.appendChild(buildQuoteIcon(q, normKind));

    const info = el('div', 'quote-item-info');
    const nameRow = el('div', 'quote-name-row');
    const nameText = cleanStr(q.name) || '未命名物品';

    if (normKind === 'gem' && Number.isInteger(q.id) && q.id > 0) {
      const a = el('a', 'quote-link', nameText);
      a.href = `/poe2/#/gem/${q.id}`;
      a.appendChild(el('span', 'quote-link-arrow', '↗'));
      nameRow.appendChild(a);
    } else {
      nameRow.appendChild(el('span', 'quote-name', nameText));
    }
    info.appendChild(nameRow);

    const subline = el('div', 'quote-subline');
    subline.appendChild(el('span', 'kind-mini', km.label));
    const tStr = formatBeijing(q.time);
    if (tStr) {
      subline.appendChild(el('span', 'num', `${tStr} 北京`));
    }
    info.appendChild(subline);
    if (normKind === 'gem' || normKind === 'ticket') {
      const reference = window.Poe2BoardReferences?.value(normKind, q.name, q.id);
      if (reference && reference.amount !== null) {
        const link = el('a', 'poe-quote-reference', '参考估价 ' + window.Poe2BoardReferences?.amount(reference.amount));
        link.href = reference.href;
        link.title = '采集于 ' + window.Poe2BoardReferences?.time(reference.asOf);
        info.appendChild(link);
      } else if (reference) {
        const link = el('a', 'poe-quote-reference is-missing', '去图鉴查参考价');
        link.href = reference.href;
        info.appendChild(link);
      }
    }

    itemCell.appendChild(info);
    row.appendChild(itemCell);

    // Col 2: Primary valuation (sellD preferred, fallback to raw currency when un-converted)
    const primaryCell = el('div', 'quote-val-cell quote-val-primary');
    if (isFiniteNum(q.sellD)) {
      primaryCell.appendChild(el('div', 'quote-primary is-d num', `${fmtNum(q.sellD, 2)} D`));
      primaryCell.appendChild(el('span', 'quote-subval', '手填折 D'));
    } else if (isFiniteNum(q.bid) || isFiniteNum(q.ask)) {
      const rawVal = isFiniteNum(q.bid) ? q.bid : q.ask;
      const rawType = normState === 'invalid' ? '异常原币' : (isFiniteNum(q.bid) ? '即卖原币' : '买入原币');
      const unitCls = normState === 'invalid' ? 'is-invalid' : (unit === 'D' ? 'is-d' : unit === 'E' ? 'is-e' : '');
      primaryCell.appendChild(el('div', `quote-primary ${unitCls} num`.trim(), fmtPriceWithUnit(rawVal, unit)));
      primaryCell.appendChild(el('span', 'quote-subval', `${rawType} · 未折 D`));
    } else {
      primaryCell.appendChild(el('div', 'quote-primary is-missing', '—'));
    }
    row.appendChild(primaryCell);

    // Col 3: Bid (即卖价)
    const bidCell = el('div', 'quote-val-cell quote-val-bid');
    bidCell.appendChild(el('span', 'mobile-label', '手填卖出'));
    if (isFiniteNum(q.bid)) {
      bidCell.appendChild(el('div', 'quote-price num', fmtPriceWithUnit(q.bid, unit)));
      bidCell.appendChild(
        el('span', 'quote-subval num', isFiniteNum(q.bidQty) ? `挂单 ${fmtQty(q.bidQty)}` : '')
      );
    } else {
      bidCell.appendChild(el('div', 'quote-price is-muted num', '—'));
    }
    row.appendChild(bidCell);

    // Col 4: Ask (买入成本)
    const askCell = el('div', 'quote-val-cell quote-val-ask');
    askCell.appendChild(el('span', 'mobile-label', '手填买入'));
    if (isFiniteNum(q.ask)) {
      askCell.appendChild(el('div', 'quote-price num', fmtPriceWithUnit(q.ask, unit)));
      askCell.appendChild(
        el('span', 'quote-subval num', isFiniteNum(q.askQty) ? `库存 ${fmtQty(q.askQty)}` : '')
      );
    } else {
      askCell.appendChild(el('div', 'quote-price is-muted num', '—'));
    }
    row.appendChild(askCell);

    // Col 5: State, Note, Previous historical reference
    const noteCell = el('div', 'quote-note-cell');
    const hasManual = isFiniteNum(q.ask) || isFiniteNum(q.bid);
    if (hasManual) {
      const stateLine = el('div', 'quote-state-line');
      stateLine.appendChild(el('span', `tag ${sm.cls}`, sm.label));
      noteCell.appendChild(stateLine);
    }

    const prevText = cleanStr(q.previous);
    if (prevText) {
      noteCell.appendChild(el('div', 'quote-prev', `上次历史参考：${prevText}`));
    }
    const edit=el('button','filter-pill',hasManual ? '改价' : '填价格');
    edit.type='button';
    edit.dataset.priceIndex=String(q.priceIndex);
    edit.setAttribute('aria-label',edit.textContent+' '+q.name);
    if (window.PoePrices) noteCell.appendChild(edit);
    row.appendChild(noteCell);

    return row;
  }

  function compareQuotes(a, b) {
    const aHasD = isFiniteNum(a.sellD);
    const bHasD = isFiniteNum(b.sellD);
    if (aHasD && bHasD) {
      if (b.sellD !== a.sellD) return b.sellD - a.sellD;
    } else if (aHasD !== bHasD) {
      return aHasD ? -1 : 1;
    }

    if (isFiniteNum(a.bid) !== isFiniteNum(b.bid)) return isFiniteNum(a.bid) ? -1 : 1;
    const lookup = q => window.Poe2BoardReferences?.value(normalizeKind(q.kind), q.name, q.id)?.amount;
    const aReference = lookup(a);
    const bReference = lookup(b);
    if (isFiniteNum(aReference) && isFiniteNum(bReference) && aReference !== bReference) return bReference - aReference;
    if (isFiniteNum(aReference) !== isFiniteNum(bReference)) return isFiniteNum(aReference) ? -1 : 1;

    // Missing sellD placed after; items with any raw quote slightly ahead of completely missing
    const aRaw = isFiniteNum(a.bid) || isFiniteNum(a.ask);
    const bRaw = isFiniteNum(b.bid) || isFiniteNum(b.ask);
    if (aRaw !== bRaw) return aRaw ? -1 : 1;

    const aOrder = (KIND_META[normalizeKind(a.kind)] || { order: 9 }).order;
    const bOrder = (KIND_META[normalizeKind(b.kind)] || { order: 9 }).order;
    if (aOrder !== bOrder) return aOrder - bOrder;

    return cleanStr(a.name).localeCompare(cleanStr(b.name), 'zh-CN');
  }

  function renderMarket() {
    updateMarketToolbar();
    if (state.loading && !state.board) {
      rateStripEl.hidden = true;
      renderLoadingSkeleton(marketContentEl);
      return;
    }
    if (!state.board) {
      rateStripEl.hidden = true;
      renderInitialError(marketContentEl);
      return;
    }

    const allQuotes = state.board.quotes;
    renderRateStrip(allQuotes);

    // Update kind filter counts
    const kindCounts = { all: allQuotes.length, gem: 0, ticket: 0, rate: 0 };
    for (const q of allQuotes) {
      const k = normalizeKind(q.kind);
      if (Object.prototype.hasOwnProperty.call(kindCounts, k)) {
        kindCounts[k] += 1;
      }
    }
    kindFilterGroup.querySelectorAll('[data-kind-cnt]').forEach((cntEl) => {
      const k = cntEl.dataset.kindCnt;
      cntEl.textContent = String(kindCounts[k] || 0);
    });

    const queryLower = state.marketQuery.toLowerCase();
    const filtered = allQuotes
      .filter((q) => {
        if (state.marketKind !== 'all' && normalizeKind(q.kind) !== state.marketKind) {
          return false;
        }
        if (!queryLower) return true;
        const sm = STATE_META[normalizeState(q.state)] || { label: '' };
        const km = KIND_META[normalizeKind(q.kind)] || { label: '' };
        const haystack = [
          cleanStr(q.name),
          cleanStr(q.note),
          cleanStr(q.previous),
          cleanStr(q.unit),
          sm.label,
          km.label
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(queryLower);
      })
      .sort(compareQuotes);

    clearNode(marketContentEl);

    if (allQuotes.length === 0) {
      const empty = el('div', 'state-card');
      empty.appendChild(el('h2', '', '暂无行情报价'));
      empty.appendChild(el('p', '', '本赛季资料待核对。'));
      marketContentEl.appendChild(empty);
      return;
    }

    if (filtered.length === 0) {
      const empty = el('div', 'state-card');
      empty.appendChild(el('h2', '', '没有匹配的行情条目'));
      empty.appendChild(el('p', '', '请尝试更换关键词或切回「全部」种类筛选。'));
      const actions = el('div', 'state-actions');
      const reset = el('button', 'btn-action is-primary', '重置筛选与搜索');
      reset.type = 'button';
      reset.addEventListener('click', () => {
        state.marketKind = 'all';
        state.marketQuery = '';
        marketSearchInput.value = '';
        renderMarket();
      });
      actions.appendChild(reset);
      empty.appendChild(actions);
      marketContentEl.appendChild(empty);
      return;
    }

    const table = el('div', 'quote-table');
    const head = el('div', 'quote-head');
    head.appendChild(el('div', '', `物品（共 ${filtered.length} 项）`));
    head.appendChild(el('div', 'col-num', '手填折 D'));
    head.appendChild(el('div', 'col-num', '手填卖出'));
    head.appendChild(el('div', 'col-num', '手填买入'));
    head.appendChild(el('div', '', '状态与说明'));
    table.appendChild(head);

    filtered.forEach((q) => {
      table.appendChild(buildQuoteRow(q));
    });

    marketContentEl.appendChild(table);
  }

  /* ===== Panel 3: 刷图收益 ===== */
  function buildRouteMetric(label, valText, isMissing, subText) {
    const box = el('div', 'route-metric-item');
    box.appendChild(el('small', '', label));
    box.appendChild(el('strong', (isMissing ? 'is-missing' : 'num'), valText));
    if (subText) {
      box.appendChild(el('span', 'route-metric-sub num', subText));
    }
    return box;
  }

  function buildRouteCard(r, rankNum) {
    const hasDph = isFiniteNum(r.dph);
    const card = el('article', 'route-card' + (hasDph ? '' : ' is-unranked'));

    // Top row
    const top = el('div', 'route-top');
    const titleGroup = el('div', 'route-title-group');
    titleGroup.appendChild(
      el('span', 'route-rank num' + (hasDph ? '' : ' is-none'), hasDph ? `#${rankNum}` : '—')
    );
    titleGroup.appendChild(el('span', 'route-label', cleanStr(r.label) || '未命名路线'));

    if (r.seasonName) titleGroup.appendChild(el('span','gd-pill gd-season-current',r.seasonName + ' · ' + r.seasonTag));
    const safeHref = safeInternalRoute(r.href);
    if (safeHref) {
      const a = el('a', 'ext-link', '看刷法 ↗');
      a.href = safeHref;
      titleGroup.appendChild(a);
    }
    top.appendChild(titleGroup);

    const dphBox = el('div', 'route-dph-box');
    if (hasDph) {
      const negCls = r.dph < 0 ? ' is-negative' : '';
      dphBox.appendChild(el('div', `route-dph-val num${negCls}`, `${fmtNum(r.dph, 2)} D/h`));
      dphBox.appendChild(el('span', 'route-dph-sub', '旧掉率估算'));
    } else {
      dphBox.appendChild(el('div','route-dph-val is-none', isFiniteNum(r.costD) ? '可对比票价' : '暂不排名'));

    }
    top.appendChild(dphBox);
    card.appendChild(top);

    // 4-metric grid: 1轮成本, 10轮成本, 单轮宝石估值, 参考耗时
    const metrics = el('div', 'route-metrics');
    metrics.appendChild(buildRouteMetric('1 轮成本', fmtD(r.costD), !isFiniteNum(r.costD)));
    metrics.appendChild(buildRouteMetric('10 轮成本', fmtD(r.cost10D), !isFiniteNum(r.cost10D)));
    if (!r.options?.some(o=>isFiniteNum(o.outputD))) {
      metrics.appendChild(buildRouteMetric('单轮宝石估值', fmtD(r.grossD), !isFiniteNum(r.grossD)));
    }

    const hasSec = isFiniteNum(r.seconds) && r.seconds > 0;
    const rphText = hasSec ? `约 ${(3600 / r.seconds).toFixed(1)} 轮/时` : '';
    metrics.appendChild(buildRouteMetric('参考耗时', fmtDuration(r.seconds), !hasSec, rphText));
    card.appendChild(metrics);
    if (!isFiniteNum(r.costD)) {
      for (const option of r.options || []) {
        const estimate = window.Poe2BoardReferences?.ticketCost(option);
        if (!estimate) continue;
        const line = el('p', 'poe-route-reference');
        line.append(el('strong', '', '参考票费约 ' + window.Poe2BoardReferences?.amount(estimate.total)));
        line.append(' · ' + option.label + '（');
        estimate.items.forEach((item, index) => {
          if (index) line.append(' + ');
          const link = el('a', '', item.name + ' × ' + item.quantity);
          link.href = item.href;
          line.append(link);
        });
        line.append('） · ' + window.Poe2BoardReferences?.time(estimate.asOf));
        card.appendChild(line);
      }
    }

    // Footer: inputs & note
    const inputs = cleanStr(r.inputs);
    const note = cleanStr(r.note);
    if (inputs || note) {
      const foot = el('div', 'route-foot');
      const alternatives = (r.options||[]).filter(opt=>isFiniteNum(opt.costD));
      if (alternatives.length > 1) {
        for (const opt of alternatives) {
          const row = el('div', 'route-foot-row');
          row.appendChild(el('span','route-foot-label',cleanStr(opt.label)));
          row.appendChild(el('strong','num',fmtD(opt.costD) + ' / 轮　' + (isFiniteNum(opt.cost10D) ? fmtD(opt.cost10D)+' / 10 轮' : '十轮成本待补')));
          foot.appendChild(row);
        }
      }
      if (inputs) {
        const row = el('div', 'route-foot-row');
        row.appendChild(el('span', 'route-foot-label', '单轮投入'));
        row.appendChild(el('span', '', inputs));
        foot.appendChild(row);
      }
      if (note) {
        const row = el('div', 'route-foot-row');
        row.appendChild(el('span', 'route-foot-label', '计算说明'));
        const highlight = false;
        row.appendChild(el('span', highlight ? 'route-note-warn' : '', note));
        foot.appendChild(row);
      }
      card.appendChild(foot);
    }

    return card;
  }

  function renderRoutes() {
    if (state.loading && !state.board) {
      routesSummaryBarEl.hidden = true;
      renderLoadingSkeleton(routesContentEl);
      return;
    }
    if (!state.board) {
      routesSummaryBarEl.hidden = true;
      renderInitialError(routesContentEl);
      return;
    }

    const routes = state.board.routes;
    clearNode(routesContentEl);

    if (routes.length === 0) {
      routesSummaryBarEl.hidden = true;
      const empty = el('div', 'state-card');
      empty.appendChild(el('h2', '', '暂无路线收益数据'));
      empty.appendChild(el('p', '', '接口暂未返回刷图路线估算数据，请稍后刷新查看。'));
      routesContentEl.appendChild(empty);
      return;
    }

    // Only routes with finite non-null dph are ranked, descending
    const ranked = routes
      .filter((r) => isFiniteNum(r.dph))
      .sort((a, b) => {
        if (b.dph !== a.dph) return b.dph - a.dph;
        return cleanStr(a.label).localeCompare(cleanStr(b.label), 'zh-CN');
      });

    const unranked = routes.filter((r) => !isFiniteNum(r.dph))
      .sort((a,b) => Number(isFiniteNum(b.costD))-Number(isFiniteNum(a.costD)) ||
        Number(b.options?.some(o=>isFiniteNum(o.outputD)))-Number(a.options?.some(o=>isFiniteNum(o.outputD))));

    routesSummaryBarEl.hidden = false;
    routesSummaryBarEl.textContent = '共 ' + routes.length + ' 条路线 · ' + routes.filter(r=>isFiniteNum(r.costD)).length
      + ' 条已填价可算成本 · ' + (ranked.length ? ranked.length + ' 条可估时薪' : '填入实际报价后可试算');

    if (ranked.length > 0) {
      routesContentEl.appendChild(
        el('h2', 'routes-section-title', `可参考路线（按估算时薪降序 · ${ranked.length} 条）`)
      );
      const list = el('div', 'routes-list');
      let pos = 0;
      ranked.forEach((r, idx) => {
        if (idx === 0 || r.dph !== ranked[idx - 1].dph) {
          pos = idx + 1;
        }
        list.appendChild(buildRouteCard(r, pos));
      });
      routesContentEl.appendChild(list);
    }

    if (unranked.length > 0) {
      routesContentEl.appendChild(
        el('h2', 'routes-section-title', `购票与卖票参考（${unranked.length} 条）`)
      );
      const list = el('div', 'routes-list');
      unranked.forEach((r) => {
        list.appendChild(buildRouteCard(r, null));
      });
      routesContentEl.appendChild(list);
    }
  }

  /* ===== Top-level Render ===== */
  function renderActiveView() {
    if (state.view === 'community') renderCommunity();
    else if (state.view === 'market') renderMarket();
    else renderRoutes();
  }

  function renderAll() {
    renderHeader();
    renderGlobalAlerts();
    renderActiveView();
  }

  window.PoePrices?.install(()=>{
    if (!verifiedBoard || state.error || !state.board?.season) return;
    state.board = normalizeBoard(window.PoePrices.apply(verifiedBoard));
    renderAll();
  });
  /* ===== Init ===== */
  setView(state.view, { syncUrl: false });
  document.documentElement.dataset.marketReady = 'true';
  document.getElementById('market-boot-fallback')?.remove();
  loadBoard({ manual: false });
})();
