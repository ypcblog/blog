// 展示与安全相关的小工具：所有插入 HTML 的数据都必须经过 esc()。
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}

export function fmtDateTime(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

export function fmtDate(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function timeAgo(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 30 * 86_400_000) return `${Math.floor(diff / 86_400_000)} 天前`;
  return fmtDate(d);
}

export function fmtMs(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return '—';
  const n = Number(ms);
  if (n < 1000) return `${Math.round(n)} ms`;
  return `${(n / 1000).toFixed(2)} s`;
}

export function fmtNum(value) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return n.toLocaleString('zh-CN');
}

export function countryName(code, fallback = '') {
  if (!code) return fallback || '未知';
  const c = String(code).toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return fallback || String(code);
  try {
    const dn = new Intl.DisplayNames(['zh-CN'], { type: 'region' });
    const name = dn.of(c);
    if (name && name !== c) return name;
  } catch {
    /* 某些环境不支持 DisplayNames */
  }
  return fallback || c;
}

export function flagEmoji(code) {
  const c = String(code || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return '🌐';
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

export function toneOf(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) return 'unknown';
  const n = Number(score);
  if (n >= 70) return 'good';
  if (n >= 30) return 'warn';
  return 'bad';
}

export function confidenceText(level) {
  return (
    {
      high: '高置信',
      medium: '中置信',
      low: '低置信',
      none: '无数据',
    }[level] || '—'
  );
}

export function confidenceTone(level) {
  return (
    {
      high: 'good',
      medium: 'warn',
      low: 'bad',
      none: 'unknown',
    }[level] || 'unknown'
  );
}

// 仅允许 http/https 外链，避免把数据源里的 javascript: 等协议直接渲染成链接。
export function safeHref(href) {
  if (typeof href !== 'string' || !href.trim()) return '#';
  try {
    const base = globalThis.location?.href || 'http://localhost/';
    const u = new URL(href, base);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
  } catch {
    /* 非法 URL */
  }
  return '#';
}

export function checkLink(query) {
  return `#/quality?q=${encodeURIComponent(String(query ?? '').trim())}`;
}

export function buildQuery(params) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === '') continue;
    usp.set(k, String(v));
  }
  const s = usp.toString();
  return s ? `?${s}` : '';
}

export function classNames(...parts) {
  return parts.filter(Boolean).join(' ');
}

export function clampText(text, max = 120) {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// 列表项：把数组安全地拼成文本。
export function joinText(list, sep = '、', fallback = '—') {
  if (!Array.isArray(list) || list.length === 0) return fallback;
  return list.join(sep);
}
