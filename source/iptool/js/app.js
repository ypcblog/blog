// agentblog (www.520blog.top) — 全维 IP 质量与网络拓扑检测单页入口
import { esc } from './lib/format.js';

const BRAND = 'agentblog';
const view = (name) => () => import(`./views/${name}.js`);

const ROUTES = [
  {
    key: 'quality',
    title: 'IP质量 & 全维网络拓扑检测',
    patterns: ['/', '/iptool', '/tools/ip-check', '/tools/asn', '/quality', '/asn', '/proxy', '/ip-check'],
    load: view('quality'),
  },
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
  for (const link of document.querySelectorAll('.az-menus a[data-route]')) {
    const on = link.getAttribute('data-route') === key;
    link.classList.toggle('is-active', on);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function renderNotFound() {
  main.innerHTML = `
    <div class="az-empty-state">
      <div class="page-head">
        <div>
          <h1>页面不存在</h1>
          <p>该路径未注册，请返回全维 IP 检测主页或前往博客首页。</p>
        </div>
      </div>
      <div class="row">
        <a class="btn btn-primary" href="#/">返回 IP 检测</a>
        <a class="btn btn-ghost" href="https://www.520blog.top/">返回博客首页</a>
      </div>
    </div>`;
}

function renderFatal(error) {
  main.innerHTML = `
    <div class="az-empty-state">
      <h2>页面加载失败</h2>
      <p class="alert">${esc(error?.message || '未知错误')}</p>
      <div class="row">
        <button type="button" class="btn btn-primary" data-action="retry">重试</button>
        <a class="btn btn-ghost" href="#/">返回 IP 检测</a>
      </div>
    </div>`;
  const retry = main.querySelector('[data-action="retry"]');
  if (retry) retry.addEventListener('click', () => render());
}

async function render() {
  const { path, params } = parseHash();
  const matched = matchRoute(path);

  if (matched && matched.def.key === 'quality' && currentRouteKey === 'quality') {
    const nextQ = (params.get('q') || params.get('ip') || params.get('target') || '').trim();
    const nextShare = (params.get('s') || params.get('share') || '').trim();
    const targetSec = resolveSectionId(params.get('sec'), path);
    if (nextQ === lastQualityQuery && nextShare === lastQualityShare && document.getElementById('secAnchorNav')) {
      window.dispatchEvent(new CustomEvent('iptool:switch-sec', { detail: { secId: targetSec || 'all' } }));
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
  main.innerHTML = '<div class="route-loading" role="status"><span class="spinner"></span><span>正在加载检测工作台…</span></div>';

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
      if (targetSec && targetSec !== 'all') {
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
  document.addEventListener('click', (e) => {
    const jump = e.target instanceof Element ? e.target.closest('[data-sec-jump]') : null;
    if (!jump) return;
    const secId = jump.getAttribute('data-sec-jump');
    if (currentRouteKey === 'quality' && secId && document.getElementById('secAnchorNav')) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('iptool:switch-sec', { detail: { secId } }));
    }
  });

  const toTop = document.getElementById('back-to-top');
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  window.addEventListener('hashchange', () => {
    render();
  });
}

initHeaderControls();
render();
