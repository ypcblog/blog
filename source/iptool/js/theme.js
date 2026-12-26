// 主题同步：与 agentblog (AnZhiYu 主题 localStorage "theme" JSON 格式) 无缝双向同步，同时清除旧版遗留记录。
(function () {
  const AZ_KEY = 'theme';
  const OWN_KEY = 'agentblog-theme';
  const root = document.documentElement;

  function readSavedTheme() {
    try {
      const azRaw = localStorage.getItem(AZ_KEY);
      if (azRaw) {
        if (azRaw === 'dark' || azRaw === 'light') return azRaw;
        const parsed = JSON.parse(azRaw);
        if (parsed && (parsed.value === 'dark' || parsed.value === 'light')) {
          if (!parsed.expiry || Date.now() <= Number(parsed.expiry)) {
            return parsed.value;
          }
        }
      }
      const own = localStorage.getItem(OWN_KEY);
      if (own === 'dark' || own === 'light') return own;
    } catch {
      /* 隐私模式或 JSON 解析异常忽略 */
    }
    return 'light';
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(
        AZ_KEY,
        JSON.stringify({ value: theme, expiry: Date.now() + 2 * 86_400_000 }),
      );
      localStorage.setItem(OWN_KEY, theme);
    } catch {
      /* 隐私模式下忽略 */
    }
  }

  const initial = readSavedTheme();
  root.setAttribute('data-theme', initial);

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const next = theme === 'dark' ? '浅色' : '深色';
      btn.setAttribute('aria-label', `切换到${next}模式`);
      btn.setAttribute('title', `切换到${next}模式`);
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
      saveTheme(next);
    });
  });
})();
