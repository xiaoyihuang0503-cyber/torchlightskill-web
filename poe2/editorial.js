(() => {
  'use strict';
  const root = document.documentElement;
  const PRIMARY_KEY = 'exile-mentor-theme';
  const LEGACY_KEY = 'poe.theme';

  const readStoredTheme = () => {
    try {
      const primary = localStorage.getItem(PRIMARY_KEY);
      if (primary === 'light' || primary === 'dark') return primary;
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy === 'light' || legacy === 'dark') return legacy;
    } catch {}
    return 'light';
  };

  const writeStoredTheme = (value) => {
    try {
      localStorage.setItem(PRIMARY_KEY, value);
      localStorage.setItem(LEGACY_KEY, value);
    } catch {}
  };

  function initialView() {
    const query = new URLSearchParams(location.search);
    return ['gems', 'efficiency'].includes(query.get('view')) ||
      query.get('embed') === '1' || /^#\/(gem|route|item)\//.test(location.hash) ? 'gems' : 'home';
  }

  function renderToggleIcon(btn, isLight) {
    const label = btn.querySelector('.poe-nav__theme-label');
    const icon = btn.querySelector('.poe-nav__theme-icon');
    if (label) label.textContent = isLight ? '深色' : '浅色';
    if (icon) {
      icon.innerHTML = isLight
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>'
        : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
    } else {
      btn.textContent = isLight ? '深色' : '浅色';
    }
    btn.setAttribute('aria-label', isLight ? '切换到深色模式' : '切换到浅色模式');
    btn.setAttribute('title', isLight ? '切换到暗夜曜石深色' : '切换到雾光白卡浅色');
    btn.hidden = false;
  }

  function applyTheme(value) {
    const next = value === 'dark' ? 'dark' : 'light';
    const isLight = next === 'light';
    root.dataset.theme = next;
    root.style.colorScheme = next;
    root.classList.toggle('theme-dark', !isLight);
    root.classList.toggle('theme-light', isLight);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isLight ? '#cdd5e0' : '#0b0d12');

    const toggle = document.getElementById('themeToggle');
    if (toggle) renderToggleIcon(toggle, isLight);
  }

  function active(page) {
    for (const link of document.querySelectorAll('.poe-nav [data-poe-tab]')) {
      if (link.dataset.poeTab === page) {
        link.setAttribute('aria-current', 'page');
        if (window.innerWidth <= 920 && typeof link.scrollIntoView === 'function') {
          try {
            link.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
          } catch {}
        }
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function syncCatalogue() {
    if (!root.hasAttribute('data-poe-page')) return;
    root.dataset.poePage = initialView();
    active(root.dataset.poePage);
  }

  applyTheme(readStoredTheme());
  syncCatalogue();

  window.Poe2Nav = Object.freeze({
    syncCatalogue,
    marketView: view => active(view === 'market' ? 'market' : view === 'routes' ? 'routes' : 'community')
  });

  window.addEventListener('storage', event => {
    if (event.key === PRIMARY_KEY || event.key === LEGACY_KEY || event.key === null) {
      applyTheme(readStoredTheme());
    }
  });

  window.addEventListener('pageshow', () => {
    applyTheme(readStoredTheme());
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(readStoredTheme());
    syncCatalogue();
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        writeStoredTheme(next);
      });
    }
  });
})();
