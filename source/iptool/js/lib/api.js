// API 与静态资源路径封装：支持本机同源、独立子域名（iptool.520blog.top）与博客子路径（www.520blog.top/iptool/）无缝运行。
import { fetchWithTimeout } from './net.js';

export function resolveApiUrl(path) {
  const p = String(path || '');
  if (!p.startsWith('/')) return p;
  if (typeof document !== 'undefined') {
    const metaBase = document.querySelector('meta[name="iptool-api-base"]')?.getAttribute('content')?.trim();
    if (metaBase) return `${metaBase.replace(/\/+$/, '')}${p}`;
  }
  if (typeof location !== 'undefined') {
    const h = location.hostname;
    if (h === 'www.520blog.top' || h === '520blog.top') {
      return `https://iptool.520blog.top${p}`;
    }
  }
  return p;
}

export function resolveAssetUrl(relPath) {
  const p = String(relPath || '');
  if (!p.startsWith('/')) return p;
  if (typeof document !== 'undefined') {
    const metaAsset = document.querySelector('meta[name="iptool-asset-base"]')?.getAttribute('content')?.trim();
    if (metaAsset) return `${metaAsset.replace(/\/+$/, '')}${p}`;
  }
  if (typeof location !== 'undefined' && location.pathname.startsWith('/iptool')) {
    return `/iptool${p}`;
  }
  return p;
}

export class ApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = 0, details = null, retryAfter = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

async function parseResponse(res) {
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok || data?.ok === false) {
    const e = data?.error || {};
    throw new ApiError(e.message || `请求失败（HTTP ${res.status}）`, {
      code: e.code || (res.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR'),
      status: res.status,
      details: e.details || null,
      retryAfter: e.details?.retryAfter ?? null,
    });
  }
  return data;
}

export async function apiGet(path, { signal, timeoutMs = 25000 } = {}) {
  const res = await fetchWithTimeout(resolveApiUrl(path), {
    signal,
    timeoutMs,
    headers: { Accept: 'application/json' },
  });
  return parseResponse(res);
}

export async function apiPost(path, body, { signal, timeoutMs = 30000 } = {}) {
  const res = await fetchWithTimeout(resolveApiUrl(path), {
    method: 'POST',
    signal,
    timeoutMs,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  return parseResponse(res);
}

export function errorMessage(err) {
  if (!err) return '未知错误';
  if (err.name === 'TimeoutError') return '请求超时，请检查网络后重试';
  if (err.name === 'AbortError') return '请求已取消';
  if (err.code === 'RATE_LIMITED' && err.retryAfter) return `请求过于频繁，请在 ${err.retryAfter} 秒后重试`;
  return err.message || '请求失败';
}
