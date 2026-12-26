// 历史记录页：本机历史（localStorage）与服务端共享历史（/api/history）。
// 历史条目只用于回看与重新发起查询，不会在打开页面时自动执行查询。
import { apiGet, ApiError, resolveApiUrl } from '../lib/api.js';
import { fetchWithTimeout, isAbortLike } from '../lib/net.js';
import { esc, fmtDateTime, timeAgo, toneOf } from '../lib/format.js';
import { copyWithToast, toast } from '../lib/ui.js';
import { getHistory, removeHistory, clearHistory, HISTORY_LIMIT } from '../lib/store.js';

const SERVER_HISTORY_MAX = 100;

// IP 质量台只有 IP / 域名质量查询与代理检测三类历史；旧合并站的 ASN / WHOIS 等条目一律忽略。
const KIND_META = {
  ip: { label: 'IP', tone: 'info' },
  domain: { label: '域名', tone: 'accent' },
  proxy: { label: '代理检测', tone: 'warn' },
};

function kindMeta(kind) {
  return KIND_META[kind] || { label: '其它', tone: 'unknown' };
}

function kindBadge(kind) {
  const meta = kindMeta(kind);
  const cls = meta.tone === 'unknown' ? 'badge' : `badge badge-${meta.tone}`;
  return `<span class="${cls} hist-kind">${esc(meta.label)}</span>`;
}

// 历史条目来源不可信（localStorage 可被手工修改、服务端条目来自查询），
// 只接受结构正确的字段，其它一律忽略。
function toScore(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function toVersion(value) {
  if (value === 4 || value === '4') return 4;
  if (value === 6 || value === '6') return 6;
  return null;
}

function toIp(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v || null;
}

function toLabel(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function toAt(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

function normalizeLocal(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.query !== 'string') return null;
  const query = raw.query.trim();
  if (!query) return null;
  const kind = typeof raw.kind === 'string' && raw.kind.trim() ? raw.kind.trim() : 'ip';
  if (!KIND_META[kind]) return null;
  return {
    query,
    kind,
    ip: toIp(raw.ip),
    version: toVersion(raw.version),
    score: toScore(raw.score),
    label: toLabel(raw.label),
    at: toAt(raw.at),
  };
}

function normalizeServerItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.query !== 'string') return null;
  const query = raw.query.trim();
  if (!query) return null;
  const kind = typeof raw.kind === 'string' && raw.kind.trim() ? raw.kind.trim() : 'ip';
  if (!KIND_META[kind]) return null;
  return {
    id: raw.id === null || raw.id === undefined ? '' : String(raw.id),
    query,
    kind,
    ip: toIp(raw.ip),
    version: toVersion(raw.version),
    score: toScore(raw.score),
    label: toLabel(raw.label),
    at: toAt(raw.at),
  };
}

function normalizeServerList(data) {
  const arr = Array.isArray(data) ? data : data && Array.isArray(data.items) ? data.items : null;
  if (!arr) return null;
  return arr.map(normalizeServerItem).filter(Boolean).slice(0, SERVER_HISTORY_MAX);
}

// 重新查询链接：IP / 域名 → IP 质量查询（#/quality?q=…）；
// 代理检测涉及代理地址，不提供一键重查（避免在历史页回放代理信息），只能重新输入。
function requeryFor(kind, query) {
  if (kind === 'proxy') {
    return { href: '', reason: '代理检测需要重新输入代理地址，不支持从历史记录重查。' };
  }
  if (kind === 'ip' || kind === 'domain') {
    return { href: `#/quality?q=${encodeURIComponent(query)}`, reason: '' };
  }
  return { href: '', reason: '该记录类型已不再支持，请直接前往 IP 质量查询重新输入。' };
}

function requeryHtml(item) {
  const r = requeryFor(item.kind, item.query);
  if (r.href) {
    return `<a class="btn btn-soft btn-sm hist-requery" href="${esc(r.href)}" title="用此目标发起一次新查询（会重新请求并计入限流）">重新查询</a>`;
  }
  return `<span class="hist-norequery" title="${esc(r.reason)}">不支持重查</span>`;
}

