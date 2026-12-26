// 通用 UI 反馈：toast 与复制。
export function toast(message, { tone = 'info', timeout = 2600 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${tone}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 240);
  }, timeout);
}

export async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* 回退到 execCommand */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.className = 'clipboard-proxy';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function copyWithToast(text, okMessage = '已复制到剪贴板') {
  const ok = await copyText(text);
  toast(ok ? okMessage : '复制失败，请手动选择复制', { tone: ok ? 'good' : 'bad' });
  return ok;
}

export function setPressed(button, pressed) {
  if (!button) return;
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
}
