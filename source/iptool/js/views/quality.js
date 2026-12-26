/**
 * quality.js — MeowVPS Fusion 单页一站式全维终端检测工作台
 * 吸顶 6 板块锚点导航 + 统一 MeowVPS 深色终端风面板：
 *   01 · IP 信息（11+ 多源归属、RDAP 原生/广播校准、6 段纯净度刻度、8 库类型对照）
 *   02 · 风险监测（4 维风险投票卡、8 源风险评分条、12 库 × 8 维风险因子矩阵、黑名单）
 *   03 · BGP 拓扑（RIPE Stat 5 列交互式 SVG 上游骨干拓扑图，支持节点下钻切换）
 *   04 · ASN 拓扑（双向星型上下游邻居互联 SVG 拓扑图）
 *   05 · AI 可用性评估（16 大主流 AI 服务 · 炫彩品牌小块块矩阵）
 *   06 · 平台可用性评估（6 大核心场景炫彩块 + 19 个全球平台小块块矩阵）
 */
import { apiGet, apiPost, errorMessage, resolveApiUrl } from '../lib/api.js';
import { esc, countryName, flagEmoji } from '../lib/format.js';
import { toast, copyWithToast } from '../lib/ui.js';
import { getHistory, addHistory } from '../lib/store.js';
import { looksLikeProxy, trimQuery } from '../lib/input.js';
import { historyEntryFor, buildExport, exportFilename } from '../lib/meow.js';
import { AI_SERVICES, PLATFORMS, indexTrace, normalizeHost } from '../lib/servicelists.js';
import { scrollToSection } from '../app.js';
import {
  pctW,
  pctL,
  maskIpDisplay,
  maskPrefixDisplay,
  PROVIDER_KEY_SPECS,
  renderRiskOverviewCards,
  renderBgpTerminalSection,
  renderAsnTopologySection,
  renderAiEvaluationSection,
  renderPlatformEvaluationSection,
  renderApiKeysModalInner,
  buildCopyReportText,
} from '../lib/fusion-sections.js';

const ICON = {
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  shot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  json: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
};

const NAV_SECTIONS = [
  ['all', '00', '总览'],
  ['sec-ip-info', '01', 'IP信息'],
  ['sec-risk', '02', '风险监测'],
  ['sec-bgp', '03', 'BGP拓扑'],
  ['sec-asn', '04', 'ASN拓扑'],
  ['sec-ai', '05', 'AI可用性'],
  ['sec-platform', '06', '平台可用性'],
];

function navMetaFor(tabId) {
  return NAV_SECTIONS.find(([id]) => id === tabId) || NAV_SECTIONS[0];
}

const TYPE_COLS = [
  ['ipinfo', 'IPinfo'],
  ['ipregistry', 'ipregistry'],
  ['ipapi.is', 'ipapi.is'],
  ['ip2location', 'IP2Location'],
  ['proxycheck', 'proxycheck'],
  ['ip-api', 'ip-api'],
  ['ipwho.is', 'ipwho.is'],
  ['ipdata', 'ipdata'],
  ['ipgeolocation', 'IPGeo'],
  ['abuseipdb', 'AbuseIPDB'],
];

const FACTOR_COLS = [
  ['ipapi.is', 'ipapi.is'],
  ['ipregistry', 'ipregistry'],
  ['ip2location', 'IP2Location'],
  ['proxycheck', 'proxycheck'],
  ['ip-api', 'ip-api'],
  ['ipwho.is', 'ipwho.is'],
  ['ipinfo', 'IPinfo'],
  ['ipdata', 'ipdata'],
  ['ipgeolocation', 'IPGeo'],
  ['abuseipdb', 'AbuseIPDB'],
  ['ipqs', 'IPQS'],
  ['scamalytics', 'Scamalytics'],
];

const FACTOR_ROWS = [
  ['cc', '地区：'],
  ['proxy', '代理：'],
  ['tor', 'Tor：'],
  ['vpn', 'VPN：'],
  ['server', '服务器：'],
  ['abuse', '滥用：'],
  ['bot', '机器人：'],
  ['relay', '匿名/中继：'],
];

const QUICK_EXAMPLES = ['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111', 'openai.com', 'AS13335'];
const ALL_EVAL_DOMAINS = [...new Set([
  ...AI_SERVICES.map((s) => normalizeHost(s.domain)),
  ...PLATFORMS.map((p) => normalizeHost(p.domain)),
].filter(Boolean))];

const DIM_NONE = '<span class="dim">无</span>';
const DIM_DASH = '<span class="dim">—</span>';

function looksLikeAsnQuery(raw) {
  return /^as\d{1,10}$/i.test(String(raw || '').trim());
}

