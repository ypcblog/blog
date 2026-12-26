// 浏览器端网络助手：所有外部直连探测都带超时，并可与路由级 AbortSignal 合并。
export function fetchWithTimeout(url, { timeoutMs = 6000, signal, ...init } = {}) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  const onAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  return fetch(url, { ...init, signal: ctrl.signal, cache: 'no-store' })
    .catch((err) => {
      if (timedOut) {
        const e = new Error(`请求超时（${Math.round(timeoutMs / 100) / 10}s）`);
        e.name = 'TimeoutError';
        throw e;
      }
      throw err;
    })
    .finally(() => {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    });
}

export async function fetchText(url, opts = {}) {
  const res = await fetchWithTimeout(url, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).trim();
}

export async function fetchJsonRemote(url, opts = {}) {
  const res = await fetchWithTimeout(url, {
    ...opts,
    headers: { Accept: 'application/json', ...(opts.headers || {}) },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function isAbortLike(err, signal) {
  return Boolean(signal?.aborted) || err?.name === 'AbortError';
}

export function withTimeout(promise, timeoutMs, label = '操作') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error(`${label}超时（${Math.round(timeoutMs / 100) / 10}s）`);
      e.name = 'TimeoutError';
      reject(e);
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