function scoreHtml(item) {
  if (item.score !== null) {
    const tone = toneOf(item.score);
    return `<span class="badge badge-${tone} hist-score" title="纯净度评分 ${esc(String(item.score))} / 100">${esc(item.label || '已评分')} ${esc(String(item.score))}</span>`;
  }
  if (item.label && (item.kind === 'ip' || item.kind === 'domain' || item.kind === 'proxy')) {
    return `<span class="badge hist-score" title="${esc(item.label)}">${esc(item.label)}</span>`;
  }
  if (item.label) {
    return `<span class="hist-label" title="${esc(item.label)}">${esc(item.label)}</span>`;
  }
  return '';
}

function timeHtml(at) {
  if (!at) return '';
  return `<span class="hist-time" title="${esc(fmtDateTime(at))}">${esc(timeAgo(at))}</span>`;
}

function metaHtml(item) {
  const parts = [];
  if (item.ip && item.ip !== item.query) {
    parts.push(`<span class="hist-meta-ip">IP <span class="mono">${esc(item.ip)}</span></span>`);
  }
  if (item.version) {
    parts.push(`<span>IPv${esc(String(item.version))}</span>`);
  }
  const t = timeHtml(item.at);
  if (t) parts.push(t);
  return parts.length ? `<div class="hist-meta">${parts.join('')}</div>` : '';
}

function emptyHtml(icon, title, sub) {
  return `<div class="empty hist-empty">
    <span class="empty-icon" aria-hidden="true">${icon}</span>
    <p class="hist-empty-title">${esc(title)}</p>
    <p class="hist-empty-sub">${esc(sub)}</p>
  </div>`;
}

function skeletonRows(count) {
  return Array.from({ length: count }, () => (
    `<div class="hist-skeleton-row" aria-hidden="true">
      <span class="skeleton hist-sk-badge"></span>
      <div class="hist-sk-lines">
        <span class="skeleton hist-sk-line"></span>
        <span class="skeleton hist-sk-line hist-sk-line-short"></span>
      </div>
    </div>`
  )).join('');
}

function itemHtml(item, { source, confirming = false }) {
  const attrs = `data-kind="${esc(item.kind)}" data-query="${esc(item.query)}"`;
  const actions = [];
  actions.push(requeryHtml(item));
  actions.push(
    `<button type="button" class="btn btn-ghost btn-sm" data-hist-action="copy-query" data-query="${esc(item.query)}" title="复制查询目标">复制</button>`,
  );
  if (source === 'local') {
    if (confirming) {
      actions.push(
        `<button type="button" class="btn btn-sm tool-btn-danger-solid" data-hist-action="local-del-confirm" ${attrs}>确认删除</button>`,
      );
      actions.push('<button type="button" class="btn btn-ghost btn-sm" data-hist-action="local-del-cancel">取消</button>');
    } else {
      actions.push(
        `<button type="button" class="btn btn-ghost btn-sm tool-btn-danger" data-hist-action="local-del" ${attrs} title="仅删除这条本机历史，不发起查询">删除</button>`,
      );
    }
  }
  const idAttr = source === 'server' && item.id ? ` data-id="${esc(item.id)}"` : '';
  return `<li class="hist-item"${idAttr}>
    <div class="hist-main">
      <div class="hist-line">
        ${kindBadge(item.kind)}
        <span class="hist-query mono break">${esc(item.query)}</span>
        ${scoreHtml(item)}
      </div>
      ${metaHtml(item)}
    </div>
    <div class="hist-actions">${actions.join('')}</div>
  </li>`;
}

function friendlyError(err, fallback) {
  if (!err) return fallback;
  if (err.name === 'TimeoutError') return '请求超时，请检查网络后重试';
  if (err.name === 'AbortError') return '请求已取消';
  if (err.code === 'RATE_LIMITED' && err.retryAfter) return `请求过于频繁，请在 ${err.retryAfter} 秒后重试`;
  const msg = typeof err.message === 'string' ? err.message.trim() : '';
  if (!msg || /failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return `${fallback}（网络连接失败，请确认服务正在运行）`;
  }
  return msg;
}

