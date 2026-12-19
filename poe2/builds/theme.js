const toggle = document.getElementById('themeToggle');
const root = document.documentElement;
function applyTheme(theme) {
  root.dataset.theme = theme;
  toggle.textContent = theme === 'dark' ? '☼ 浅色' : '☾ 深色';
  toggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
}
applyTheme(root.dataset.theme);
toggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try { localStorage.setItem('poe.theme', theme); } catch {}
});
