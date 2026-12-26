// MeowVPS Fusion 路由与全局交互入口
// 单页一站式融合报告（7 大板块吸顶锚点无缝跳转）+ 配套实用工具页
import { esc } from './lib/format.js';

const BRAND = 'MeowVPS Fusion';
const view = (name) => () => import(`./views/${name}.js`);

const ROUTES = [
  {
    key: 'quality',
    title: 'IP质量 & 全维网络拓扑检测',
    patterns: ['/', '/iptool', '/tools/ip-check', '/tools/asn', '/quality', '/asn', '/proxy', '/ip-check'],
    load: view('quality'),
  },
  { key: 'history', title: '查询历史记录', patterns: ['/history', '/timeline'], load: view('history') },
  { key: 'detector', title: '综合特征检测工具', patterns: ['/detector', '/tools/detector'], load: view('tools') },
  { key: 'ping', title: '在线 Ping 与连接时延测试', patterns: ['/ping', '/tools/pingnew'], load: view('tools') },
  { key: 'value-calc', title: 'VPS 剩余价值计算器', patterns: ['/value-calc', '/tools/value-calc'], load: view('tools') },
  { key: 'about', title: '数据源说明与 VPS 行业黑话', patterns: ['/about', '/blog'], load: view('tools') },
];

const SECTION_ID_MAP = {
  all: 'all',
  overview: 'all',
  ip: 'sec-ip-info',
  'ip-info': 'sec-ip-info',
  risk: 'sec-risk',
  bgp: 'sec-bgp',
  asn: 'sec-asn',
  ai: 'sec-ai',
  platform: 'sec-platform',
  platforms: 'sec-platform',
};