function toDms(coord, pos, neg) {
  const n = Number(coord);
  if (!Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = Math.round((minFloat - min) * 60);
  return `${deg}°${min}′${sec}″${n >= 0 ? pos : neg}`;
}

function formatUtc8(iso) {
  const ms = iso ? Date.parse(iso) : NaN;
  const d = Number.isFinite(ms) ? new Date(ms + 8 * 3600_000) : new Date(Date.now() + 8 * 3600_000);
  const p = (v) => String(v).padStart(2, '0');
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} (UTC+8)`;
}

function maskHostDisplay(host, ip) {
  if (!host) return '';
  let out = String(host);
  if (out.includes('*')) return out;
  if (ip && String(ip).includes('.')) {
    const p = String(ip).split('.');
    for (const pat of [p.join('.'), p.join('-'), [...p].reverse().join('.'), [...p].reverse().join('-'), p.join('')]) {
      if (pat) out = out.split(pat).join('x-x-x-x');
    }
  }
  const labels = out.split('.');
  if (labels.length > 2) return `x-x-x-x.${labels.slice(-2).join('.')}`;
  return out;
}

function barColorClass(providerId, score) {
  const s = Number(score) || 0;
  if (providerId === 'scamalytics' || providerId === 'overall') return s < 20 ? 'bg-green' : s < 60 ? 'bg-yellow' : 'bg-red';
  if (providerId === 'ipqs') return s < 50 ? 'bg-green' : s < 75 ? 'bg-yellow' : 'bg-red';
  if (providerId === 'abuseipdb') return s < 25 ? 'bg-green' : s < 60 ? 'bg-yellow' : 'bg-red';
  if (providerId === 'ipapi.is') return s < 1 ? 'bg-green' : s < 5 ? 'bg-yellow' : 'bg-red';
  return s <= 33 ? 'bg-green' : s <= 66 ? 'bg-yellow' : 'bg-red';
}

function textToneClass(providerId, score) {
  const bg = barColorClass(providerId, score);
  return bg === 'bg-green' ? 'g' : bg === 'bg-yellow' ? 'y' : 'r';
}

function normalizeBarPct(providerId, score) {
  const s = Number(score);
  if (!Number.isFinite(s)) return 0;
  if (providerId === 'ipapi.is') {
    if (s <= 0) return 1;
    if (s < 0.85) return Math.max(2, Math.round((s / 0.85) * 33));
    if (s < 3) return Math.round(33 + ((s - 0.85) / (3 - 0.85)) * 33);
    return Math.min(100, Math.round(66 + ((s - 3) / 97) * 34));
  }
  return Math.max(s > 0 ? 2 : 1, Math.min(100, Math.round(s)));
}

function kvRow(key, valHtml) {
  return `<div class="k">${esc(key)}：</div><div class="v">${valHtml}</div>`;
}

function isLocalAdminEnv() {
  if (typeof location === 'undefined') return true;
  const h = location.hostname;
  return h === '127.0.0.1' || h === 'localhost' || h === '[::1]';
}

function renderTypeBadge(cell) {
  if (!cell || cell.status === 'skipped') {
    if (!isLocalAdminEnv()) return '<span class="lock" title="该商业源未配置服务端 API Key">未配Key</span>';
    return '<button type="button" class="lock t-link-btn" data-open-keys="1" title="点击打开数据源 API Key 对接面板">点击配Key</button>';
  }
  if (cell.status !== 'ok') return DIM_DASH;
  return {
    usage: cell.usage ? `<span class="tblk tb-${esc(cell.usage.tone)}">${esc(cell.usage.label)}</span>` : DIM_NONE,
    company: cell.company ? `<span class="tblk tb-${esc(cell.company.tone)}">${esc(cell.company.label)}</span>` : DIM_NONE,
  };
}

/* ==================== 01 ~ 06 主报告终端渲染 ==================== */
function renderMasterTerminalHtml(state) {
  const q = state.quality || {};
  const isMasked = Boolean(state.hideIp || q.masked);
  const rawIp = q.ip || q.query?.ip || '—';
  const shownIp = isMasked ? maskIpDisplay(rawIp) : rawIp;
  const geo = q.geo || {};
  const net = q.network || {};
  const flags = q.flags || {};
  const term = q.terminal || {};
  const rdapIp = state.rdapIp || null;

  const cc = String(geo.countryCode || '').toUpperCase();
  const cName = cc ? countryName(cc, geo.country || cc) : (geo.country || '');
  const rdapCc = String(rdapIp?.country || '').toUpperCase();
  const regCc = rdapCc || String(term.registeredCountryCode || cc || '').toUpperCase();
  const regName = regCc ? countryName(regCc, regCc) : '';
  const isNative = cc && regCc ? cc === regCc : term.isNative;

  const asnVal = net.asn
    ? `<button type="button" class="t-link-btn v-num" data-asn-switch="${esc(String(net.asn))}" title="跳转查看 AS${net.asn} 拓扑">AS${esc(String(net.asn))}</button>`
    : DIM_NONE;
  const orgVal = net.org || net.asnName ? esc(net.org || net.asnName) : DIM_NONE;

  const hasCoord = Number.isFinite(Number(geo.lat)) && Number.isFinite(Number(geo.lon));
  const coordVal = hasCoord
    ? `${esc(`${toDms(geo.lat, 'N', 'S')}, ${toDms(geo.lon, 'E', 'W')}`)} <span class="dim">±${esc(String(term.accuracyKm || 20))}km</span>`
    : DIM_NONE;
  const mapUrl = hasCoord ? `https://www.google.com/maps/@${Number(geo.lat).toFixed(4)},${Number(geo.lon).toFixed(4)},11z` : '';
  const mapVal = hasCoord
    ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer">${esc(`google.com/maps/@${Number(geo.lat).toFixed(3)},${Number(geo.lon).toFixed(3)}`)}</a>`
    : DIM_NONE;

  const cityParts = [geo.region, geo.city, geo.postal].filter(Boolean);
  const cityVal = cityParts.length ? esc(cityParts.join(', ')) : DIM_NONE;
  const contStr = term.continentCode ? `, [${esc(term.continentCode)}]${esc(term.continentName || '')}` : '';
  const usageLocVal = cc ? `${flagEmoji(cc)} [${esc(cc)}]${esc(cName)}${contStr}` : (cName ? esc(cName) : DIM_NONE);
  const regLocVal = regCc
    ? `[${esc(regCc)}]${esc(regName)}${rdapCc ? ' <span class="mmsrc">RDAP已校准</span>' : ''}`
    : DIM_NONE;
  const tzVal = geo.timezone ? esc(geo.timezone) : DIM_NONE;

  let nativeBadge = '<span class="badge neutral">未知类型</span>';
  if (isNative === true) nativeBadge = '<span class="badge native">原生IP</span>';
  else if (isNative === false) nativeBadge = '<span class="badge broadcast">广播IP</span>';
  if (rdapIp?.handle) {
    nativeBadge += ` <span class="dim">(${esc(rdapIp.handle)})</span>`;
  }

  const ipTypeVal = q.ipType?.value || 'unknown';
  const attrTone = ipTypeVal === 'residential' || ipTypeVal === 'isp' || ipTypeVal === 'mobile'
    ? 'g'
    : ipTypeVal === 'hosting' || ipTypeVal === 'proxy' || ipTypeVal === 'vpn' || ipTypeVal === 'tor'
      ? 'r'
      : 'y';
  const attrLabel = ipTypeVal === 'hosting'
    ? '机房'
    : ipTypeVal === 'mobile'
      ? '蜂窝'
      : ipTypeVal === 'business'
        ? '商业'
        : ipTypeVal === 'residential' || ipTypeVal === 'isp'
          ? '住宅'
          : (q.ipType?.label || '未知');
  const connLabel = flags.mobile ? '移动蜂窝' : flags.hosting ? '数据中心专线' : '固网宽带';
  const connTone = flags.hosting ? 'r' : 'g';

  const scoreNum = q.score?.value;
  const scoreToneCls = scoreNum >= 80 ? 'g' : scoreNum >= 50 ? 'y' : 'r';
  const rankNote = q.siteRank?.percentile != null
    ? `优于本站 ${q.siteRank.percentile}% 样本`
    : (q.riskLevel?.label || '多源综合评定');

  const scoreTrackHtml = `
    <div class="score-track-box">
      <div class="score-track-top">
        <div>
          <span class="dim">综合纯净度：</span>
          <span class="score-big ${scoreToneCls}">${scoreNum != null ? esc(String(scoreNum)) : '—'}</span>
          <span class="dim">/ 100</span>
          <span class="tblk tblk-w ${scoreNum >= 80 ? 'tb-g' : scoreNum >= 50 ? 'tb-y' : 'tb-r'}">${esc(q.score?.label || '待定')}</span>
        </div>
        <span class="dim">${esc(rankNote)}</span>
      </div>
      <div class="score-track-bar">
        <span class="st-seg st-s1"></span>
        <span class="st-seg st-s2"></span>
        <span class="st-seg st-s3"></span>
        <span class="st-seg st-s4"></span>
        <span class="st-seg st-s5"></span>
        <span class="st-seg st-s6"></span>
        ${scoreNum != null ? `<i class="score-pin ${pctL(scoreNum)}" title="纯净度 ${scoreNum}/100"></i>` : ''}
      </div>
      <div class="score-scale">
        <span>0 高危</span><span>30</span><span>50 中等</span><span>70</span><span>80 优良</span><span>90 极佳 100</span>
      </div>
    </div>`;

  const streamHint = flags.hosting ? '<span class="dim">· 机房出口</span>' : '<span class="g">· 原生解锁预期</span>';
  const netflixVal = cc ? `${flagEmoji(cc)} <span class="g">[${esc(cc)}]</span> ${streamHint}` : DIM_NONE;

  const hostRaw = net.hostname || (Array.isArray(q.risk?.reverse) && q.risk.reverse[0]) || '';
  const hostVal = hostRaw ? esc(isMasked ? maskHostDisplay(hostRaw, rawIp) : hostRaw) : DIM_NONE;
  const domainVal = net.domain ? esc(net.domain) : DIM_NONE;
  const prefixRaw = rdapIp?.cidr || net.prefix || '';
  const prefixVal = prefixRaw ? esc(isMasked ? maskPrefixDisplay(prefixRaw) : prefixRaw) : DIM_NONE;

  const anycastList = Array.isArray(term.anycastSources) ? term.anycastSources : [];
  const isAnycast = net.anycast === true || anycastList.length > 0;
  const anycastVal = isAnycast
    ? `<span class="y">是</span>${anycastList.length ? ` <span class="dim">${esc(anycastList.join('、'))}</span>` : ''}`
    : '否';

  const asnRegParts = [term.asnCreated, term.asnRir || net.rir].filter(Boolean);
  const asnRegVal = asnRegParts.length ? esc(asnRegParts.join(' · ')) : DIM_NONE;

  const specialTags = [
    ['卫星网络', Boolean(term.isSatellite)],
    ['企业专用网络', ipTypeVal === 'business'],
    ['AI 爬虫', Boolean(flags.crawler)],
    ['Anycast 节点', isAnycast],
  ];
  const specialHtml = `<span class="tags">${specialTags.map(([name, hit]) => `<span class="tag${hit ? ' hl' : ''}">${esc(name)}</span>`).join('')}</span>`;

  const vpnSources = Array.isArray(q.proxy?.sources) ? q.proxy.sources : [];
  const vpnVal = term.vpnService
    ? `<span class="r">${esc(term.vpnService)}</span>`
    : q.proxy?.detected
      ? `<span class="r">${esc(q.proxy.type || '检出代理特征')}</span> <span class="dim">(${esc(vpnSources.join(', '))})</span>`
      : DIM_NONE;

  const mobileList = Array.isArray(term.mobileDbs) && term.mobileDbs.length
    ? term.mobileDbs
    : [
        { db: 'MaxMind', val: null },
        { db: 'IP2Location', val: flags.mobile ?? false },
        { db: 'ipapi.is', val: flags.mobile ?? false },
        { db: 'ip-api.com', val: flags.mobile ?? false },
        { db: 'ipwho.is', val: flags.mobile ?? false },
        { db: 'IPQS', val: null },
      ];
  const mobKnown = mobileList.filter((m) => typeof m.val === 'boolean');
  const mobTrue = mobileList.filter((m) => m.val === true).length;
  const mobileHtml = `
    <span class="cap">
      ${mobileList.map((m) => {
        const segCls = m.val === null || m.val === undefined ? 'cap-u' : m.val === true ? 'cap-green' : 'cap-red';
        const tipTxt = m.val === true ? '移动蜂窝网络' : m.val === false ? '非移动网络' : '无数据 / 未配Key';
        return `<span class="cap-seg ${segCls}" tabindex="0"><span class="cap-tip"><b>${esc(m.db)}</b>：${esc(tipTxt)}</span></span>`;
      }).join('')}
    </span>
    <span class="dim">${mobTrue}/${mobKnown.length || 6}</span>`;

  const okCount = Array.isArray(q.sources) ? q.sources.filter((s) => s.ok).length : 0;
  const totalSources = Array.isArray(q.sources) ? q.sources.length : 11;
  const cacheInfo = `${okCount}/${totalSources} 可用 · ${Number(q.elapsedMs) || 0}ms${q.cached ? ' · 缓存命中' : ''}`;

  const gc = q.geoConsensus || {};
  const consItems = [
    ['国家/地区共识', gc.country?.display || cName || '—', gc.country ? `${gc.country.agree}/${gc.country.total} 源一致` : '多源聚合'],
    ['城市定位共识', gc.city?.display || geo.city || '—', gc.city ? `${gc.city.agree}/${gc.city.total} 源` : '地理库'],
    ['自治系统共识', gc.asn?.display || (net.asn ? `AS${net.asn}` : '—'), gc.asn ? `${gc.asn.agree}/${gc.asn.total} 源一致` : 'BGP'],
    ['运营机构共识', gc.org?.display || net.org || '—', gc.org ? `${gc.org.agree}/${gc.org.total} 源` : 'WHOIS'],
  ];
  const consensusHtml = `
    <div class="consensus-row">
      ${consItems.map(([k, v, sub]) => `
        <div class="cons-cell">
          <div class="cons-k"><span>${esc(k)}</span><span class="g">${esc(sub)}</span></div>
          <div class="cons-v" title="${esc(String(v))}">${esc(String(v))}</div>
        </div>`).join('')}
    </div>`;

  const typeMatrix = term.typeMatrix || {};
  const typeTableHtml = `
    <div class="rv-sub-title">多数据库 IP 使用类型 & 机构类型对照（未配 Key 项可点击自助免费对接）</div>
    <div class="scroll">
      <table class="grid">
        <thead>
          <tr>
            <th>数据库：</th>
            ${TYPE_COLS.map(([, label]) => `<th>${esc(label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="k">使用类型：</td>
            ${TYPE_COLS.map(([id]) => {
              const r = renderTypeBadge(typeMatrix[id]);
              return `<td>${typeof r === 'string' ? r : r.usage}</td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="k">公司类型：</td>
            ${TYPE_COLS.map(([id]) => {
              const r = renderTypeBadge(typeMatrix[id]);
              return `<td>${typeof r === 'string' ? r : r.company}</td>`;
            }).join('')}
          </tr>
        </tbody>
      </table>
    </div>`;

  const bars = Array.isArray(term.scoreBars) ? term.scoreBars : [];
  const barsHtml = bars.map((item) => {
    if (item.status === 'skipped') {
      const lockUi = isLocalAdminEnv()
        ? '<button type="button" class="lock t-link-btn" data-open-keys="1">点击对接 API Key 解锁</button>'
        : '<span class="lock">未配Key</span>';
      return `<div class="sb"><div class="sb-k">${esc(item.label)}：</div><div>${lockUi}</div></div>`;
    }
    if (item.status !== 'ok' || !Array.isArray(item.rows) || !item.rows.length) {
      return `<div class="sb"><div class="sb-k">${esc(item.label)}：</div><div>${DIM_DASH}</div></div>`;
    }
    const rowsHtml = item.rows.map((row) => {
      if (row.score === null || row.score === undefined) {
        return `<span class="sb-l">${esc(row.sub)}</span><div class="bar"></div><span class="n dim">无</span><span class="lvtxt"></span>`;
      }
      const wCls = pctW(normalizeBarPct(item.id, row.score));
      const cCls = barColorClass(item.id, row.score);
      const tCls = textToneClass(item.id, row.score);
      return `
        <span class="sb-l">${esc(row.sub)}</span>
        <div class="bar"><div class="f ${cCls} ${wCls}"></div></div>
        <span class="n ${tCls}">${esc(String(row.score))}${esc(row.unit || '')}</span>
        <span class="lvtxt ${tCls}">${esc(row.level || '')}</span>`;
    }).join('');
    return `<div class="sb"><div class="sb-k">${esc(item.label)}：</div><div class="sb-rows">${rowsHtml}</div></div>`;
  }).join('');

  const factorMatrix = term.factorMatrix || {};
  const activeFactorCols = FACTOR_COLS.filter(([id]) => {
    const entry = factorMatrix[id];
    return entry?.status === 'ok' || ['ip2location', 'ipapi.is', 'ipregistry', 'scamalytics', 'ipdata', 'ipinfo', 'abuseipdb', 'proxycheck', 'ipqs'].includes(id);
  });

  const factorTableHtml = `
    <div class="rv-sub-title">多源风险因子横向比对矩阵（12 数据源 × 8 项核心因子）</div>
    <div class="scroll">
      <table class="grid">
        <thead>
          <tr>
            <th>数据源：</th>
            ${activeFactorCols.map(([, label]) => `<th>${esc(label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${FACTOR_ROWS.map(([field, rowLabel]) => `
            <tr>
              <td class="k">${esc(rowLabel)}</td>
              ${activeFactorCols.map(([colId]) => {
                const entry = factorMatrix[colId];
                if (!entry || entry.status !== 'ok') {
                  if (field === 'cc' && entry?.status === 'skipped') {
                    return isLocalAdminEnv()
                      ? '<td><button type="button" class="lock t-link-btn" data-open-keys="1" title="点击配置免费/商业 API Key">未配Key</button></td>'
                      : '<td><span class="lock" title="服务端未配置该商业源 API Key">未配Key</span></td>';
                  }
                  if (field === 'cc' && entry?.status === 'failed') {
                    return '<td><span class="r" title="该上游接口请求超时或连接失败">超时</span></td>';
                  }
                  return `<td>${DIM_DASH}</td>`;
                }
                if (field === 'cc') {
                  return `<td>${entry.cc ? `<span class="g">[${esc(entry.cc)}]</span>` : DIM_NONE}</td>`;
                }
                const val = entry[field];
                if (val === true) return '<td><span class="r">是</span></td>';
                if (val === false) return '<td><span class="g">否</span></td>';
                return `<td>${DIM_DASH}</td>`;
              }).join('')}
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  const blItems = Array.isArray(q.blacklists) && q.blacklists.length
    ? q.blacklists
    : [
        { name: 'Spamhaus ZEN', listed: false },
        { name: 'SpamCop', listed: false },
        { name: 's5h.net', listed: false },
        { name: 'UCEPROTECT', listed: false },
        { name: 'Spamhaus DROP', listed: false },
        { name: 'FireHOL', listed: false },
        { name: 'IPsum', listed: false },
        { name: 'Stop Forum Spam', listed: false },
      ];
  const blHtml = `<span class="tags">${blItems.map((b) => {
    const cls = b.listed === true ? 'tag on' : b.listed === false ? 'tag ok' : 'tag tag-lock';
    return `<span class="${cls}" title="${esc(b.detail || (b.listed ? '命中黑名单' : '未命中'))}">${esc(b.name || b.id)}</span>`;
  }).join('')}</span>`;

  const deductions = Array.isArray(q.purity?.deductions) ? q.purity.deductions : [];
  const reasonHtml = deductions.length
    ? deductions.map((d) => `<span class="r">${esc(d.label)} (${esc(String(d.value))})</span>`).join(' · ')
    : '<span class="g">未触发任何风险扣分项</span>';

  const domainHint = !isMasked && q.query?.kind === 'domain' && q.query?.domain
    ? `<span class="head-sub">（域名 ${esc(q.query.domain)} 解析）</span>`
    : '';
  const activeTab = state.activeTab || 'all';
  const isAll = activeTab === 'all';
  const [, curNum, curLabel] = navMetaFor(activeTab);
  const copyBtnText = isAll ? '复制全部' : `复制 ${curNum}`;
  const copyBtnTitle = isAll ? '复制 00 · 总览（全部 6 大板块完整内容）' : `仅复制 ${curNum} · ${curLabel} 内容`;
  const hideAttr = (secId) => (!isAll && activeTab !== secId ? ' hidden' : '');
  const dividerHide = !isAll ? ' hidden' : '';
  const secCopyBtn = (secId, num, label) => `<button type="button" class="t-btn sec-copy-btn" data-copy-sec="${secId}" title="单独复制 ${num} · ${label} 内容">${ICON.copy}<span>复制本节</span></button>`;

  const timePrefix = q.masked ? '快照时间' : '报告时间';
  const canShare = !q.masked && state.mode !== 'proxy';
  const showLocalKeyBtn = isLocalAdminEnv();
  const actionBtns = `
    ${showLocalKeyBtn ? `<button type="button" class="shot" data-open-keys="1" title="配置商业/免费风控数据源 API Key">${ICON.key}<span class="bt">数据源对接</span></button>` : ''}
    <button type="button" class="shot" data-act="copy" title="${esc(copyBtnTitle)}">${ICON.copy}<span class="bt" data-role="copy-label">${esc(copyBtnText)}</span></button>
    <button type="button" class="shot" data-act="shot" title="下载自动打码终端长图">${ICON.shot}<span class="bt">截图</span></button>
    <button type="button" class="shot" data-act="json" title="导出 JSON 完整数据">${ICON.json}<span class="bt">JSON</span></button>
    ${canShare ? `<button type="button" class="shot" data-act="share" title="生成只读打码分享快照">${ICON.share}<span class="bt">分享</span></button>` : ''}`;

  return `
    ${state.proxyMeta ? `
      <div class="ipq-proxy-banner">
        <strong>代理出口检测成功</strong>
        <span class="mono">${esc(state.proxyMeta.display || '')}</span>
        <span>出口 IP：<b class="mono">${esc(shownIp)}</b></span>
        <span>握手 ${esc(String(state.proxyMeta.connectMs ?? '—'))}ms / 总耗时 ${esc(String(state.proxyMeta.totalMs ?? '—'))}ms</span>
      </div>` : ''}
    <div class="ipq">
      <div class="term">
        <div class="tbar">
          <span class="dots" aria-hidden="true"><i class="dot dot-r"></i><i class="dot dot-y"></i><i class="dot dot-g"></i></span>
          <span class="tbar-title" data-role="term-title">MeowVPS ${isAll ? '全维终端检测报告' : `模块视图 [${esc(curNum)} ${esc(curLabel)}]`} · ${esc(shownIp)}</span>
          <div class="tbar-actions">${actionBtns}</div>
        </div>
        <div class="tbody">
          <div class="head">IP 质量与全维网络拓扑报告：${esc(shownIp)}${domainHint}</div>
          <hr class="rule">

          <!-- ==================== 01 · IP 信息 ==================== -->
          <section id="sec-ip-info" class="f-sec"${hideAttr('sec-ip-info')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">01</span>
                <span>一、IP 信息（多源数据库聚合 & RDAP 原生性校准）</span>
              </div>
              <div class="f-sec-meta">
                <span class="tblk tblk-w tb-${attrTone}">${esc(attrLabel)}</span>
                <span class="tblk tblk-w tb-${connTone}">${esc(connLabel)}</span>
                <span class="mmsrc">${q.cached ? '缓存命中' : '实时聚合'} · ${esc(cacheInfo)}</span>
                ${secCopyBtn('sec-ip-info', '01', 'IP信息')}
              </div>
            </div>

            ${scoreTrackHtml}

            <div class="top">
              <div class="top-col">
                <div class="ipq-sec">
                  <div class="kv">
                    ${kvRow('自治系统号', asnVal)}
                    ${kvRow('组织 / ISP', orgVal)}
                    ${kvRow('经纬坐标', coordVal)}
                    ${kvRow('地图定位', mapVal)}
                    ${kvRow('城市/地区', cityVal)}
                    ${kvRow('当前使用地', usageLocVal)}
                    ${kvRow('注册局归属', regLocVal)}
                    ${kvRow('系统时区', tzVal)}
                    ${kvRow('IP原生属性', nativeBadge)}
                  </div>
                </div>
              </div>
              <div class="top-col">
                <div class="ipq-sec">
                  <div class="kv kv-w">
                    ${kvRow('Netflix预期', netflixVal)}
                    ${kvRow('反向解析PTR', hostVal)}
                    ${kvRow('AS 机构域名', domainVal)}
                    ${kvRow('BGP路由前缀', prefixVal)}
                    ${kvRow('Anycast任播', anycastVal)}
                    ${kvRow('ASN注册档案', asnRegVal)}
                    ${kvRow('特殊网络特征', specialHtml)}
                    ${kvRow('代理/VPN识别', vpnVal)}
                    ${kvRow('移动蜂窝投票', mobileHtml)}
                  </div>
                </div>
              </div>
            </div>

            ${consensusHtml}
            ${typeTableHtml}
          </section>

          <hr class="rule" data-sec-divider="1"${dividerHide}>

          <!-- ==================== 02 · 风险监测 ==================== -->
          <section id="sec-risk" class="f-sec"${hideAttr('sec-risk')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">02</span>
                <span>二、风险监测（四维风控投票 · 多源风险条 · 12 库因子矩阵）</span>
              </div>
              <div class="f-sec-right">
                <span class="f-sec-sub">扣分归因：${reasonHtml}</span>
                ${secCopyBtn('sec-risk', '02', '风险监测')}
              </div>
            </div>

            ${renderRiskOverviewCards(q)}

            <div class="rv-sub-title">多源风险评分对照（分值越低代表越纯净）</div>
            ${barsHtml}

            ${factorTableHtml}

            <div class="kv sub-t">
              ${kvRow('实时黑名单明细', blHtml)}
            </div>
          </section>

          <hr class="rule" data-sec-divider="1"${dividerHide}>

          <!-- ==================== 03 · BGP 拓扑 ==================== -->
          <section id="sec-bgp" class="f-sec"${hideAttr('sec-bgp')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">03</span>
                <span>三、BGP 拓扑（5 列上游骨干路由互联路径图）</span>
              </div>
              <div class="f-sec-right">
                <span class="mmsrc">数据源：RIPE Stat Routing Intelligence</span>
                ${secCopyBtn('sec-bgp', '03', 'BGP拓扑')}
              </div>
            </div>
            <div id="slot-bgp">
              ${renderBgpTerminalSection(state.asnData, net, { loading: state.asnLoading, error: state.asnError })}
            </div>
          </section>

          <hr class="rule" data-sec-divider="1"${dividerHide}>

          <!-- ==================== 04 · ASN 拓扑 ==================== -->
          <section id="sec-asn" class="f-sec"${hideAttr('sec-asn')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">04</span>
                <span>四、ASN 拓扑（自治系统上下游星型互联关系图）</span>
              </div>
              <div class="f-sec-right">
                <span class="f-sec-sub">点击图中任意上游或下游 AS 卡片可无缝下钻展开拓扑</span>
                ${secCopyBtn('sec-asn', '04', 'ASN拓扑')}
              </div>
            </div>
            <div id="slot-asn">
              ${renderAsnTopologySection(state.asnData, state.rdapAsn, q, { loading: state.asnLoading })}
            </div>
          </section>

          <hr class="rule" data-sec-divider="1"${dividerHide}>

          <!-- ==================== 05 · AI 可用性评估 ==================== -->
          <section id="sec-ai" class="f-sec"${hideAttr('sec-ai')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">05</span>
                <span>五、AI 可用性评估（16 大主流大模型解锁与风控适配）</span>
              </div>
              <div class="f-sec-right">
                <span class="f-sec-sub">融合目标地区限制、IP 纯净度风控与官方运行状态</span>
                ${secCopyBtn('sec-ai', '05', 'AI可用性')}
              </div>
            </div>
            <div id="slot-ai">
              ${renderAiEvaluationSection(q, {
                statusData: state.statusData,
                traceMap: state.traceMap,
                useEdgeTrace: state.useEdgeTrace,
                aiFilter: state.aiFilter,
                probingEdge: state.probingEdge,
              })}
            </div>
          </section>

          <hr class="rule" data-sec-divider="1"${dividerHide}>

          <!-- ==================== 06 · 平台可用性评估 ==================== -->
          <section id="sec-platform" class="f-sec"${hideAttr('sec-platform')}>
            <div class="f-sec-hd">
              <div class="f-sec-title">
                <span class="f-sec-idx">06</span>
                <span>六、平台可用性评估（流媒体 · 社交通讯 · 跨境支付 · 电商平台）</span>
              </div>
              <div class="f-sec-right">
                <span class="f-sec-sub">按 4 大业务类别分组评估 19 个全球主流平台（悬停卡片查看判定依据）</span>
                ${secCopyBtn('sec-platform', '06', '平台可用性')}
              </div>
            </div>
            <div id="slot-platform">
              ${renderPlatformEvaluationSection(q, {
                statusData: state.statusData,
                traceMap: state.traceMap,
                useEdgeTrace: state.useEdgeTrace,
                platFilter: state.platFilter,
              })}
            </div>
          </section>

          <div class="foot">
            <span>${esc(timePrefix)}：${esc(formatUtc8(q.checkedAt))} · MeowVPS Fusion</span>
            <span>自动打码截图 · 代理凭据零留存 · 严格本地隐私保护</span>
          </div>
        </div>
      </div>
    </div>`;
}

/* ==================== 2x Retina Canvas 自动打码终端截图导出 ==================== */
function downloadMaskedScreenshot(quality, state = {}) {
  const q = quality || {};
  const maskedIp = maskIpDisplay(q.ip || q.query?.ip || '');
  const geo = q.geo || {};
  const net = q.network || {};
  const flags = q.flags || {};
  const term = q.terminal || {};
  const cc = String(geo.countryCode || '').toUpperCase();
  const cName = cc ? countryName(cc, geo.country || cc) : (geo.country || '未知');
  const regCc = String(state.rdapIp?.country || term.registeredCountryCode || cc || '').toUpperCase();
  const regName = regCc ? countryName(regCc, regCc) : '未知';

  const dpr = 2;
  const W = 1000;
  const bars = (Array.isArray(term.scoreBars) ? term.scoreBars : []).filter((b) => b.status === 'ok' && b.rows?.length);
  const H = 760 + Math.max(2, bars.length) * 26;

  const canvas = document.createElement('canvas');
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);

  const mono = '13px "JetBrains Mono", Consolas, "PingFang SC", "Microsoft YaHei", monospace';
  const monoBold = 'bold 13.5px "JetBrains Mono", Consolas, "PingFang SC", "Microsoft YaHei", monospace';

  g.fillStyle = '#0f1419';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#161c23';
  g.fillRect(0, 0, W, 38);
  g.strokeStyle = '#232a33';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, W - 1, H - 1);

  for (const [col, x] of [['#ff5f56', 18], ['#ffbd2e', 34], ['#27c93f', 50]]) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, 19, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.font = mono;
  g.fillStyle = '#7d8794';
  g.fillText(`MeowVPS Fusion 全维检测报告 · ${maskedIp}（已自动打码）`, 72, 24);

  g.font = 'bold 15.5px "JetBrains Mono", Consolas, "PingFang SC", "Microsoft YaHei", monospace';
  g.fillStyle = '#f1f4f8';
  g.textAlign = 'center';
  g.fillText(`IP 质量与全维网络拓扑报告：${maskedIp}`, W / 2, 68);
  g.textAlign = 'left';

  const drawRule = (y) => {
    g.save();
    g.setLineDash([4, 4]);
    g.strokeStyle = '#2a323c';
    g.beginPath();
    g.moveTo(22, y);
    g.lineTo(W - 22, y);
    g.stroke();
    g.restore();
  };

  drawRule(84);

  const isNative = cc && regCc ? cc === regCc : term.isNative;
  const leftRows = [
    ['自治系统号', net.asn ? `AS${net.asn}` : '无'],
    ['组织 / ISP', (net.org || net.asnName || '无').slice(0, 34)],
    ['城市/地区', [geo.region, geo.city, geo.postal].filter(Boolean).join(', ') || '无'],
    ['当前使用地', cc ? `[${cc}]${cName}` : cName],
    ['注册局归属', regCc ? `[${regCc}]${regName}` : '无'],
    ['系统时区', geo.timezone || '无'],
    ['IP原生属性', isNative === false ? '广播IP' : isNative === true ? '原生IP' : (q.ipType?.label || '未知')],
    ['综合纯净度', q.score?.value != null ? `${q.score.value} / 100 (${q.score.label || ''})` : '数据不足'],
    ['匿名标记', [flags.proxy && '代理', flags.vpn && 'VPN', flags.tor && 'Tor', flags.hosting && '机房'].filter(Boolean).join(' / ') || '全部未命中'],
  ];

  const upCount = state.asnData?.neighbours?.counts?.left ?? '—';
  const downCount = state.asnData?.neighbours?.counts?.right ?? '—';
  const rightRows = [
    ['Netflix预期', cc ? `[${cc}] ${flags.hosting ? '机房出口' : '原生地区'}` : '无'],
    ['反向解析PTR', net.hostname ? maskHostDisplay(net.hostname, q.ip) : '无'],
    ['BGP路由前缀', net.prefix ? maskPrefixDisplay(net.prefix) : '无'],
    ['ASN互联邻居', `上游 ${upCount} / 下游 ${downCount}`],
    ['ASN注册档案', [term.asnCreated, term.asnRir || net.rir].filter(Boolean).join(' · ') || '无'],
    ['移动蜂窝网', flags.mobile ? '是（移动蜂窝）' : '否（固网/机房）'],
    ['黑名单监测', `${(q.blacklists || []).filter((b) => b.listed === true).length} / ${(q.blacklists || []).length || 8} 项命中`],
    ['AI / 流媒体', (q.scenario || []).filter((s) => ['ai', 'streaming', 'tiktok'].includes(s.id)).map((s) => `${s.name}:${s.score}`).join(' · ') || '已评估'],
    ['数据源状态', `${(q.sources || []).filter((s) => s.ok).length}/${(q.sources || []).length || 11} 源返回`],
  ];

  g.font = monoBold;
  g.fillStyle = '#f1f4f8';
  g.fillText('一、IP 信息 & 原生性校准', 24, 108);
  g.fillText('二、BGP/ASN 拓扑 & 场景摘要', 512, 108);

  g.save();
  g.setLineDash([4, 4]);
  g.strokeStyle = '#2a323c';
  g.beginPath();
  g.moveTo(494, 94);
  g.lineTo(494, 332);
  g.stroke();
  g.restore();

  g.font = mono;
  leftRows.forEach(([k, v], idx) => {
    const y = 132 + idx * 22;
    g.fillStyle = '#56c2d6';
    g.fillText(`${k}：`, 24, y);
    g.fillStyle = k === 'IP原生属性' && v === '广播IP' ? '#f85149' : k === 'IP原生属性' && v === '原生IP' ? '#3fb950' : '#d7dde5';
    g.fillText(String(v), 130, y);
  });

  rightRows.forEach(([k, v], idx) => {
    const y = 132 + idx * 22;
    g.fillStyle = '#56c2d6';
    g.fillText(`${k}：`, 512, y);
    g.fillStyle = '#d7dde5';
    g.fillText(String(v).slice(0, 36), 626, y);
  });

  drawRule(344);

  let curY = 368;
  g.font = monoBold;
  g.fillStyle = '#f1f4f8';
  g.fillText('三、多源风险评分（越低越纯净）', 24, curY);
  curY += 24;

  g.font = mono;
  for (const item of bars) {
    const row = item.rows[0];
    if (!row) continue;
    const sc = Number(row.score) ?? 0;
    const pct = normalizeBarPct(item.id, sc) / 100;
    const bgCls = barColorClass(item.id, sc);
    const fill = bgCls === 'bg-green' ? '#3fb950' : bgCls === 'bg-yellow' ? '#d29922' : '#f85149';

    g.fillStyle = '#56c2d6';
    g.fillText(`${item.label}：`, 24, curY);
    g.fillStyle = '#1b222b';
    g.fillRect(148, curY - 11, 660, 12);
    g.fillStyle = fill;
    g.fillRect(148, curY - 11, Math.max(4, Math.round(660 * pct)), 12);
    g.fillStyle = fill;
    g.fillText(`${sc}${row.unit || ''} ${row.level || ''}`.trim(), 824, curY);
    curY += 26;
  }

  drawRule(curY + 6);
  curY += 30;

  g.font = monoBold;
  g.fillStyle = '#f1f4f8';
  g.fillText('四、场景与平台适配评估得分', 24, curY);
  curY += 26;

  g.font = mono;
  (q.scenario || []).slice(0, 6).forEach((s, i) => {
    const colX = 24 + (i % 3) * 320;
    const rowY = curY + Math.floor(i / 3) * 26;
    g.fillStyle = '#56c2d6';
    g.fillText(`${s.name}：`, colX, rowY);
    g.fillStyle = s.score >= 80 ? '#3fb950' : s.score >= 55 ? '#d29922' : '#f85149';
    g.fillText(`${s.score}/100 (${s.verdict})`, colX + 125, rowY);
  });

  drawRule(H - 42);
  g.font = '12px "JetBrains Mono", Consolas, monospace';
  g.fillStyle = '#7d8794';
  g.fillText(`报告时间：${formatUtc8(q.checkedAt)} · MeowVPS Fusion · 自动打码导出`, 24, H - 18);

  canvas.toBlob((blob) => {
    if (!blob) {
      toast('生成截图失败', { tone: 'bad' });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meowvps-fusion-${maskedIp.replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast('已下载自动打码终端长图', { tone: 'good' });
  }, 'image/png');
}

/* ==================== 双栈访客出口 IP 探测 ==================== */
async function detectVisitorDualStack(signal) {
  const probeJson = async (url, field = 'ip') => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3800);
    const onAbort = () => ctrl.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
      const d = await r.json();
      return String(d?.[field] || '').trim();
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  };

  const [v4a, v6a, clientRes] = await Promise.all([
    probeJson('https://api.ipify.org?format=json'),
    probeJson('https://api6.ipify.org?format=json'),
    apiGet('/api/client', { signal, timeoutMs: 2500 }).catch(() => null),
  ]);

  let ipv4 = v4a && v4a.includes('.') ? v4a : '';
  let ipv6 = v6a && v6a.includes(':') ? v6a : '';
  if (!ipv4) {
    const fallback = await probeJson('https://ipwho.is/');
    if (fallback.includes('.')) ipv4 = fallback;
    else if (!ipv6 && fallback.includes(':')) ipv6 = fallback;
  }
  if (!ipv4 && clientRes?.public && String(clientRes.ip || '').includes('.')) {
    ipv4 = clientRes.ip;
  }
  return { ipv4, ipv6, primary: ipv4 || ipv6 || '' };
}

/* ==================== 主视图入口 ==================== */
export default async function renderQuality(root, ctx) {
  const recent = getHistory().slice(0, 4);

  root.innerHTML = `
    <div class="ip-lookup-container fusion-container">
      <section class="qs" data-qs="d">
        <h1>IP质量 & 全维网络拓扑检测</h1>
        <form id="ip-search-form" class="search-section" autocomplete="off" novalidate>
          <label class="qs-field" for="ipInput">
            <svg class="qs-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="text" id="ipInput" class="ip-input" maxlength="320" spellcheck="false"
              placeholder="输入 IPv4 / IPv6 / 域名 / AS13335 或 用户名:密码@IP:端口"
              aria-label="输入 IP、域名、ASN 或代理格式">
          </label>
          <button type="submit" id="searchBtn" class="search-btn">Query</button>
          <button type="button" id="proxyCheckBtn" class="proxy-check-btn proxy-check-disabled" disabled>代理检测</button>
        </form>
        <p class="qs-hint">一站式覆盖：<b>IP信息 · 风险监测 · BGP拓扑 · ASN拓扑 · AI可用性评估 · 平台可用性评估</b></p>
        <div class="qs-quick">
          <span>示例：</span>
          ${QUICK_EXAMPLES.map((ex) => `<button type="button" class="qs-pill" data-fill="${esc(ex)}">${esc(ex)}</button>`).join('')}
          ${recent.length ? `<span>· 最近：</span>${recent.map((h) => `<button type="button" class="qs-pill" data-query="${esc(h.query)}">${esc(h.query)}</button>`).join('')}` : ''}
        </div>
        <div id="dualStackBar" class="dual-stack-bar" hidden></div>
      </section>

      <nav class="sec-anchor-nav" id="secAnchorNav" aria-label="总览与六大检测模块切换">
        <div class="sec-anchor-links">
          ${NAV_SECTIONS.map(([id, num, label], idx) => `
            <button type="button" class="sec-pill${idx === 0 ? ' is-active' : ''}" data-scroll-sec="${id}">
              <span class="sec-num">${num}</span><span>${label}</span>
            </button>`).join('')}
        </div>
        <div class="sec-anchor-tools">
          ${isLocalAdminEnv() ? `
            <button type="button" class="sec-tool-btn" data-open-keys="1" title="配置商业与免费风控数据库 API Key（解锁原站“需登录”项）">
              ${ICON.key}<span>数据源对接</span>
            </button>` : ''}
          <button type="button" class="sec-tool-btn" id="toggleHideIpBtn" title="一键隐藏/显示页面所有 IP 地址">
            ${ICON.eye}<span id="hideIpLabel">隐藏IP</span>
          </button>
          <button type="button" class="sec-tool-btn" id="topCopySecBtn" data-top-act="copy" title="复制 00 · 总览（全部 6 大板块完整内容）">
            ${ICON.copy}<span id="topCopySecLabel">复制全部</span>
          </button>
          <button type="button" class="sec-tool-btn" data-top-act="shot" title="下载自动打码截图">${ICON.shot}<span>截图</span></button>
          <button type="button" class="sec-tool-btn" data-top-act="share" title="生成只读打码分享链接">${ICON.share}<span>分享</span></button>
        </div>
      </nav>

      <div id="ipqBanner" class="ipq-note" hidden></div>
      <div id="errorMessage" class="error-message" role="alert" hidden></div>
      <div id="loadingIndicator" class="loading-indicator" role="status" hidden>
        <span class="spinner"></span>
        <span id="loadingText">Loading... 正在聚合 11+ 数据源、RDAP 注册局与 BGP/ASN 拓扑数据</span>
      </div>

      <div id="ipqShare" class="ipq-share" hidden></div>
      <div id="ipqResult"></div>

      <div id="keysModalOverlay" class="keys-modal-overlay" hidden>
        <div id="keysModalBox" class="keys-modal" role="dialog" aria-modal="true" aria-label="数据源 API Key 对接配置"></div>
      </div>
    </div>`;

  const form = root.querySelector('#ip-search-form');
  const input = root.querySelector('#ipInput');
  const searchBtn = root.querySelector('#searchBtn');
  const proxyBtn = root.querySelector('#proxyCheckBtn');
  const dualStackBar = root.querySelector('#dualStackBar');
  const anchorNav = root.querySelector('#secAnchorNav');
  const toggleHideIpBtn = root.querySelector('#toggleHideIpBtn');
  const hideIpLabel = root.querySelector('#hideIpLabel');
  const topCopySecBtn = root.querySelector('#topCopySecBtn');
  const topCopySecLabel = root.querySelector('#topCopySecLabel');
  const bannerEl = root.querySelector('#ipqBanner');
  const errorEl = root.querySelector('#errorMessage');
  const loadingEl = root.querySelector('#loadingIndicator');
  const loadingText = root.querySelector('#loadingText');
  const resultEl = root.querySelector('#ipqResult');
  const shareEl = root.querySelector('#ipqShare');
  const keysOverlay = root.querySelector('#keysModalOverlay');
  const keysModalBox = root.querySelector('#keysModalBox');

  const state = {
    quality: null,
    mode: 'ip',
    rawProxyInput: '',
    proxyMeta: null,
    hideIp: false,
    visitorIpv4: '',
    visitorIpv6: '',
    rdapIp: null,
    asnData: null,
    rdapAsn: null,
    asnLoading: false,
    asnError: '',
    statusData: null,
    traceMap: null,
    useEdgeTrace: false,
    probingEdge: false,
    aiFilter: 'all',
    platFilter: 'all',
    activeTab: ctx.targetSec && NAV_SECTIONS.some(([id]) => id === ctx.targetSec) ? ctx.targetSec : 'all',
  };

  let busy = false;
  let lookupSeq = 0;

  function setError(msg) {
    if (!msg) {
      errorEl.hidden = true;
      errorEl.textContent = '';
      return;
    }
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  function renderDualStackBar() {
    if (!state.visitorIpv4 && !state.visitorIpv6) {
      dualStackBar.hidden = true;
      return;
    }
    const curIp = state.quality?.ip || '';
    const showIp = (ip) => (state.hideIp ? maskIpDisplay(ip) : ip);
    const items = [];
    if (state.visitorIpv4) {
      items.push(`
        <span class="ds-item">
          <span class="ds-tag">本机 IPv4</span>
          <button type="button" class="ds-ip-btn${curIp === state.visitorIpv4 ? ' is-current' : ''}" data-query="${esc(state.visitorIpv4)}">${esc(showIp(state.visitorIpv4))}</button>
        </span>`);
    }
    if (state.visitorIpv6) {
      items.push(`
        <span class="ds-item">
          <span class="ds-tag">本机 IPv6</span>
          <button type="button" class="ds-ip-btn${curIp === state.visitorIpv6 ? ' is-current' : ''}" data-query="${esc(state.visitorIpv6)}">${esc(showIp(state.visitorIpv6))}</button>
        </span>`);
    }
    dualStackBar.innerHTML = `<span>本机网络出口（点击可切换检测目标 IP）：</span>${items.join('')}`;
    dualStackBar.hidden = false;
  }

  function syncActiveTabUi({ scroll = false } = {}) {
    const tabId = NAV_SECTIONS.some(([id]) => id === state.activeTab) ? state.activeTab : 'all';
    state.activeTab = tabId;
    const isAll = tabId === 'all';
    const [, num, label] = navMetaFor(tabId);
    const btnTxt = isAll ? '复制全部' : `复制 ${num}`;
    const btnTitle = isAll ? '复制 00 · 总览（全部 6 大板块完整内容）' : `仅复制 ${num} · ${label} 内容`;

    for (const p of anchorNav.querySelectorAll('[data-scroll-sec]')) {
      p.classList.toggle('is-active', p.getAttribute('data-scroll-sec') === tabId);
    }
    if (topCopySecLabel) topCopySecLabel.textContent = btnTxt;
    if (topCopySecBtn) topCopySecBtn.title = btnTitle;

    for (const secEl of resultEl.querySelectorAll('.f-sec')) {
      secEl.hidden = !isAll && secEl.id !== tabId;
    }
    for (const hrEl of resultEl.querySelectorAll('[data-sec-divider]')) {
      hrEl.hidden = !isAll;
    }

    const innerCopyBtn = resultEl.querySelector('button[data-act="copy"]');
    const innerCopyLbl = resultEl.querySelector('[data-role="copy-label"]');
    if (innerCopyLbl) innerCopyLbl.textContent = btnTxt;
    if (innerCopyBtn) innerCopyBtn.title = btnTitle;

    const titleEl = resultEl.querySelector('[data-role="term-title"]');
    if (titleEl && state.quality) {
      const isMasked = Boolean(state.hideIp || state.quality.masked);
      const rawIp = state.quality.ip || state.quality.query?.ip || '—';
      const shownIp = isMasked ? maskIpDisplay(rawIp) : rawIp;
      titleEl.textContent = `MeowVPS ${isAll ? '全维终端检测报告' : `模块视图 [${num} ${label}]`} · ${shownIp}`;
    }

    if (scroll && resultEl.firstElementChild) {
      const rect = anchorNav.getBoundingClientRect();
      if (rect.top < 70 || window.scrollY > 360) {
        resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function setActiveTab(nextTab, { scroll = false } = {}) {
    state.activeTab = NAV_SECTIONS.some(([id]) => id === nextTab) ? nextTab : 'all';
    syncActiveTabUi({ scroll });
  }

  window.addEventListener('meow:switch-sec', (e) => {
    const nextSec = e.detail?.secId || 'all';
    setActiveTab(nextSec, { scroll: true });
  }, { signal: ctx.signal });

  syncActiveTabUi({ scroll: false });

  function refreshReportDom() {
    if (!state.quality) return;
    resultEl.innerHTML = renderMasterTerminalHtml(state);
    renderDualStackBar();
    syncActiveTabUi({ scroll: false });
  }

  function refreshBgpAndAsnSlots() {
    const bgpSlot = resultEl.querySelector('#slot-bgp');
    const asnSlot = resultEl.querySelector('#slot-asn');
    if (bgpSlot) {
      bgpSlot.innerHTML = renderBgpTerminalSection(state.asnData, state.quality?.network || {}, {
        loading: state.asnLoading,
        error: state.asnError,
      });
    }
    if (asnSlot) {
      asnSlot.innerHTML = renderAsnTopologySection(state.asnData, state.rdapAsn, state.quality, {
        loading: state.asnLoading,
      });
    }
  }

  function refreshAiAndPlatformSlots() {
    if (!state.quality) return;
    const aiSlot = resultEl.querySelector('#slot-ai');
    const platSlot = resultEl.querySelector('#slot-platform');
    if (aiSlot) {
      aiSlot.innerHTML = renderAiEvaluationSection(state.quality, {
        statusData: state.statusData,
        traceMap: state.traceMap,
        useEdgeTrace: state.useEdgeTrace,
        aiFilter: state.aiFilter,
        probingEdge: state.probingEdge,
      });
    }
    if (platSlot) {
      platSlot.innerHTML = renderPlatformEvaluationSection(state.quality, {
        statusData: state.statusData,
        traceMap: state.traceMap,
        useEdgeTrace: state.useEdgeTrace,
        platFilter: state.platFilter,
      });
    }
  }

  /* -------------------- 数据源 API Key 可视化对接弹窗 -------------------- */
  async function openApiKeysModal() {
    keysOverlay.hidden = false;
    keysModalBox.innerHTML = '<div class="keys-modal-body"><span class="spinner"></span> 正在读取本机数据源配置状态…</div>';
    try {
      const res = await apiGet('/api/config/keys', { signal: ctx.signal });
      keysModalBox.innerHTML = renderApiKeysModalInner(res?.configured || {});
    } catch (err) {
      keysModalBox.innerHTML = `
        <div class="keys-modal-hd">
          <strong>🔑 第三方数据源对接说明</strong>
          <button type="button" class="t-btn" data-close-keys="1">关闭 ×</button>
        </div>
        <div class="keys-modal-body">
          <div class="keys-note">${esc(errorMessage(err, '请在服务端项目根目录编辑 .env 文件配置各数据源 API Key。'))}</div>
        </div>`;
    }
  }

  function closeApiKeysModal() {
    keysOverlay.hidden = true;
  }

  keysOverlay.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (e.target === keysOverlay || target?.closest('[data-close-keys]')) {
      closeApiKeysModal();
    }
  });

  keysModalBox.addEventListener('submit', async (e) => {
    const formEl = e.target instanceof HTMLFormElement ? e.target : null;
    if (!formEl || formEl.id !== 'apiKeysForm') return;
    e.preventDefault();
    const submitBtn = formEl.querySelector('#saveKeysSubmitBtn');
    if (submitBtn) submitBtn.disabled = true;

    const keysPayload = {};
    for (const spec of PROVIDER_KEY_SPECS) {
      const inp = formEl.elements.namedItem(spec.key);
      if (!inp) continue;
      const val = String(inp.value || '').trim();
      const wasSet = inp.getAttribute('data-was-set') === '1';
      if (!val) {
        keysPayload[spec.key] = wasSet ? '__KEEP__' : '';
      } else if (val.toUpperCase() === 'CLEAR') {
        keysPayload[spec.key] = '';
      } else {
        keysPayload[spec.key] = val;
      }
    }

    try {
      await apiPost('/api/config/keys', { keys: keysPayload }, { signal: ctx.signal });
      closeApiKeysModal();
      toast('数据源 API Key 已保存并热生效，正在重新聚合报告…', { tone: 'good' });
      const curTarget = state.mode === 'proxy' && state.rawProxyInput
        ? state.rawProxyInput
        : (state.quality?.query?.raw || state.quality?.ip || input.value);
      if (curTarget) runLookup(curTarget);
    } catch (err) {
      toast(errorMessage(err, '保存 API Key 失败'), { tone: 'bad' });
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  /* -------------------- 异步水合：ASN/BGP + RDAP + 官方状态 -------------------- */
  async function loadAsnAndRdapFor(asn, seq) {
    if (!asn) {
      state.asnData = null;
      state.rdapAsn = null;
      state.asnLoading = false;
      refreshBgpAndAsnSlots();
      return;
    }
    state.asnLoading = true;
    state.asnError = '';
    refreshBgpAndAsnSlots();

    const [asnRes, rdapAsnRes] = await Promise.all([
      apiGet(`/api/asn/AS${encodeURIComponent(String(asn))}`, { signal: ctx.signal, timeoutMs: 20_000 }).catch((err) => ({ __err: err })),
      apiGet(`/api/whois/AS${encodeURIComponent(String(asn))}?type=asn`, { signal: ctx.signal, timeoutMs: 12_000 }).catch(() => null),
    ]);
    if (ctx.signal.aborted || (seq && seq !== lookupSeq)) return;

    if (asnRes && !asnRes.__err) {
      state.asnData = asnRes;
      state.asnError = '';
    } else {
      state.asnData = null;
      state.asnError = errorMessage(asnRes?.__err, 'RIPE Stat 暂时不可达');
    }
    state.rdapAsn = rdapAsnRes && rdapAsnRes.ok ? rdapAsnRes : null;
    state.asnLoading = false;
    refreshBgpAndAsnSlots();
  }

  async function hydrateSecondaryModules(quality, seq) {
    const ip = quality?.ip || '';
    const asn = quality?.network?.asn || null;

    const ipRdapTask = !quality?.masked && ip && !ip.includes('*')
      ? apiGet(`/api/whois/${encodeURIComponent(ip)}?type=ip`, { signal: ctx.signal, timeoutMs: 12_000 }).catch(() => null)
      : Promise.resolve(null);

    const statusTask = state.statusData
      ? Promise.resolve(state.statusData)
      : apiGet('/api/status', { signal: ctx.signal, timeoutMs: 10_000 }).catch(() => null);

    loadAsnAndRdapFor(asn, seq);

    ipRdapTask.then((rdap) => {
      if (ctx.signal.aborted || seq !== lookupSeq || !rdap?.ok) return;
      state.rdapIp = rdap;
      refreshReportDom();
    });

    statusTask.then((stData) => {
      if (ctx.signal.aborted || !stData) return;
      state.statusData = stData;
      refreshAiAndPlatformSlots();
    });

    // 若检测的就是本机当前公网出口 IP，自动静默拉取一次 Cloudflare 边缘节点实测数据
    const isLocalExit = Boolean(!quality?.masked && ip && (ip === state.visitorIpv4 || ip === state.visitorIpv6));
    if (isLocalExit) {
      runServerEdgeTrace({ silent: true });
    }
  }

  async function runServerEdgeTrace({ silent = false } = {}) {
    if (state.probingEdge) return;
    state.probingEdge = true;
    refreshAiAndPlatformSlots();
    try {
      const batches = [];
      for (let i = 0; i < ALL_EVAL_DOMAINS.length; i += 12) batches.push(ALL_EVAL_DOMAINS.slice(i, i + 12));
      const items = [];
      await Promise.all(batches.map(async (batch) => {
        try {
          const d = await apiGet(`/api/trace?hosts=${encodeURIComponent(batch.join(','))}`, { signal: ctx.signal, timeoutMs: 15_000 });
          if (Array.isArray(d?.items)) items.push(...d.items);
        } catch {
          /* ignore */
        }
      }));
      if (ctx.signal.aborted) return;
      state.traceMap = indexTrace(items);
      state.useEdgeTrace = true;
      if (!silent) {
        toast(`已完成 ${items.filter((x) => x.ok).length} 个服务的 Cloudflare 边缘节点探测`, { tone: 'good' });
      }
    } finally {
      state.probingEdge = false;
      if (!ctx.signal.aborted) refreshAiAndPlatformSlots();
    }
  }

  /* -------------------- 主查询入口（IP / 域名 / ASN / 代理） -------------------- */
  function updateProxyBtnState() {
    if (busy) return;
    const val = trimQuery(input.value);
    const isProxy = looksLikeProxy(val);
    proxyBtn.classList.remove('proxy-check-disabled', 'proxy-check-ready', 'proxy-check-loading', 'proxy-check-success', 'proxy-check-error');
    if (isProxy) {
      proxyBtn.disabled = false;
      proxyBtn.classList.add('proxy-check-ready');
      proxyBtn.textContent = '代理出口检测';
    } else {
      proxyBtn.disabled = true;
      proxyBtn.classList.add('proxy-check-disabled');
      proxyBtn.textContent = '代理检测';
    }
  }

  async function runLookup(rawInput, { scrollTopOnFinish = false } = {}) {
    const raw = trimQuery(rawInput);
    if (!raw) {
      setError('请输入公网 IPv4、IPv6、域名、ASN（如 AS13335）或代理格式（user:pass@ip:port）');
      input.focus();
      return;
    }

    if (looksLikeAsnQuery(raw)) {
      const asnNum = Number(raw.replace(/^as/i, ''));
      if (!state.quality) {
        await runLookup('1.1.1.1');
      }
      await loadAsnAndRdapFor(asnNum, lookupSeq);
      setActiveTab('sec-asn', { scroll: true });
      toast(`已加载 AS${asnNum} 的 BGP 与 ASN 拓扑图`, { tone: 'good' });
      return;
    }

    const seq = ++lookupSeq;
    const isProxy = looksLikeProxy(raw);
    busy = true;
    setError('');
    shareEl.hidden = true;
    bannerEl.hidden = true;
    searchBtn.disabled = true;
    loadingEl.hidden = false;

    state.rdapIp = null;
    state.asnData = null;
    state.rdapAsn = null;
    state.asnLoading = true;
    state.asnError = '';
    state.useEdgeTrace = false;

    if (isProxy) {
      proxyBtn.disabled = true;
      proxyBtn.className = 'proxy-check-btn proxy-check-loading';
      proxyBtn.textContent = '代理探测中…';
      loadingText.textContent = '正在通过代理隧道探测真实出口 IP，并同步全维拓扑与 AI/平台评估…';
    } else {
      loadingText.textContent = `Loading... 正在并发聚合 ${raw} 的 11+ 风控源、RDAP 注册局与 BGP/ASN 拓扑图`;
    }

    try {
      if (isProxy) {
        const res = await apiPost('/api/quality/proxy', { proxy: raw }, { signal: ctx.signal, timeoutMs: 48_000 });
        if (ctx.signal.aborted || seq !== lookupSeq) return;
        state.quality = res.quality;
        state.mode = 'proxy';
        state.rawProxyInput = raw;
        state.proxyMeta = res.proxy;
        refreshReportDom();
        hydrateSecondaryModules(res.quality, seq);
        proxyBtn.className = 'proxy-check-btn proxy-check-success';
        proxyBtn.disabled = false;
        proxyBtn.textContent = `出口 ${res.quality?.ip || '已检出'}`;
      } else {
        const res = await apiGet(`/api/quality/${encodeURIComponent(raw)}`, { signal: ctx.signal, timeoutMs: 32_000 });
        if (ctx.signal.aborted || seq !== lookupSeq) return;
        state.quality = res.quality;
        state.mode = 'ip';
        state.rawProxyInput = '';
        state.proxyMeta = null;
        refreshReportDom();
        hydrateSecondaryModules(res.quality, seq);
        const histEntry = historyEntryFor(res.quality, 'ip');
        if (histEntry) addHistory(histEntry);
        ctx.syncQueryState?.(raw, '');
        const nextHash = `#/?q=${encodeURIComponent(raw)}`;
        if (location.hash !== nextHash && !ctx.targetSec) {
          history.replaceState(null, '', nextHash);
        }
      }
      if (scrollTopOnFinish) scrollToSection('sec-ip-info');
    } catch (err) {
      if (ctx.signal.aborted || seq !== lookupSeq) return;
      setError(errorMessage(err, '查询失败，请检查输入格式或稍后重试'));
      if (isProxy) {
        proxyBtn.className = 'proxy-check-btn proxy-check-error';
        proxyBtn.textContent = '代理检测失败';
        proxyBtn.disabled = false;
      }
    } finally {
      if (seq === lookupSeq) {
        busy = false;
        searchBtn.disabled = false;
        loadingEl.hidden = true;
        if (!isProxy) updateProxyBtnState();
      }
    }
  }

  async function loadShareSnapshot(shareId) {
    const seq = ++lookupSeq;
    busy = true;
    setError('');
    shareEl.hidden = true;
    loadingEl.hidden = false;
    loadingText.textContent = `正在加载只读打码分享快照 ${shareId}…`;
    try {
      const res = await apiGet(`/api/share/${encodeURIComponent(shareId)}`, { signal: ctx.signal });
      if (ctx.signal.aborted || seq !== lookupSeq) return;
      const q = res.share?.data?.quality;
      if (!q) throw new Error('分享快照内容为空');
      q.masked = true;
      state.quality = q;
      state.mode = 'share';
      state.rawProxyInput = '';
      state.proxyMeta = null;
      ctx.syncQueryState?.('', shareId);
      bannerEl.innerHTML = `
        <span>当前正在查看<b>已自动打码</b>的只读分享快照（ID：<code>${esc(res.share.id)}</code>）</span>
        <a href="#/" class="btn btn-sm">查询新 IP</a>`;
      bannerEl.hidden = false;
      refreshReportDom();
      hydrateSecondaryModules(q, seq);
    } catch (err) {
      if (ctx.signal.aborted) return;
      setError(errorMessage(err, '分享快照不存在或已过期'));
    } finally {
      busy = false;
      loadingEl.hidden = true;
    }
  }

  /* -------------------- 复制 / 截图 / JSON / 分享动作 -------------------- */
  function copySectionContent(secId = state.activeTab || 'all') {
    if (!state.quality) {
      toast('请先完成一次 IP 检测', { tone: 'warn' });
      return;
    }
    const [, num, label] = navMetaFor(secId);
    const text = buildCopyReportText(state, secId);
    const toastMsg = secId === 'all'
      ? '已复制 [00 · 总览] 全部 6 大模块完整报告'
      : `已单独复制 [${num} · ${label}] 模块内容`;
    copyWithToast(text, toastMsg);
  }

  async function triggerReportAction(act, triggerBtn = null) {
    if (!state.quality) {
      toast('请先完成一次 IP 检测', { tone: 'warn' });
      return;
    }
    if (act === 'copy') {
      copySectionContent(state.activeTab || 'all');
      return;
    }
    if (act === 'shot') {
      downloadMaskedScreenshot(state.quality, state);
      return;
    }
    if (act === 'json') {
      const payload = {
        ...buildExport(state.quality, { mode: state.mode }),
        bgpAsn: state.asnData || null,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportFilename(state.quality, state.mode);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      toast('已导出完整 JSON 报告', { tone: 'good' });
      return;
    }
    if (act === 'share') {
      if (state.mode === 'proxy' || state.quality.masked) {
        toast('代理模式或只读快照不支持再次生成分享链接', { tone: 'warn' });
        return;
      }
      const targetQuery = state.quality.query?.raw || state.quality.ip;
      if (!targetQuery) return;
      if (triggerBtn) triggerBtn.disabled = true;
      try {
        const res = await apiPost('/api/quality/share', { query: targetQuery }, { signal: ctx.signal });
        const basePage = `${location.origin}${location.pathname || '/'}`;
        const pageUrl = `${basePage}#/?s=${encodeURIComponent(res.id)}`;
        const jsonUrl = resolveApiUrl(res.jsonUrl).startsWith('http')
          ? resolveApiUrl(res.jsonUrl)
          : `${location.origin}${resolveApiUrl(res.jsonUrl)}`;
        const mdEmbed = `[MeowVPS 全维检测报告 ${maskIpDisplay(state.quality.ip)}](${pageUrl})`;
        shareEl.innerHTML = `
          <div class="hd">
            <div>只读打码分享链接<small>（IP、BGP 前缀与主机名已在服务端不可逆打码）</small></div>
            <button type="button" class="x" aria-label="关闭">×</button>
          </div>
          <div class="share-row"><span>分享页</span><input type="text" readonly value="${esc(pageUrl)}"><button type="button" class="cp">复制</button></div>
          <div class="share-row"><span>JSON</span><input type="text" readonly value="${esc(jsonUrl)}"><button type="button" class="cp">复制</button></div>
          <div class="share-row"><span>文章引用</span><input type="text" readonly value="${esc(mdEmbed)}"><button type="button" class="cp">复制</button></div>`;
        shareEl.hidden = false;
        shareEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        toast('已生成自动打码分享快照', { tone: 'good' });
      } catch (err) {
        toast(errorMessage(err, '生成分享快照失败'), { tone: 'bad' });
      } finally {
        if (triggerBtn) triggerBtn.disabled = false;
      }
    }
  }

  /* -------------------- 事件委托绑定 -------------------- */
  input.addEventListener('input', updateProxyBtnState);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const qVal = input.dataset.rawVal && state.hideIp ? input.dataset.rawVal : input.value;
    runLookup(qVal);
  });

  proxyBtn.addEventListener('click', () => {
    if (looksLikeProxy(trimQuery(input.value))) runLookup(input.value);
  });

  root.querySelector('.qs')?.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const fillBtn = target.closest('[data-fill]');
    if (fillBtn) {
      delete input.dataset.rawVal;
      input.value = fillBtn.getAttribute('data-fill') || '';
      updateProxyBtnState();
      runLookup(input.value);
      return;
    }
    const qBtn = target.closest('[data-query]');
    if (qBtn) {
      const qVal = qBtn.getAttribute('data-query') || '';
      delete input.dataset.rawVal;
      input.value = state.hideIp ? maskIpDisplay(qVal) : qVal;
      if (state.hideIp) input.dataset.rawVal = qVal;
      updateProxyBtnState();
      runLookup(qVal);
    }
  });

  anchorNav.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const secBtn = target.closest('[data-scroll-sec]');
    if (secBtn) {
      const id = secBtn.getAttribute('data-scroll-sec') || 'all';
      setActiveTab(id, { scroll: true });
      return;
    }
    if (target.closest('[data-open-keys]')) {
      openApiKeysModal();
      return;
    }
    if (target.closest('#toggleHideIpBtn')) {
      state.hideIp = !state.hideIp;
      toggleHideIpBtn.classList.toggle('is-on', state.hideIp);
      hideIpLabel.textContent = state.hideIp ? '已隐藏IP' : '隐藏IP';
      if (state.hideIp && input.value && !looksLikeProxy(input.value)) {
        input.dataset.rawVal = input.value;
        input.value = maskIpDisplay(input.value);
      } else if (!state.hideIp && input.dataset.rawVal) {
        input.value = input.dataset.rawVal;
        delete input.dataset.rawVal;
      }
      refreshReportDom();
      return;
    }
    const topAct = target.closest('[data-top-act]');
    if (topAct) {
      triggerReportAction(topAct.getAttribute('data-top-act'), topAct);
    }
  });

  // 官网图标加载降级（捕获阶段监听 img error，先尝试后端 /api/icon 实时拉取官网图标，再回退字母标）
  resultEl.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains('et-ico')) return;
    const dom = img.getAttribute('data-icon-domain') || '';
    if (dom && img.getAttribute('data-tried-api') !== '1') {
      img.setAttribute('data-tried-api', '1');
      img.src = resolveApiUrl(`/api/icon?domain=${encodeURIComponent(dom)}`);
      return;
    }
    img.hidden = true;
    const wrap = img.closest('.et-icon-wrap');
    if (wrap) {
      wrap.classList.add('is-fallback');
      const mark = wrap.querySelector('.et-mark');
      if (mark) mark.hidden = false;
    }
  }, true);

  resultEl.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    if (target.closest('[data-open-keys]')) {
      openApiKeysModal();
      return;
    }

    const secCopy = target.closest('[data-copy-sec]');
    if (secCopy) {
      copySectionContent(secCopy.getAttribute('data-copy-sec') || 'all');
      return;
    }

    const actBtn = target.closest('button[data-act]');
    if (actBtn) {
      triggerReportAction(actBtn.getAttribute('data-act'), actBtn);
      return;
    }

    const asnSwitch = target.closest('[data-asn-switch]');
    if (asnSwitch) {
      const nextAsn = Number(asnSwitch.getAttribute('data-asn-switch'));
      if (Number.isFinite(nextAsn) && nextAsn > 0) {
        loadAsnAndRdapFor(nextAsn, lookupSeq);
        if (state.activeTab !== 'all' && state.activeTab !== 'sec-bgp' && state.activeTab !== 'sec-asn') {
          setActiveTab('sec-asn', { scroll: true });
        }
        toast(`正在切换查看 AS${nextAsn} 的 BGP 与 ASN 拓扑图`, { tone: 'good' });
      }
      return;
    }

    const aiBtn = target.closest('[data-ai-filter]');
    if (aiBtn) {
      state.aiFilter = aiBtn.getAttribute('data-ai-filter') || 'all';
      refreshAiAndPlatformSlots();
      return;
    }

    const platBtn = target.closest('[data-plat-filter]');
    if (platBtn) {
      state.platFilter = platBtn.getAttribute('data-plat-filter') || 'all';
      refreshAiAndPlatformSlots();
      return;
    }

    if (target.closest('[data-probe-edge]')) {
      runServerEdgeTrace();
      return;
    }

    const copyEl = target.closest('[data-copy-text]');
    if (copyEl) {
      copyWithToast(copyEl.getAttribute('data-copy-text') || '', '已复制到剪贴板');
    }
  });

  shareEl.addEventListener('click', async (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    if (target.closest('button.x')) {
      shareEl.hidden = true;
      return;
    }
    const cp = target.closest('button.cp');
    if (!cp) return;
    const inp = cp.parentElement?.querySelector('input');
    if (!inp) return;
    try {
      await navigator.clipboard.writeText(inp.value);
    } catch {
      inp.select();
      document.execCommand('copy');
    }
    cp.textContent = '已复制';
    cp.classList.add('ok');
    setTimeout(() => {
      cp.textContent = '复制';
      cp.classList.remove('ok');
    }, 1500);
  });

  /* -------------------- 初始化启动流程 -------------------- */
  const shareId = ctx.params.get('s') || ctx.params.get('share');
  const initialQuery = ctx.params.get('q') || ctx.params.get('ip') || ctx.params.get('target');

  if (shareId) {
    await loadShareSnapshot(shareId);
  } else if (initialQuery) {
    const dsPromise = detectVisitorDualStack(ctx.signal);
    input.value = initialQuery;
    updateProxyBtnState();
    await runLookup(initialQuery);
    dsPromise.then((ds) => {
      if (ctx.signal.aborted) return;
      state.visitorIpv4 = ds.ipv4;
      state.visitorIpv6 = ds.ipv6;
      renderDualStackBar();
    });
  } else {
    loadingEl.hidden = false;
    loadingText.textContent = '正在自动识别当前网络出口 IP 并生成全维质量与拓扑报告…';
    const ds = await detectVisitorDualStack(ctx.signal);
    if (ctx.signal.aborted) return;
    state.visitorIpv4 = ds.ipv4;
    state.visitorIpv6 = ds.ipv6;
    const autoTarget = ds.primary || '1.1.1.1';
    input.value = autoTarget;
    updateProxyBtnState();
    await runLookup(autoTarget);
  }
}
