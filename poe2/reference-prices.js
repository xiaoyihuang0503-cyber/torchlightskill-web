(() => {
  'use strict';
  const ttl = 4 * 60 * 60 * 1000;
  const root = new URL('.', document.currentScript.src);
  async function read(path) {
    const res = await fetch(new URL(path, root), {
      cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) throw new Error(path);
    return res.json();
  }
  async function load(season) {
    try {
      const [data, pulse] = await Promise.all([read('reference-prices.json'), read('market/pulse.json')]);
      const age = Date.now() - Date.parse(data.asOf);
      const seasonAge = Date.now() - Date.parse(pulse.checkedAt);
      if (data.season !== season || pulse.edition !== season || pulse.active !== season ||
          !(age >= 0 && age < ttl) || !(seasonAge >= 0 && seasonAge < 48 * 3600000)) return null;
      return data;
    } catch (_) {
      return null;
    }
  }
  function value(batch, group, id) {
    const map = batch?.[group];
    if (!map || !Object.hasOwn(map, id)) return null;
    const n = map[id];
    return Number.isFinite(n) && n >= 1e-10 && n <= 1e6 ? n : null;
  }
  function time(asOf) {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date(asOf)) + ' 北京';
  }
  document.addEventListener('DOMContentLoaded', async () => {
    const links = document.querySelectorAll('[data-poe2-builds]');
    if (!links.length) return;
    try {
      const response = await fetch(new URL('builds/', root), {
        method: 'HEAD', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000)
      });
      if (response.ok) for (const link of links) link.hidden = false;
    } catch (_) {}
  });
  window.Poe2ReferencePrices = {load, value, time};
})();