// DELETE 没有共享封装：自行解析响应并抛出与 apiGet 一致的 ApiError，便于统一提示。
async function apiDelete(path, { signal, timeoutMs = 15000 } = {}) {
  const res = await fetchWithTimeout(resolveApiUrl(path), {
    method: 'DELETE',
    signal,
    timeoutMs,
    headers: { Accept: 'application/json' },
  });
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  const errObj = data && typeof data.error === 'object' && data.error ? data.error : null;
  if (!res.ok || (data && data.ok === false)) {
    throw new ApiError(errObj?.message || `请求失败（HTTP ${res.status}）`, {
      code: errObj?.code || (res.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR'),
      status: res.status,
      details: errObj?.details || null,
      retryAfter: errObj?.details?.retryAfter ?? null,
    });
  }
  return data;
}

export default async function renderHistory(root, ctx) {
  const signal = ctx.signal;
  root.innerHTML = `<div class="view-history hist-shell">
    <div class="page-head hist-head">
      <div>
        <h1>历史记录</h1>
        <p>回看本机与服务端最近质量查询过的目标。历史条目本身不会自动执行查询；点击“重新查询”才会发起新的请求（并计入限流）。代理检测记录不保存代理地址，需重新输入；也可以复制目标后粘贴到 IP 质量查询页。</p>
      </div>
      <div class="hist-head-chips" aria-label="历史容量说明">
        <span class="chip">本机 <span class="mono">${HISTORY_LIMIT}</span> 条</span>
        <span class="chip">共享 <span class="mono">${SERVER_HISTORY_MAX}</span> 条</span>
      </div>
    </div>
    <div class="hist-sections">
      <div data-hist-local></div>
      <div data-hist-server></div>
    </div>
    <p class="hist-footnote muted">提示：本机历史只存在于当前浏览器；服务端共享历史保存在服务内存中，重启即清空，任何访问者都可以查看和清空。历史中不保存代理账号密码与完整上游响应。</p>
  </div>`;

  const localEl = root.querySelector('[data-hist-local]');
  const serverEl = root.querySelector('[data-hist-server]');
  if (!localEl || !serverEl) return;

  // ---------- 状态 ----------
  let localConfirm = null; // null | { type: 'all' } | { type: 'item', kind, query }
  let serverConfirm = false;
  let serverActionError = '';
  let serverBusy = false;
  let serverController = null;
  let serverClearController = null;
  const server = { status: 'loading', items: [], error: '' };

  // ---------- 视图 ----------
  function localHeaderHtml(count) {
    const actions = [];
    if (localConfirm?.type === 'all') {
      actions.push(
        `<button type="button" class="btn btn-sm tool-btn-danger-solid" data-hist-action="local-clear-confirm" data-count="${count}">确认清空（${count} 条）</button>`,
      );
      actions.push('<button type="button" class="btn btn-ghost btn-sm" data-hist-action="local-clear-cancel">取消</button>');
    } else {
      actions.push(
        `<button type="button" class="btn btn-ghost btn-sm tool-btn-danger" data-hist-action="local-clear" ${count === 0 ? 'disabled' : ''}>清空本机历史</button>`,
      );
    }
    return `<div class="card-hd hist-hd">
      <div class="hist-hd-text">
        <h2 class="card-title hist-title" id="hist-local-title">本机历史 <span class="badge badge-info hist-count">${count} / ${HISTORY_LIMIT} 条</span></h2>
        <p class="hist-sub">仅保存在当前浏览器的 localStorage（<code>meowvps.history.v1</code>），最多 ${HISTORY_LIMIT} 条；只属于本浏览器，不会上传或同步到其它设备。</p>
      </div>
      <div class="hist-hd-actions">${actions.join('')}</div>
    </div>`;
  }

  function localItems() {
    return getHistory().map(normalizeLocal).filter(Boolean);
  }

  function renderLocal() {
    const items = localItems();
    const count = items.length;
    if (localConfirm?.type === 'all' && count === 0) localConfirm = null;
    if (
      localConfirm?.type === 'item'
      && !items.some((x) => x.kind === localConfirm.kind && x.query === localConfirm.query)
    ) {
      localConfirm = null;
    }

    const confirmBar = localConfirm?.type === 'all'
      ? `<div class="alert alert-warn hist-confirm-bar" role="alert">
          <span class="alert-icon" aria-hidden="true">!</span>
          <div><strong>确认清空本机历史？</strong><p>将删除当前浏览器保存的 ${count} 条历史记录，无法恢复；不会影响服务端共享历史。</p></div>
        </div>`
      : '';

    const body = count === 0
      ? emptyHtml(
        '🗂️',
        '本机还没有历史记录',
        '在 IP 质量查询或代理检测中查询后，会在这里保留最近 20 条。代理检测只记录不含账号密码的代理地址与出口 IP；服务端共享历史中的记录不会出现在这里。',
      )
      : `<ul class="hist-list" role="list">${items.map((item) => itemHtml(item, {
        source: 'local',
        confirming: localConfirm?.type === 'item'
          && localConfirm.kind === item.kind
          && localConfirm.query === item.query,
      })).join('')}</ul>`;

    localEl.innerHTML = `<section class="card hist-card" aria-labelledby="hist-local-title">
      ${localHeaderHtml(count)}
      <div class="card-body hist-body">${confirmBar}${body}</div>
    </section>`;
  }

  function serverHeaderHtml() {
    const count = server.items.length;
    let countText;
    if (server.status === 'loading' && count === 0) countText = '共享 · 读取中';
    else if (server.status === 'error' && count === 0) countText = '共享 · 读取失败';
    else countText = `共享 · ${count} / ${SERVER_HISTORY_MAX} 条`;

    const loading = server.status === 'loading';
    const actions = [];
    actions.push(
      `<button type="button" class="btn btn-ghost btn-sm" data-hist-action="server-refresh" ${serverBusy || loading ? 'disabled' : ''}>${loading ? '刷新中…' : '刷新'}</button>`,
    );
    if (serverConfirm) {
      actions.push(
        `<button type="button" class="btn btn-sm tool-btn-danger-solid" data-hist-action="server-clear-confirm" ${serverBusy ? 'disabled' : ''}>${serverBusy ? '清空中…' : '确认清空全部'}</button>`,
      );
      actions.push(
        `<button type="button" class="btn btn-ghost btn-sm" data-hist-action="server-clear-cancel" ${serverBusy ? 'disabled' : ''}>取消</button>`,
      );
    } else {
      actions.push(
        `<button type="button" class="btn btn-ghost btn-sm tool-btn-danger" data-hist-action="server-clear" ${serverBusy || loading ? 'disabled' : ''}>清空共享历史</button>`,
      );
    }

    return `<div class="card-hd hist-hd">
      <div class="hist-hd-text">
        <h2 class="card-title hist-title" id="hist-server-title">服务端历史 <span class="badge badge-accent hist-count">${esc(countText)}</span></h2>
        <p class="hist-sub">由本服务在内存中记录最近 ${SERVER_HISTORY_MAX} 条查询元数据（查询目标、类型、解析 IP / 版本、评分与标签、时间），供演示与排障参考；<strong>所有访问者共享同一份列表</strong>，服务重启后清空，任何访问者都可以清空。</p>
      </div>
      <div class="hist-hd-actions">${actions.join('')}</div>
    </div>`;
  }

  function serverListHtml() {
    return `<ul class="hist-list" role="list">${server.items.map((item) => itemHtml(item, { source: 'server' })).join('')}</ul>`;
  }

  function renderServer() {
    const count = server.items.length;
    const confirmBar = serverConfirm
      ? `<div class="alert alert-warn hist-confirm-bar" role="alert">
          <span class="alert-icon" aria-hidden="true">!</span>
          <div><strong>确认清空服务端共享历史？</strong><p>将移除服务端内存中当前的 ${count} 条共享记录（影响所有访问者），无法恢复；本机历史不受影响。</p></div>
        </div>`
      : '';
    const actionErr = serverActionError
      ? `<div class="alert alert-bad hist-server-alert" role="alert">
          <span class="alert-icon" aria-hidden="true">!</span>
          <div><strong>清空服务端历史失败</strong><p>${esc(serverActionError)}</p><p class="hist-alert-hint">记录可能仍然存在；可点击“确认清空全部”重试，或稍后刷新查看。</p></div>
        </div>`
      : '';

    let state = '';
    if (server.status === 'loading') {
      if (count === 0) {
        state = `<div class="hist-loading" role="status" aria-live="polite"><span class="spinner" aria-hidden="true"></span><span>正在读取服务端历史…</span></div>
          <div class="hist-skeleton-list" aria-hidden="true">${skeletonRows(4)}</div>`;
      } else {
        state = `<div class="hist-updating" role="status" aria-live="polite"><span class="spinner" aria-hidden="true"></span><span>正在刷新服务端历史…</span></div>${serverListHtml()}`;
      }
    } else if (server.status === 'error') {
      state = `<div class="alert alert-bad hist-server-alert" role="alert">
          <span class="alert-icon" aria-hidden="true">!</span>
          <div class="hist-server-alert-body">
            <strong>读取服务端历史失败</strong>
            <p>${esc(server.error || '请稍后重试')}</p>
            <div class="hist-alert-actions"><button type="button" class="btn btn-ghost btn-sm" data-hist-action="server-retry">重试</button></div>
          </div>
        </div>${count > 0 ? `<p class="hist-stale-note muted">以下为上次成功读取的 ${count} 条记录，可能不是最新：</p>${serverListHtml()}` : ''}`;
    } else if (count === 0) {
      state = emptyHtml(
        '🗂️',
        '服务端共享历史为空',
        '发起一次 IP / 域名质量查询或代理检测后，记录会出现在这里；服务重启后也会清空。',
      );
    } else {
      state = serverListHtml();
    }

    serverEl.innerHTML = `<section class="card hist-card" aria-labelledby="hist-server-title">
      ${serverHeaderHtml()}
      <div class="card-body hist-body">${confirmBar}${actionErr}${state}</div>
    </section>`;
  }

  // ---------- 服务端读取 / 清空 ----------
  async function loadServer() {
    if (serverBusy) return;
    serverController?.abort();
    const ctrl = new AbortController();
    serverController = ctrl;
    serverConfirm = false;
    serverActionError = '';
    server.status = 'loading';
    server.error = '';
    renderServer();

    try {
      const data = await apiGet('/api/history', { signal: ctrl.signal, timeoutMs: 15000 });
      if (ctrl.signal.aborted || signal.aborted) return;
      const items = normalizeServerList(data);
      if (items === null) throw new Error('服务端返回的数据格式不正确');
      server.items = items;
      server.status = 'ready';
      server.error = '';
    } catch (err) {
      if (ctrl.signal.aborted || signal.aborted || isAbortLike(err, ctrl.signal)) return;
      server.status = 'error';
      server.error = friendlyError(err, '读取服务端历史失败，请稍后重试');
    }
    if (serverController === ctrl) serverController = null;
    if (signal.aborted) return;
    renderServer();
  }

  async function clearServer() {
    if (serverBusy) return;
    serverClearController?.abort();
    const ctrl = new AbortController();
    serverClearController = ctrl;
    serverBusy = true;
    serverActionError = '';
    renderServer();

    try {
      const data = await apiDelete('/api/history', { signal: ctrl.signal, timeoutMs: 15000 });
      if (ctrl.signal.aborted || signal.aborted) return;
      if (serverClearController === ctrl) serverClearController = null;
      serverBusy = false;
      const items = normalizeServerList(data);
      server.items = items === null ? [] : items;
      server.status = 'ready';
      server.error = '';
      serverConfirm = false;
      const clearedNum = Number(data && data.cleared);
      const clearedText = Number.isFinite(clearedNum) ? `（${clearedNum} 条）` : '';
      toast(`已清空服务端共享历史${clearedText}`, { tone: 'good' });
      if (!signal.aborted) renderServer();
    } catch (err) {
      if (ctrl.signal.aborted || signal.aborted || isAbortLike(err, ctrl.signal)) {
        if (serverClearController === ctrl) serverClearController = null;
        if (!signal.aborted) {
          serverBusy = false;
          renderServer();
        }
        return;
      }
      if (serverClearController === ctrl) serverClearController = null;
      serverBusy = false;
      serverActionError = friendlyError(err, '清空服务端历史失败，请稍后重试');
      if (!signal.aborted) renderServer();
    }
  }

  // ---------- 事件 ----------
  function onClick(event) {
    const target = event.target instanceof Element ? event.target.closest('[data-hist-action]') : null;
    if (!target || !root.contains(target)) return;
    if (target.tagName === 'A') return;
    const action = target.getAttribute('data-hist-action') || '';
    const kind = target.getAttribute('data-kind') || '';
    const query = target.getAttribute('data-query') || '';

    switch (action) {
      case 'copy-query':
        event.preventDefault();
        if (!query) {
          toast('没有可复制的内容', { tone: 'warn' });
          return;
        }
        copyWithToast(query, '已复制查询目标');
        return;

      // ---- 本机历史 ----
      case 'local-del':
        if (!query) return;
        localConfirm = { type: 'item', kind: kind || 'ip', query };
        renderLocal();
        return;
      case 'local-del-cancel':
        localConfirm = null;
        renderLocal();
        return;
      case 'local-del-confirm': {
        if (
          !localConfirm
          || localConfirm.type !== 'item'
          || localConfirm.kind !== (kind || 'ip')
          || localConfirm.query !== query
        ) {
          // 状态已变化（如另一标签页修改了历史）：不执行删除，重新渲染。
          localConfirm = null;
          renderLocal();
          return;
        }
        const exists = localItems().some((x) => x.kind === localConfirm.kind && x.query === localConfirm.query);
        localConfirm = null;
        if (exists) {
          removeHistory(query, kind || 'ip');
          toast('已删除该条本机历史', { tone: 'good' });
        } else {
          toast('该条历史已不存在', { tone: 'info' });
        }
        renderLocal();
        return;
      }
      case 'local-clear':
        if (localItems().length === 0) return;
        localConfirm = { type: 'all' };
        renderLocal();
        return;
      case 'local-clear-cancel':
        localConfirm = null;
        renderLocal();
        return;
      case 'local-clear-confirm':
        if (localConfirm?.type !== 'all') {
          localConfirm = null;
          renderLocal();
          return;
        }
        clearHistory();
        localConfirm = null;
        toast('已清空本机历史', { tone: 'good' });
        renderLocal();
        return;

      // ---- 服务端历史 ----
      case 'server-refresh':
      case 'server-retry':
        loadServer();
        return;
      case 'server-clear':
        if (serverBusy || server.status === 'loading') return;
        serverConfirm = true;
        serverActionError = '';
        renderServer();
        return;
      case 'server-clear-cancel':
        if (serverBusy) return;
        serverConfirm = false;
        serverActionError = '';
        renderServer();
        return;
      case 'server-clear-confirm':
        if (!serverConfirm || serverBusy) return;
        clearServer();
        return;
      default:
        return;
    }
  }

  // 其它标签页修改本机历史时同步刷新（不打断服务端读取）。
  function onStorage(event) {
    if (event.key !== null && event.key !== 'meowvps.history.v1') return;
    localConfirm = null;
    renderLocal();
  }

  function onCtxAbort() {
    root.removeEventListener('click', onClick);
    window.removeEventListener('storage', onStorage);
    try {
      serverController?.abort();
    } catch {
      /* ignore */
    }
    try {
      serverClearController?.abort();
    } catch {
      /* ignore */
    }
  }

  root.addEventListener('click', onClick);
  window.addEventListener('storage', onStorage);
  signal.addEventListener('abort', onCtxAbort, { once: true });

  renderLocal();
  renderServer();
  loadServer();
}
