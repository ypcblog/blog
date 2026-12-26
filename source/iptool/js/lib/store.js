// 本地历史：只保存在浏览器 localStorage，不上传服务器。
const KEY = 'meowvps.history.v1';
const MAX = 20;

export function getHistory() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = JSON.parse(raw || '[]');
    if (!Array.isArray(list)) return [];
    return list.filter((x) => x && typeof x.query === 'string' && x.query.trim()).slice(0, MAX);
  } catch {
    return [];
  }
}

export function addHistory(entry) {
  if (!entry || typeof entry.query !== 'string' || !entry.query.trim()) return;
  const query = entry.query.trim();
  const kind = entry.kind || 'ip';
  const list = getHistory().filter((x) => !(x.query === query && (x.kind || 'ip') === kind));
  list.unshift({ ...entry, query, kind, at: entry.at || new Date().toISOString() });
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* 配额/隐私模式忽略 */
  }
}

export function removeHistory(query, kind = 'ip') {
  const list = getHistory().filter((x) => !(x.query === query && (x.kind || 'ip') === kind));
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const HISTORY_LIMIT = MAX;