const TOOL_KEYS = new Set(['quality', 'detector', 'ping', 'value-calc']);
const main = document.getElementById('main');
let activeController = null;
let renderSeq = 0;
let currentRouteKey = '';
let lastQualityQuery = '';
let lastQualityShare = '';

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseHash() {
  let raw = location.hash.replace(/^#/, '');
  if (!raw) {
    const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
    return { path: p, params: new URLSearchParams(location.search) };
  }
  if (raw === '/') return { path: '/', params: new URLSearchParams(location.search) };
  if (!raw.startsWith('/')) raw = `/${raw}`;
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex === -1 ? raw : raw.slice(0, qIndex);
  const queryPart = qIndex === -1 ? '' : raw.slice(qIndex + 1);
  let path = pathPart.replace(/\/+$/, '');
  if (!path) path = '/';
  return { path, params: new URLSearchParams(queryPart) };
}

function matchRoute(path) {
  const segs = path.split('/').filter(Boolean).map(safeDecode);
  for (const def of ROUTES) {
    for (const pattern of def.patterns) {
      const ps = pattern.split('/').filter(Boolean);
      if (ps.length !== segs.length) continue;
      const routeParams = {};
      let ok = true;
      for (let i = 0; i < ps.length; i += 1) {
        if (ps[i].startsWith(':')) routeParams[ps[i].slice(1)] = segs[i];
        else if (ps[i] !== segs[i]) {
          ok = false;
          break;
        }
      }
      if (ok) return { def, routeParams };
    }
  }
  return null;
}

export function resolveSectionId(secParam, path = '/') {
  const key = String(secParam || '').trim().toLowerCase();
  if (key && SECTION_ID_MAP[key]) return SECTION_ID_MAP[key];
  if (key && key.startsWith('sec-')) return key;
  if (path === '/asn' || path === '/tools/asn') return 'sec-asn';
  return '';
}

export function scrollToSection(secId) {
  if (!secId) return false;
  const el = document.getElementById(secId);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

function setActive(key) {
  for (const link of document.querySelectorAll('.internal-links > a[data-route]')) {
    const on = link.getAttribute('data-route') === key;
    link.classList.toggle('is-active', on);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const trigger = document.getElementById('tools-trigger');
  if (trigger) trigger.classList.toggle('is-active', TOOL_KEYS.has(key));
  for (const item of document.querySelectorAll('.tool-item[data-tool-route]')) {
    item.classList.toggle('is-active', item.getAttribute('data-tool-route') === key);
  }
}

function renderNotFound() {
  main.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="page-head">
        <div>
          <h1>404 页面不存在</h1>
          <p>该地址没有对应的工具页面，请返回全维检测主页或查看历史记录。</p>
        </div>
      </div>
      <div class="card card-pad">
        <div class="row">
          <a class="btn btn-primary" href="#/">返回全维检测</a>
          <a class="btn btn-ghost" href="#/?sec=ai">AI 与平台评估</a>
          <a class="btn btn-ghost" href="#/history">查看历史</a>
        </div>
      </div>
    </div>`;
}

function renderFatal(error) {
  main.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="card card-pad">
        <h2>页面加载失败</h2>
        <p class="alert">${esc(error?.message || '未知错误')}</p>
        <div class="row">
          <button type="button" class="btn btn-primary" data-action="retry">重试</button>
          <a class="btn btn-ghost" href="#/">返回全维检测</a>
        </div>
      </div>
    </div>`;
  const retry = main.querySelector('[data-action="retry"]');
  if (retry) retry.addEventListener('click', () => render());
}

async function render() {
  const { path, params } = parseHash();
  const matched = matchRoute(path);

  // 如果已经在 quality 主视图，且只是切换 ?sec= 模块标签（q 和 share 均未改变），直接通知视图切换模块而不重新请求报告！
  if (matched && matched.def.key === 'quality' && currentRouteKey === 'quality') {
    const nextQ = (params.get('q') || params.get('ip') || params.get('target') || '').trim();
    const nextShare = (params.get('s') || params.get('share') || '').trim();
    const targetSec = resolveSectionId(params.get('sec'), path);
    if (nextQ === lastQualityQuery && nextShare === lastQualityShare && document.getElementById('secAnchorNav')) {
      window.dispatchEvent(new CustomEvent('meow:switch-sec', { detail: { secId: targetSec || 'all' } }));
      return;
    }
  }

  const seq = ++renderSeq;
  if (activeController) activeController.abort();
  activeController = new AbortController();
  const signal = activeController.signal;

  if (!matched) {
    currentRouteKey = '';
    setActive('');
    document.title = `页面不存在 | ${BRAND}`;
    renderNotFound();
    window.scrollTo(0, 0);
    return;
  }

  const { def, routeParams } = matched;
  currentRouteKey = def.key;
  if (def.key === 'quality') {
    lastQualityQuery = (params.get('q') || params.get('ip') || params.get('target') || '').trim();
    lastQualityShare = (params.get('s') || params.get('share') || '').trim();
  }
  setActive(def.key);
  document.title = `${def.title} | ${BRAND}`;
  main.innerHTML = '<div class="route-loading" role="status"><span class="spinner"></span><span>正在加载工作台…</span></div>';

  try {
    const mod = await def.load();
    if (seq !== renderSeq || signal.aborted) return;
    const renderView = mod.default || mod.render;
    if (typeof renderView !== 'function') throw new Error('视图模块格式不正确');
    main.innerHTML = '';
    const targetSec = resolveSectionId(params.get('sec'), path);
    const ctx = {
      key: def.key,
      path,
      params,
      routeParams,
      targetSec,
      signal,
      syncQueryState(q, share = '') {
        lastQualityQuery = String(q || '').trim();
        lastQualityShare = String(share || '').trim();
      },
      navigate(hash) {
        const target = String(hash || '').startsWith('#') ? String(hash) : `#/${String(hash || '').replace(/^\/+/, '')}`;
        if (location.hash === target) render();
        else location.hash = target;
      },
      setTitle(title) {
        if (seq !== renderSeq) return;
        document.title = title ? `${title} | ${BRAND}` : `${def.title} | ${BRAND}`;
      },
    };
    await renderView(main, ctx);
    if (seq === renderSeq && !signal.aborted) {
      if (targetSec) {
        setTimeout(() => scrollToSection(targetSec), 60);
      } else {
        window.scrollTo(0, 0);
      }
    }
  } catch (error) {
    if (seq !== renderSeq || signal.aborted || error?.name === 'AbortError') return;
    console.error('[route]', error);
    renderFatal(error);
  }
}

function initHeaderControls() {
  const dropdown = document.getElementById('tools-dropdown');
  const trigger = document.getElementById('tools-trigger');
  const menu = document.getElementById('tools-menu');

  function closeTools() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
  }

  if (trigger && menu) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeTools();
    });
    document.addEventListener('click', (e) => {
      if (dropdown && !dropdown.contains(e.target)) closeTools();
    });
  }

  // 顶部导航的模块直达链接（若当前已在全维检测页，直接切换到对应模块或 00 总览）
  document.addEventListener('click', (e) => {
    const jump = e.target instanceof Element ? e.target.closest('[data-sec-jump]') : null;
    if (!jump) return;
    const secId = jump.getAttribute('data-sec-jump');
    if (currentRouteKey === 'quality' && secId && document.getElementById('secAnchorNav')) {
      e.preventDefault();
      closeTools();
      window.dispatchEvent(new CustomEvent('meow:switch-sec', { detail: { secId } }));
    }
  });

  // 快速搜索弹窗
  const overlay = document.getElementById('search-overlay');
  const searchBtn = document.getElementById('search-toggle');
  const closeBtn = document.getElementById('search-close');
  const form = document.getElementById('quick-jump-form');
  const input = document.getElementById('quick-jump-input');

  function closeSearch() {
    if (overlay) overlay.hidden = true;
  }

  if (searchBtn && overlay) {
    searchBtn.addEventListener('click', () => {
      overlay.hidden = false;
      input?.focus();
    });
    closeBtn?.addEventListener('click', closeSearch);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('.quick-jump-links a')) closeSearch();
    });
  }

  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      closeSearch();
      if (q) {
        input.value = '';
        location.hash = `#/?q=${encodeURIComponent(q)}`;
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTools();
      closeSearch();
    }
  });

  const toTop = document.getElementById('back-to-top');
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  window.addEventListener('hashchange', () => {
    closeTools();
    closeSearch();
    render();
  });
}

initHeaderControls();
render();
