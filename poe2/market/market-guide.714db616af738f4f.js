(() => {
  'use strict';

  let dialogEl = null;
  let dialogTitleEl = null;
  let dialogTitleRowEl = null;
  let dialogGoalEl = null;
  let dialogBodyEl = null;
  let dialogCloseBtn = null;
  let lastTriggerEl = null;
  let prevBodyOverflow = '';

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

  function fmtNum(n, maxDecimals = 2) {
    if (!isFiniteNum(n)) return '—';
    const fixed = Number(n.toFixed(maxDecimals));
    const normalized = Object.is(fixed, -0) ? 0 : fixed;
    return normalized.toLocaleString('zh-CN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals
    });
  }

  function fmtUnit(unit) {
    const u = cleanStr(unit).toUpperCase();
    if (u === 'D' || u === 'E') return u;
    return cleanStr(unit);
  }

  function fmtRawPrice(val, unit) {
    if (!isFiniteNum(val)) return '—';
    const u = fmtUnit(unit);
    return u ? `${fmtNum(val, 2)} ${u}` : fmtNum(val, 2);
  }

  function toLines(val) {
    if (Array.isArray(val)) {
      return val.map((x) => cleanStr(x)).filter(Boolean);
    }
    const s = cleanStr(val);
    if (!s) return [];
    return s.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  function renderLinesBox(lines) {
    const wrap = el('div', 'gd-text-lines');
    lines.forEach((line) => {
      wrap.appendChild(el('p', '', line));
    });
    return wrap;
  }

  function validGemId(raw) {
    if (typeof raw === 'number') {
      return Number.isInteger(raw) && raw > 0 ? raw : null;
    }
    const s = cleanStr(raw);
    if (/^[1-9]\d*$/.test(s)) {
      const n = Number(s);
      return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
    return null;
  }

  function normalizeSteps(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s === 'object')
      .map((s, idx) => ({
        label: cleanStr(s.label) || `步骤 ${idx + 1}`,
        detail: cleanStr(s.detail)
      }))
      .filter((s) => s.label || s.detail);
  }

  function normalizePrices(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((p) => p && typeof p === 'object' && cleanStr(p.name))
      .map((p) => ({
        name: cleanStr(p.name),
        info: [p.what,p.obtain,p.trade].map(cleanStr).filter(Boolean),
        icon: typeof p.icon === 'string' && /^\.\/art\/[a-zA-Z0-9_-]+\.webp$/.test(p.icon) ? '/poe2/'+p.icon.slice(2) : '',
        ask: isFiniteNum(p.ask) ? p.ask : null,
        bid: isFiniteNum(p.bid) ? p.bid : null,
        unit: fmtUnit(p.unit),
        note: [cleanStr(p.note), p.time && (isFiniteNum(p.bid) || isFiniteNum(p.ask)) ? cleanStr(p.time).slice(5,16).replace('T',' ') + ' 北京' : ''].filter(Boolean).join(' · ')
      }));
  }

  function normalizeRelated(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const r of raw) {
      if (!r || typeof r !== 'object') continue;
      const id = validGemId(r.id);
      const name = cleanStr(r.name);
      if (id === null || !name || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name });
    }
    return out;
  }

  /* ===== Reusable Modal Dialog ===== */
  function ensureDialog() {
    if (dialogEl) return dialogEl;

    dialogEl = el('dialog', 'gd-dialog');
    dialogEl.setAttribute('aria-labelledby', 'gdDialogTitle');

    const head = el('div', 'gd-dialog-head');
    const titleWrap = el('div', 'gd-dialog-title-wrap');

    dialogTitleRowEl = el('div', 'gd-dialog-title-row');
    dialogTitleEl = el('h2', 'gd-dialog-title');
    dialogTitleEl.id = 'gdDialogTitle';
    dialogTitleRowEl.appendChild(dialogTitleEl);
    titleWrap.appendChild(dialogTitleRowEl);

    dialogGoalEl = el('p', 'gd-dialog-goal');
    titleWrap.appendChild(dialogGoalEl);

    dialogCloseBtn = el('button', 'gd-dialog-close', '×');
    dialogCloseBtn.type = 'button';
    dialogCloseBtn.setAttribute('aria-label', '关闭攻略详情');
    dialogCloseBtn.addEventListener('click', closeGuideDialog);

    head.appendChild(titleWrap);
    head.appendChild(dialogCloseBtn);

    dialogBodyEl = el('div', 'gd-dialog-body');

    dialogEl.appendChild(head);
    dialogEl.appendChild(dialogBodyEl);

    // Click backdrop (the dialog surface outside head/body) to close
    dialogEl.addEventListener('click', (ev) => {
      if (ev.target === dialogEl) {
        closeGuideDialog();
      }
    });

    // Native Escape key triggers 'cancel' on modal dialog
    dialogEl.addEventListener('cancel', (ev) => {
      ev.preventDefault();
      closeGuideDialog();
    });

    // Fallback Escape handler when showModal is unsupported
    dialogEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeGuideDialog();
      }
    });

    document.body.appendChild(dialogEl);
    return dialogEl;
  }

  function closeGuideDialog() {
    if (!dialogEl) return;
    if (dialogEl.open) {
      if (typeof dialogEl.close === 'function') {
        dialogEl.close();
      } else {
        dialogEl.removeAttribute('open');
      }
    }
    document.body.style.overflow = prevBodyOverflow;
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function' && document.contains(lastTriggerEl)) {
      lastTriggerEl.focus({ preventScroll: true });
    }
    lastTriggerEl = null;
  }

  function buildPricePair(label, val, unit) {
    const span = el('span', 'gd-price-pair');
    span.appendChild(document.createTextNode(label));
    const hasVal = isFiniteNum(val);
    const cls = !hasVal ? 'is-null' : unit === 'E' ? 'is-e' : '';
    span.appendChild(el('strong', cls, fmtRawPrice(val, unit)));
    return span;
  }

  function buildDialogSection(title, sub, contentNode) {
    const sec = el('section', 'gd-sec');
    const head = el('div', 'gd-sec-head');
    head.appendChild(el('h3', 'gd-sec-title', title));
    if (sub) head.appendChild(el('span', 'gd-sec-sub', sub));
    sec.appendChild(head);
    sec.appendChild(contentNode);
    return sec;
  }

  function seasonBadge(data) {
    const active=data.validity==='current';
    const label=cleanStr(data.seasonName)+' · '+(active?'本赛季有效':data.validity==='history'?'历史参考':'赛季待核');
    const tag=el('span','gd-pill '+(active?'gd-season-current':'gd-season-history'),label);
    tag.title=active?'入口与刷法核对日期 '+cleanStr(data.reviewedAt):'未通过当前赛季复核，请勿据此买票。';
    return tag;
  }

  function openGuideDialog(item, rankNum, triggerEl) {
    const dlg = ensureDialog();
    lastTriggerEl = triggerEl || document.activeElement;

    const data = item && typeof item === 'object' ? item : {};
    const name = cleanStr(data.name) || '刷图攻略';
    const goal = cleanStr(data.goal);
    const prepLines = toLines(data.prep);
    const buyLines = toLines(data.buy);
    const sellLines = toLines(data.sell);
    const riskLines = toLines(data.risk);
    const steps = normalizeSteps(data.steps);
    const prices = normalizePrices(data.prices);
    const related = normalizeRelated(data.related);

    // Header
    clearNode(dialogTitleRowEl);
    dialogTitleRowEl.appendChild(seasonBadge(data));
    if (isFiniteNum(rankNum) && rankNum > 0) {
      dialogTitleRowEl.appendChild(el('span', 'gd-rank', `#${Math.round(rankNum)}`));
    }
    dialogTitleEl.textContent = name;
    dialogTitleRowEl.appendChild(dialogTitleEl);

    if (isFiniteNum(data.netDph)) {
      dialogTitleRowEl.appendChild(el('span', 'gd-pill gd-pill-dph', `实测参考 ${fmtNum(data.netDph, 2)} D/h`));
    }
    if (isFiniteNum(data.authors) && data.authors >= 1) {
      dialogTitleRowEl.appendChild(el('span', 'gd-pill gd-pill-hot', '近 7 天 · '+data.authors+' 条讨论'));
    }

    if (goal) {
      clearNode(dialogGoalEl);
      dialogGoalEl.appendChild(el('span', 'gd-goal-label', '刷什么：'));
      dialogGoalEl.appendChild(document.createTextNode(goal));
      dialogGoalEl.hidden = false;
    } else {
      dialogGoalEl.hidden = true;
    }

    // Body
    clearNode(dialogBodyEl);
    dialogBodyEl.appendChild(el('div','gd-review',data.validity==='current'?
      '入口与刷法核对于 '+cleanStr(data.reviewedAt)+' · 价格取自「我的报价」':
      '仅作历史参考。玩法和掉落可能已调整，请勿按此买票。'));

    // 1. Arrow-connected step flow chart
    if (steps.length > 0) {
      const flow = el('div', 'gd-flow');
      flow.setAttribute('aria-label', '流程步骤图');
      steps.forEach((step, idx) => {
        const itemWrap = el('div', 'gd-flow-item');
        const nodeBtn = el('button', 'gd-flow-node');
        nodeBtn.type = 'button';
        nodeBtn.appendChild(el('span', 'gd-flow-num', String(idx + 1).padStart(2, '0')));
        nodeBtn.appendChild(el('span', 'gd-flow-label', step.label));
        nodeBtn.addEventListener('click', () => {
          const target = dialogBodyEl.querySelector(`[data-gd-step="${idx}"]`);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
        itemWrap.appendChild(nodeBtn);
        if (idx < steps.length - 1) {
          const arrow = el('span', 'gd-flow-arrow', '→');
          arrow.setAttribute('aria-hidden', 'true');
          itemWrap.appendChild(arrow);
        }
        flow.appendChild(itemWrap);
      });
      dialogBodyEl.appendChild(buildDialogSection('刷图流程', '点击步骤可直达下方实操说明', flow));
    }

    // 2. Prep & Buy/Ticket acquisition
    if (prepLines.length > 0 || buyLines.length > 0) {
      const access = el('div', 'gd-access');
      if (prepLines.length > 0) {
        const row = el('div', 'gd-access-row');
        row.appendChild(el('div', 'gd-access-key', '行前准备'));
        row.appendChild(renderLinesBox(prepLines));
        access.appendChild(row);
      }
      if (buyLines.length > 0) {
        const row = el('div', 'gd-access-row');
        row.appendChild(el('div', 'gd-access-key', '门票 / 获取'));
        row.appendChild(renderLinesBox(buyLines));
        access.appendChild(row);
      }
      dialogBodyEl.appendChild(buildDialogSection('准备与门票获取', '', access));
    }

    // 3. Current CN market prices (raw currency, null never shown as 0)
    if (prices.length > 0) {
      const grid = el('div', 'gd-prices');
      prices.forEach((p) => {
        const card = el('div', 'gd-price-card');
        const top = el('div', 'gd-price-top');
        if (p.icon) {
          const img = el('img','gd-local-icon');
          img.src=p.icon;
          img.width=32;
          img.height=32;
          img.alt='';
          top.appendChild(img);
        }
        top.appendChild(el('span', 'gd-price-name', p.name));
        card.appendChild(top);

        const vals = el('div', 'gd-price-vals');
        vals.appendChild(buildPricePair('买入', p.ask, p.unit));
        vals.appendChild(buildPricePair('即卖', p.bid, p.unit));
        card.appendChild(vals);

        if (p.note) {
          card.appendChild(el('div', 'gd-price-note', p.note));
        }
        if (p.info.length) {
          const explain=el('details','gd-get');
          explain.appendChild(el('summary','','在哪拿、怎么买'));
          for (const text of p.info) explain.appendChild(el('p','',text));
          card.appendChild(explain);
        }
        grid.appendChild(card);
      });
      dialogBodyEl.appendChild(buildDialogSection('门票和掉落价格', '原币展示 · 缺失标为 —', grid));
    }

    // 4. Detailed practical steps
    if (steps.length > 0) {
      const ol = el('ol', 'gd-steps');
      steps.forEach((step, idx) => {
        const li = el('li', 'gd-step-item');
        li.dataset.gdStep = String(idx);
        li.appendChild(el('span', 'gd-step-idx', String(idx + 1)));

        const body = el('div', 'gd-step-body');
        body.appendChild(el('h4', '', step.label));
        if (step.detail) {
          body.appendChild(el('p', '', step.detail));
        }
        li.appendChild(body);
        ol.appendChild(li);
      });
      dialogBodyEl.appendChild(buildDialogSection('详细实操步骤', `共 ${steps.length} 步`, ol));
    }

    // 5. Loot & selling guide
    if (sellLines.length > 0) {
      const sellBox = el('div', 'gd-sell-box');
      sellBox.appendChild(renderLinesBox(sellLines));
      dialogBodyEl.appendChild(buildDialogSection('掉落与卖法', '', sellBox));
    }

    // 6. Pitfalls / Risk warning
    if (riskLines.length > 0) {
      const riskBox = el('div', 'gd-risk-box');
      riskBox.appendChild(renderLinesBox(riskLines));
      dialogBodyEl.appendChild(buildDialogSection('避坑提醒', '', riskBox));
    }

    // 7. In-site related gems (/poe2/#/gem/{id})
    if (related.length > 0) {
      const relWrap = el('div', 'gd-related');
      related.forEach((r) => {
        const a = el('a', 'gd-related-link', `${r.name} ↗`);
        a.href = `/poe2/#/gem/${r.id}`;
        relWrap.appendChild(a);
      });
      dialogBodyEl.appendChild(buildDialogSection('相关血脉宝石', '站内图鉴直达', relWrap));
    }

    dialogBodyEl.scrollTop = 0;

    if (!dlg.open) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      if (typeof dlg.showModal === 'function') {
        dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
    }
    dialogCloseBtn.focus({ preventScroll: true });
  }

  /* ===== Public Factory: window.makeGuideCard(item, rankNum) ===== */
  function makeGuideCard(item, rankNum) {
    const data = item && typeof item === 'object' ? item : {};
    const name = cleanStr(data.name) || '未命名刷法';
    const goal = cleanStr(data.goal);
    const steps = normalizeSteps(data.steps);
    const prices = normalizePrices(data.prices);

    const card = el('article', 'comm-card gd-card');
    if (cleanStr(data.id)) {
      card.dataset.guideId = cleanStr(data.id);
    }

    // Top Row: rank + title button + badges
    const head = el('div', 'gd-card-head');
    const titleWrap = el('div', 'gd-card-title-wrap');

    if (isFiniteNum(rankNum) && rankNum > 0) {
      titleWrap.appendChild(el('span', 'gd-rank', `#${Math.round(rankNum)}`));
    }

    const titleBtn = el('button', 'gd-title-btn', name);
    titleBtn.type = 'button';
    titleWrap.appendChild(titleBtn);
    head.appendChild(titleWrap);

    const badges = el('div', 'gd-card-badges');
    badges.appendChild(seasonBadge(data));
    if (isFiniteNum(data.netDph)) {
      badges.appendChild(el('span', 'gd-pill gd-pill-dph', `实测 ${fmtNum(data.netDph, 2)} D/h`));
    }
    if (isFiniteNum(data.authors) && data.authors >= 1) {
      badges.appendChild(el('span', 'gd-pill gd-pill-hot', '近 7 天 · '+data.authors+' 条讨论'));
    }
    if (badges.childNodes.length > 0) {
      head.appendChild(badges);
    }
    card.appendChild(head);

    // Goal ("刷什么")
    if (goal) {
      const goalEl = el('p', 'gd-goal');
      goalEl.appendChild(el('span', 'gd-goal-label', '刷什么'));
      goalEl.appendChild(document.createTextNode(goal));
      card.appendChild(goalEl);
    }

    // Brief arrow-connected flow preview
    if (steps.length > 0) {
      const preview = el('div', 'gd-preview');
      preview.setAttribute('aria-label', '简短流程预览');
      const maxPreview = 4;
      const shown = steps.slice(0, maxPreview);
      shown.forEach((step, idx) => {
        if (idx > 0) {
          const arrow = el('span', 'gd-preview-arrow', '→');
          arrow.setAttribute('aria-hidden', 'true');
          preview.appendChild(arrow);
        }
        preview.appendChild(el('span', 'gd-preview-step', step.label));
      });
      if (steps.length > maxPreview) {
        preview.appendChild(el('span', 'gd-preview-more', `…共 ${steps.length} 步`));
      }
      card.appendChild(preview);
    }

    // Footer: compact price teaser + "看攻略" button
    const foot = el('div', 'gd-card-foot');

    const pricedItems = prices.filter((p) => isFiniteNum(p.ask) || isFiniteNum(p.bid)).slice(0, 2);
    if (pricedItems.length > 0) {
      const miniWrap = el('div', 'gd-mini-prices');
      pricedItems.forEach((p) => {
        const chip = el('span', 'gd-mini-price');
        chip.appendChild(document.createTextNode(`${p.name} `));
        const valText = isFiniteNum(p.bid)
          ? `即卖 ${fmtRawPrice(p.bid, p.unit)}`
          : `买入 ${fmtRawPrice(p.ask, p.unit)}`;
        chip.appendChild(el('strong', '', valText));
        miniWrap.appendChild(chip);
      });
      foot.appendChild(miniWrap);
    }

    const openBtn = el('button', 'gd-open-btn', '看攻略 →');
    openBtn.type = 'button';
    foot.appendChild(openBtn);
    card.appendChild(foot);

    // Clicking title, button, or anywhere on the card opens the modal dialog
    const handleOpen = (trigger) => {
      openGuideDialog(data, rankNum, trigger);
    };

    titleBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleOpen(titleBtn);
    });

    openBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleOpen(openBtn);
    });

    card.addEventListener('click', (ev) => {
      if (ev.target.closest('a')) return;
      const sel = window.getSelection ? String(window.getSelection()) : '';
      if (sel) return;
      handleOpen(titleBtn);
    });

    return card;
  }

  window.makeGuideCard = makeGuideCard;
})();
