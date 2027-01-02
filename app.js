(() => {
  'use strict';

  const THEME_KEY = 'exile-mentor-theme';
  const root = document.documentElement;
  const toggleBtn = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function getStoredTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = next;
    root.style.colorScheme = next;
    if (themeMeta) {
      themeMeta.content = next === 'dark' ? '#0B0D12' : '#CDD5E0';
    }
    if (toggleBtn) {
      const isDark = next === 'dark';
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');
      const label = toggleBtn.querySelector('.theme-label');
      if (label) label.textContent = isDark ? '浅色' : '深色';
    }
  }

  applyTheme(getStoredTheme());

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage write errors in restricted browsing contexts.
      }
    });
  }

  window.addEventListener('storage', event => {
    if (event.key === THEME_KEY || event.key === null) {
      applyTheme(getStoredTheme());
    }
  });

  // Modal dialogs
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-dialog]');
    if (!button) return;
    const dialog = document.getElementById(button.dataset.dialog);
    if (dialog && !dialog.open) dialog.showModal();
  });

  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('.close-dialog,.close-action').forEach(button => {
      button.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          dialog.close();
        }
      }
    });
  });
})();
