// 主题：原站默认浅色（light），切换后持久化到 localStorage。
(function () {
  const KEY = 'meowvps-theme';
  const root = document.documentElement;
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    saved = null;
  }
  const initial = saved === 'dark' || saved === 'light' ? saved : 'light';
  root.setAttribute('data-theme', initial);

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const next = theme === 'dark' ? '浅色' : '深色';
      btn.setAttribute('aria-label', `切换到${next}主题`);
      btn.setAttribute('title', `切换到${next}主题`);
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
  }

  apply(initial);

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    apply(root.getAttribute('data-theme') || initial);
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next);
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* 隐私模式下忽略 */
      }
    });
  });
})();
