(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'poe.theme';
  const storedTheme = () => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  function initialView() {
    const query = new URLSearchParams(location.search);
    return ['gems', 'efficiency'].includes(query.get('view')) ||
      query.get('embed') === '1' || /^#\/(gem|route|item)\//.test(location.hash) ? 'gems' : 'home';
  }
  function theme(value) {
    root.dataset.theme = value === 'light' ? 'light' : 'dark';
    const toggle = document.getElementById('themeToggle');
    if (!toggle) return;
    const light = root.dataset.theme === 'light';
    toggle.textContent = light ? '☾ 深色' : '☀ 浅色';
    toggle.setAttribute('aria-label', light ? '切换到深色模式' : '切换到浅色模式');
    toggle.hidden = false;
  }
  function active(page) {
    for (const link of document.querySelectorAll('.poe-nav [data-poe-tab]')) {
      if (link.dataset.poeTab === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  function syncCatalogue() {
    if (!root.hasAttribute('data-poe-page')) return;
    root.dataset.poePage = initialView();
    active(root.dataset.poePage);
  }
  theme(storedTheme());
  syncCatalogue();
  window.Poe2Nav = Object.freeze({ syncCatalogue, marketView: view => active(view === 'market' ? 'market' : view === 'routes' ? 'routes' : 'community') });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) theme(storedTheme());
  });
  window.addEventListener('pageshow', () => theme(storedTheme() || root.dataset.theme));
  document.addEventListener('DOMContentLoaded', () => {
    theme(root.dataset.theme);
    syncCatalogue();
    const toggle = document.getElementById('themeToggle');
    toggle.addEventListener('click', () => {
      theme(root.dataset.theme === 'light' ? 'dark' : 'light');
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    });
  });
})();
