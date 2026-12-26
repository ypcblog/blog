// agentblog (www.520blog.top) — IP 质量与多源数据整理工具（原创实现）
// 纯数据整理 / 评分环 / 11 源字段对照 / 分享链接 / 导出辅助。
// 本文件不触碰 DOM，可在 Node 中直接导入做纯函数验证；所有动态文本由视图层 esc() 输出。

import { trimQuery, looksLikeProxy } from './input.js';
import { toneOf } from './format.js';

/* ============================== 数据源 ============================== */

// 11 个数据源（顺序即对照表列顺序）。key: none 无需 Key / optional 可选 Key / required 需配置 Key。
export const QUALITY_SOURCES = [
  { id: 'ipinfo', name: 'ipinfo.io', label: 'ipinfo', site: 'https://ipinfo.io/', role: '地理 · 网络 · 类型', key: 'none' },
  { id: 'ipregistry', name: 'ipregistry', label: 'ipregistry', site: 'https://ipregistry.co/', role: '地理 · 网络 · 风险标签', key: 'none' },
  { id: 'ipapi.is', name: 'ipapi.is', label: 'ipapi.is', site: 'https://ipapi.is/', role: '地理 · 网络 · 风险 · 滥用', key: 'none' },
  { id: 'ip2location', name: 'IP2Location', label: 'IP2Location', site: 'https://www.ip2location.io/', role: '地理 · 网络 · 代理类型', key: 'optional' },
  { id: 'abuseipdb', name: 'AbuseIPDB', label: 'AbuseIPDB', site: 'https://www.abuseipdb.com/', role: '滥用举报', key: 'required' },
  { id: 'ipdata', name: 'ipdata', label: 'ipdata', site: 'https://ipdata.co/', role: '地理 · 网络 · 风险', key: 'required' },
  { id: 'maxmind', name: 'MaxMind', label: 'MaxMind', site: 'https://www.maxmind.com/', role: '地理 · 网络', key: 'required' },
  { id: 'ipqs', name: 'IPQualityScore', label: 'IPQS', site: 'https://www.ipqualityscore.com/', role: '欺诈评分 · 代理', key: 'required' },
  { id: 'scamalytics', name: 'Scamalytics', label: 'Scamalytics', site: 'https://scamalytics.com/', role: '欺诈评分', key: 'required' },
  { id: 'proxycheck', name: 'proxycheck.io', label: 'proxycheck', site: 'https://proxycheck.io/', role: '代理 · VPN 检测', key: 'optional' },
  { id: 'ipgeolocation', name: 'ipgeolocation', label: 'ipgeolocation', site: 'https://ipgeolocation.io/', role: '地理 · 网络', key: 'required' },
];

const SOURCE_INDEX = new Map(QUALITY_SOURCES.map((s, i) => [s.id, i]));
const META_BY_ID = new Map(QUALITY_SOURCES.map((s) => [s.id, s]));

const SOURCE_ALIASES = {
  'ipinfo.io': 'ipinfo',
  ipinfo: 'ipinfo',
  'ipregistry.co': 'ipregistry',
  ipregistry: 'ipregistry',
  'ipapi.is': 'ipapi.is',
  ipapiis: 'ipapi.is',
  'ip2location.io': 'ip2location',
  ip2location: 'ip2location',
  abuseipdb: 'abuseipdb',
  ipdata: 'ipdata',
  maxmind: 'maxmind',
  ipqs: 'ipqs',
  ipqualityscore: 'ipqs',
  scamalytics: 'scamalytics',
  'proxycheck.io': 'proxycheck',
  proxycheck: 'proxycheck',
  'ipgeolocation.io': 'ipgeolocation',
  ipgeolocation: 'ipgeolocation',
};

/** 归一化数据源 id（容忍别名 / 大小写）。 */
export function sourceId(raw) {
  const s = String(raw ?? '').trim().toLowerCase().replace(/\s+/g, '');
  return SOURCE_ALIASES[s] || s;
}

/** 取数据源元信息。 */
export function metaFor(rawId) {
  const id = sourceId(rawId);
  return META_BY_ID.get(id) || { id, name: id || '未知来源', label: id || '未知来源', site: '', role: '', key: 'none' };
}

/* ============================== 风险 / 字段常量 ============================== */

// 8 个风险标记；tone 用于"命中"时的徽标色，risk=false 表示中性环境信息（如移动网络）。
export const FLAG_DEFS = [
  { key: 'proxy', label: '代理', group: 'anonymity', tone: 'bad', risk: true },
  { key: 'vpn', label: 'VPN', group: 'anonymity', tone: 'bad', risk: true },
  { key: 'tor', label: 'Tor 出口', group: 'anonymity', tone: 'bad', risk: true },
  { key: 'relay', label: '中继 / 匿名节点', group: 'anonymity', tone: 'bad', risk: true },
  { key: 'hosting', label: '机房 / 托管', group: 'environment', tone: 'warn', risk: true },
  { key: 'mobile', label: '移动网络', group: 'environment', tone: 'info', risk: false },
  { key: 'crawler', label: '爬虫 / 机器人', group: 'automation', tone: 'bad', risk: true },
  { key: 'abuser', label: '滥用记录', group: 'abuse', tone: 'bad', risk: true },
];

export const RISK_GROUP_LABELS = {
  anonymity: '匿名化',
  environment: '网络环境',
  automation: '自动化',
  abuse: '滥用',
  blacklist: '黑名单',
  other: '其他',
};

// riskVotes 条目 id → flags key 的归并映射（归一化时去掉非字母数字）。
const VOTE_TO_FLAG = {
  proxy: 'proxy',
  vpn: 'vpn',
  tor: 'tor',
  relay: 'relay',
  hosting: 'hosting',
  server: 'hosting',
  datacenter: 'hosting',
  datacentre: 'hosting',
  cloud: 'hosting',
  hostingprovider: 'hosting',
  mobile: 'mobile',
  cellular: 'mobile',
  crawler: 'crawler',
  bot: 'crawler',
  spider: 'crawler',
  abuser: 'abuser',
  abuse: 'abuser',
  abusive: 'abuser',
};

export const IP_TYPE_LABELS = {
  hosting: { label: '机房 / 托管', tone: 'warn' },
  isp: { label: '运营商 / 宽带', tone: 'good' },
  mobile: { label: '移动网络', tone: 'info' },
  residential: { label: '住宅网络', tone: 'good' },
  business: { label: '企业网络', tone: 'good' },
  education: { label: '教育网络', tone: 'good' },
  government: { label: '政府网络', tone: 'good' },
  cdn: { label: 'CDN / 内容分发', tone: 'info' },
  proxy: { label: '代理出口', tone: 'bad' },
  vpn: { label: 'VPN 出口', tone: 'bad' },
  tor: { label: 'Tor 出口', tone: 'bad' },
  search: { label: '搜索引擎爬虫', tone: 'info' },
  unknown: { label: '未知', tone: 'unknown' },
};

export const RISK_LEVEL_META = {
  low: { label: '低风险', tone: 'good' },
  medium: { label: '中等风险', tone: 'warn' },
  high: { label: '高风险', tone: 'bad' },
  unknown: { label: '风险未知', tone: 'unknown' },
};

export const STATUS_LABELS = {
  ok: '正常',
  skipped: '跳过',
  failed: '失败',
  unknown: '未参与',
};

const SCORE_TONES = new Set(['good', 'warn', 'bad', 'unknown']);

// 对照表固定字段；其余紧跟源返回的字段按名称追加。
export const FIELD_DEFS = [
  { key: 'country', label: '国家/地区' },
  { key: 'region', label: '省/州' },
  { key: 'city', label: '城市' },
  { key: 'timezone', label: '时区' },
  { key: 'isp', label: '运营商' },
  { key: 'asn', label: 'ASN' },
  { key: 'org', label: '组织' },
  { key: 'proxy', label: '代理', bool: true },
  { key: 'vpn', label: 'VPN', bool: true },
  { key: 'tor', label: 'Tor', bool: true },
  { key: 'relay', label: '中继', bool: true },
  { key: 'hosting', label: '机房', bool: true },
  { key: 'mobile', label: '移动网络', bool: true },
  { key: 'crawler', label: '爬虫', bool: true },
  { key: 'abuser', label: '滥用', bool: true },
  { key: 'abuse', label: '滥用分' },
  { key: 'fraud', label: '欺诈分' },
];

const FIELD_BY_KEY = new Map(FIELD_DEFS.map((f) => [f.key, f]));

const EXTRA_FIELD_LABELS = {
  countryCode: '国家代码',
  asnName: 'ASN 名称',
  proxyType: '代理类型',
  ipType: 'IP 类型',
  riskLevel: '风险等级',
  isProxy: '代理',
  isVpn: 'VPN',
  isTor: 'Tor',
  isHosting: '机房',
  isMobile: '移动网络',
  isCrawler: '爬虫',
  isAbuser: '滥用',
  isRelay: '中继',
  abuseConfidenceScore: '滥用置信度',
  fraudScore: '欺诈分',
  proxyScore: '代理分',
  company: '公司',
  connectionType: '接入类型',
  usageType: '用途类型',
  ispName: '运营商',
};

const BOOL_TONE = {
  proxy: 'bad',
  vpn: 'bad',
  tor: 'bad',
  relay: 'bad',
  crawler: 'bad',
  abuser: 'bad',
  hosting: 'warn',
  mobile: 'info',
  abuse: 'bad',
  fraud: 'bad',
};

// 疑似整包上游响应，不进入对照表，避免撑爆列宽（仍在"原始数据"折叠里）。
const RAWTYPE_KEYS = new Set(['raw', 'rawData', 'rawResponse', 'response', 'upstream', 'details', 'rawResponseBody']);

const BLACKLIST_NAMES = {
  'spamhaus-zen': 'Spamhaus ZEN',
  'spamhaus-zen-dnsbl': 'Spamhaus ZEN',
  spamhaus: 'Spamhaus',
  spamcop: 'SpamCop',
  s5h: 'S5H',
  'uceprotect-1': 'UCEPROTECT Level 1',
  uceprotect: 'UCEPROTECT',
  'spamhaus-drop': 'Spamhaus DROP',
  'spamhaus-drop-list': 'Spamhaus DROP',
  'firehol-1': 'FireHOL Level 1',
  firehol: 'FireHOL',
  ipsum: 'IPsum',
  stopforumspam: 'StopForumSpam',
};

const STATIC_IDS = new Set(['spamhaus-drop', 'spamhausdrop', 'spamhaus-drop-list', 'firehol-1', 'firehol1', 'firehol', 'ipsum', 'stopforumspam', 'drop']);
const DNSBL_IDS = new Set(['spamhaus-zen', 'spamhauszen', 'spamhaus', 'spamcop', 's5h', 'uceprotect-1', 'uceprotect1', 'uceprotect', 'zen']);

const CONSENSUS_LABELS = {
  anonymity: '匿名化',
  proxy: '代理',
  vpn: 'VPN',
  tor: 'Tor',
  relay: '中继',
  hosting: '机房 / 托管',
  datacenter: '机房 / 托管',
  server: '机房 / 托管',
  mobile: '移动网络',
  crawler: '爬虫',
  abuser: '滥用',
  abuse: '滥用',
  residential: '住宅网络',
  residentialProxy: '住宅代理',
  clean: '纯净',
  risk: '风险',
  fraud: '欺诈',
};

/* ============================== 基础工具 ============================== */

function str(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return '';
}

function obj(v) {
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

/** 宽松数字转换：有限数字或数字字符串，其余返回 null。 */
export function toNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** 宽松三态布尔：true / false / null（未知）。 */
export function normTri(v) {
  if (v === true || v === false) return v;
  if (v === 1 || v === '1') return true;
  if (v === 0 || v === '0') return false;
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase();
    if (['true', 'yes', 'y', 'on', 'detected', 'listed', 'hit', 'positive'].includes(s)) return true;
    if (['false', 'no', 'n', 'off', 'clean', 'not listed', 'negative'].includes(s)) return false;
  }
  return null;
}

function clampScore(n) {
  return Math.max(0, Math.min(100, n));
}

function truncate(text, max = 120) {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, Math.max(0, max - 1))}…` : s;
}

function uniqStrings(list) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(list) ? list : []) {
    const s = str(typeof item === 'object' && item ? item.id ?? item.name ?? item.label ?? '' : item);
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

function normStrArray(v) {
  if (v === null || v === undefined || v === '') return [];
  if (Array.isArray(v)) {
    return uniqStrings(v.map((x) => (x && typeof x === 'object' ? x.id ?? x.name ?? x.label ?? '' : x)));
  }
  if (typeof v === 'string') {
    return uniqStrings(v.split(/[,，、;；\s]+/));
  }
  if (typeof v === 'object') {
    return uniqStrings(Object.values(v));
  }
  return uniqStrings([v]);
}

function humanKey(key) {
  const s = String(key ?? '').replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim();
  return s || String(key ?? '');
}

/* ============================== 代理 / 分享 ============================== */

/** 去掉文本里可能出现的代理凭据（user:pass@），保留协议与主机端口。 */
export function scrubProxyText(text) {
  return String(text ?? '').trim().replace(/^([a-z][a-z0-9+.-]*:\/\/)?[^/@\s]+@/i, '$1');
}

/** 整理代理检测结果（POST /api/quality/proxy 的 proxy 字段）；只保留白名单字段，绝不保留凭据。 */
export function normalizeProxy(raw) {
  const p = obj(raw);
  const displayRaw = scrubProxyText(p.display ?? p.proxy ?? '');
  let type = String(p.type ?? p.protocol ?? '').trim().toLowerCase().replace(/:$/, '');
  let host = String(p.host ?? p.hostname ?? '').trim();
  let port = toNumber(p.port);
  if ((!host || port === null) && displayRaw) {
    const m = displayRaw.match(/^([a-z][a-z0-9+.-]*):\/\/(\[[^\]]+\]|[^:/\s]+):(\d+)\/?$/i);
    if (m) {
      if (!type) type = m[1].toLowerCase();
      if (!host) host = m[2];
      if (port === null) port = Number(m[3]);
    }
  }
  if (!type) {
    const m2 = displayRaw.match(/^([a-z][a-z0-9+.-]*):\/\//i);
    type = m2 ? m2[1].toLowerCase() : 'http';
  }
  const display = displayRaw || (host ? `${type}://${host}${port !== null ? `:${port}` : ''}` : '');
  let target = null;
  if (typeof p.target === 'string' && p.target.trim()) target = { ip: p.target.trim() };
  else if (p.target && typeof p.target === 'object') {
    target = {};
    for (const k of ['ip', 'country', 'countryCode', 'region', 'city', 'isp', 'asn', 'asnName', 'org', 'score', 'scoreLabel']) {
      if (p.target[k] !== undefined && p.target[k] !== null && p.target[k] !== '') target[k] = p.target[k];
    }
  }
  const targetText = target
    ? [target.ip, target.countryCode || target.country, target.isp, target.asn !== undefined ? asnText(target.asn) : ''].filter(Boolean).join(' · ')
    : '';
  return {
    type,
    host,
    port,
    display,
    connectMs: toNumber(p.connectMs ?? p.connect_ms ?? p.connectTime ?? p.connect_time),
    totalMs: toNumber(p.totalMs ?? p.total_ms ?? p.elapsedMs ?? p.elapsed_ms),
    target,
    targetText,
  };
}

export function asnText(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return Number.isFinite(v) ? `AS${Math.trunc(v)}` : '';
  const s = String(v).trim();
  if (!s) return '';
  if (/^\d+$/.test(s)) return `AS${s}`;
  return s.replace(/^as\s*/i, 'AS');
}

/** 生成分享页（#/quality?share=<id>）与 JSON（/api/share/<id>）链接。 */
export function shareLinks(data, { origin, pathname } = {}) {
  const d = data && typeof data === 'object' ? data : {};
  let o = String(origin ?? '');
  let p = String(pathname ?? '');
  if ((!o || !p) && typeof globalThis !== 'undefined' && globalThis.location) {
    try {
      o = o || globalThis.location.origin || '';
      p = p || globalThis.location.pathname || '/';
    } catch { /* ignore */ }
  }
  o = o.replace(/\/+$/, '');
  if (!p) p = '/';
  if (!p.startsWith('/')) p = `/${p}`;
  const id = str(d.id ?? d.shareId ?? d.shareID ?? '');
  const enc = id ? encodeURIComponent(id) : '';
  const hash = enc ? `#/quality?share=${enc}` : '';
  const pageUrl = enc ? `${o}${p}${hash}` : '';
  let jsonPath = '';
  if (d.jsonUrl) {
    const j = String(d.jsonUrl).trim();
    jsonPath = j.startsWith('http') ? j : `/${j.replace(/^\/+/, '')}`;
  } else if (enc) {
    jsonPath = `/api/share/${enc}`;
  }
  const jsonUrl = jsonPath ? (jsonPath.startsWith('http') ? jsonPath : `${o}${jsonPath}`) : '';
  return { id, hash, pageUrl, jsonUrl, jsonPath };
}

/* ============================== 评分环 / 等级 ============================== */

export function defaultScoreLabel(value) {
  const n = toNumber(value);
  if (n === null) return '暂无评分';
  if (n >= 90) return '极佳';
  if (n >= 75) return '良好';
  if (n >= 60) return '一般';
  if (n >= 40) return '偏低';
  return '较差';
}

/** 计算 SVG 评分环的几何参数；score 缺失时返回空环（value=null）。 */
export function scoreRing(score, { radius = 46, stroke = 9 } = {}) {
  const raw = toNumber(score);
  const value = raw === null ? null : Math.round(clampScore(raw));
  const size = radius * 2 + stroke;
  const center = radius + stroke / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = value === null ? 0 : value;
  const offset = circumference * (1 - pct / 100);
  return {
    value,
    pct,
    radius,
    stroke,
    size,
    center,
    circumference: Number(circumference.toFixed(2)),
    offset: Number(offset.toFixed(2)),
    hasRing: value !== null && pct > 0,
  };
}

/** 置信度（0-100 数字或 high/medium/low 文本）→ 展示文本。 */
export function confidenceLabel(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number' && Number.isFinite(v)) return `${Math.round(clampScore(v))}%`;
  if (typeof v === 'boolean') return v ? '是' : '否';
  const s = String(v).trim().toLowerCase();
  const map = {
    high: '高',
    very_high: '极高',
    veryhigh: '极高',
    medium: '中',
    moderate: '中',
    low: '低',
    none: '无',
    unknown: '未知',
    '0': '无',
    '1': '低',
    '2': '中',
    '3': '高',
  };
  return map[s] || String(v);
}

/** 滥用举报摘要文案（数组片段，由视图拼接）。 */
export function abuseSummary(abuse) {
  if (!abuse || typeof abuse !== 'object') return [];
  const parts = [];
  if (abuse.confidence !== null && abuse.confidence !== undefined && abuse.confidence !== '') parts.push(`置信度 ${confidenceLabel(abuse.confidence)}`);
  if (abuse.totalReports !== null && abuse.totalReports !== undefined) parts.push(`举报 ${abuse.totalReports} 次`);
  if (abuse.lastReportedAt) parts.push(`最近 ${abuse.lastReportedAt}`);
  if (abuse.source) parts.push(`来源 ${abuse.source}`);
  return parts;
}

/** 欺诈评分摘要文案。 */
export function fraudSummary(fraud) {
  if (!fraud || typeof fraud !== 'object') return '';
  const parts = [];
  if (fraud.score !== null && fraud.score !== undefined) parts.push(`${fraud.score} / 100`);
  if (fraud.label) parts.push(fraud.label);
  if (fraud.source) parts.push(`来源 ${fraud.source}`);
  return parts.join(' · ');
}

/* ============================== 错误映射 ============================== */

export const ERROR_DEFS = {
  INVALID_INPUT: {
    title: '输入无法识别',
    hint: '支持 IPv4 / IPv6 / 域名，或形如 user:pass@host:port 的代理地址（http / https / socks5://）。',
    retryable: false,
  },
  INVALID_IP: { title: 'IP 地址无效', hint: '请检查 IPv4 / IPv6 的拼写与分段后重试。', retryable: false },
  INVALID_DOMAIN: { title: '域名无效', hint: '请输入形如 example.com 的域名。', retryable: false },
  PRIVATE_IP: { title: '非公网 IP', hint: '该地址属于内网 / 保留 / 回环网段，无法查询外部信誉数据。', retryable: false },
  BLOCKED_DOMAIN: { title: '目标域名不可查询', hint: '域名解析到内网 / 保留地址，为避免滥用已拒绝查询。', retryable: false },
  DOMAIN_RESOLVE_FAILED: { title: '域名解析失败', hint: '未能解析出 A / AAAA 记录；请确认域名拼写，或稍后重试。', retryable: true },
  RATE_LIMITED: { title: '请求过于频繁', hint: '已触发限流，请稍候再试。', retryable: true },
  ALL_SOURCES_FAILED: { title: '所有数据源均不可用', hint: '上游数据源暂时不可达或全部失败；可稍后重试，或检查服务端网络与 Key 配置。', retryable: true },
  NOT_FOUND: { title: '资源不存在', hint: '分享链接可能已过期或被清理；若是接口 404，则后端可能尚未部署该路由。', retryable: false },
  SHARE_NOT_FOUND: { title: '分享不存在', hint: '该分享链接可能已过期、被清理或 id 有误。', retryable: false },
  SHARE_UNAVAILABLE: { title: '分享功能暂不可用', hint: '服务端未启用数据存储，暂时无法生成或读取分享快照；请稍后重试或联系站点管理员。', retryable: false },
  INVALID_PROXY: { title: '代理地址无效', hint: '格式示例：http://user:pass@1.2.3.4:8080、socks5://1.2.3.4:1080，或省略协议的 user:pass@host:port。', retryable: false },
  PROXY_INVALID: { title: '代理地址无效', hint: '格式示例：http://user:pass@1.2.3.4:8080、socks5://1.2.3.4:1080，或省略协议的 user:pass@host:port。', retryable: false },
  PROXY_INPUT: { title: '代理地址无效', hint: '格式示例：http://user:pass@1.2.3.4:8080、socks5://1.2.3.4:1080，或省略协议的 user:pass@host:port。', retryable: false },
  PROXY_UNSUPPORTED: { title: '代理类型不支持', hint: '当前仅支持 http / https / socks5 代理。', retryable: false },
  PROXY_HOST_FORBIDDEN: { title: '代理主机被禁止', hint: '代理主机指向内网 / 保留 / 回环地址，为避免服务端请求伪造（SSRF）已拒绝；请使用公网代理。', retryable: false },
  PROXY_AUTH_FAILED: { title: '代理认证失败', hint: '用户名或密码不正确；请检查凭据后重新输入。', retryable: false },
  PROXY_CONNECT_FAILED: { title: '无法连接代理', hint: '代理主机 / 端口不可达或连接被拒绝；请确认地址、端口与代理是否在线。', retryable: true },
  PROXY_UNREACHABLE: { title: '无法连接代理', hint: '代理主机 / 端口不可达或拒绝连接；请确认地址、端口与代理是否在线、协议是否匹配。', retryable: true },
  PROXY_TLS_FAILED: { title: '代理 TLS 握手失败', hint: 'HTTPS 代理的加密握手失败；请确认协议 / 端口正确，或改用 http / socks5 代理。', retryable: false },
  PROXY_PROTOCOL: { title: '代理协议异常', hint: '代理返回了无法识别的响应（例如端口上并非 HTTP / SOCKS5 代理）；请确认协议、端口与代理软件类型匹配。', retryable: false },
  PROXY_TIMEOUT: { title: '代理连接超时', hint: '代理响应超时；请检查代理可用性或稍后重试。', retryable: true },
  PROXY_BLOCKED: { title: '代理出口被拒绝', hint: '目标拒绝了该代理出口的请求；可更换代理后重试。', retryable: true },
  PROXY_TARGET_FAILED: { title: '经代理查询失败', hint: '代理已连通，但未能通过它完成出口查询；可更换代理或稍后重试。', retryable: true },
  NETWORK_ERROR: { title: '无法连接服务', hint: '请检查网络连接，或确认 IP 质量台服务已启动。', retryable: true },
  TIMEOUT: { title: '请求超时', hint: '查询耗时超过限制，请稍后重试。', retryable: true },
  HTTP_ERROR: { title: '服务返回异常', hint: '服务端返回了非成功状态；请稍后重试。', retryable: true },
  API_ERROR: { title: '请求失败', hint: '请稍后重试。', retryable: true },
};

/** 把 ApiError / 未知异常映射成稳定的展示结构。 */
export function errorInfo(err) {
  const e = err && typeof err === 'object' ? err : {};
  const status = toNumber(e.status ?? e.error?.status) ?? 0;
  let code = String(e.code ?? e.error?.code ?? '').trim().toUpperCase();
  if (!code && status === 429) code = 'RATE_LIMITED';
  if (!code && status === 404) code = 'NOT_FOUND';
  const rawMsg = String(e.message ?? e.error?.message ?? '').trim();
  const name = String(e.name ?? '');
  // 空响应体的 404（路由尚未挂载）统一按“资源/接口不存在”展示，避免被当成可重试的 HTTP_ERROR。
  if (status === 404 && (code === '' || code === 'HTTP_ERROR')) code = 'NOT_FOUND';
  const retryAfter = toNumber(e.retryAfter ?? e.details?.retryAfter ?? e.error?.details?.retryAfter);
  let def = ERROR_DEFS[code] || null;
  let title = '';
  let hint = '';
  let retryable = false;
  if (def) {
    title = def.title;
    hint = def.hint;
    retryable = def.retryable;
  } else if (code.startsWith('PROXY_')) {
    title = '代理检测失败';
    hint = '请检查代理地址、凭据与可用性后重试。';
    retryable = true;
  } else if (name === 'TimeoutError' || code === 'TIMEOUT') {
    title = '请求超时';
    hint = '查询耗时超过限制，请稍后重试。';
    retryable = true;
  } else if (name === 'TypeError' || /failed to fetch|networkerror|network error|load failed/i.test(rawMsg)) {
    title = '无法连接服务';
    hint = '请确认网络连通且 IP 质量台服务正在运行，然后重试。';
    retryable = true;
  } else if (status === 429) {
    title = '请求过于频繁';
    hint = '已触发限流，请稍候再试。';
    retryable = true;
  } else if (status >= 500) {
    title = '服务暂时不可用';
    hint = '服务端内部错误；请稍后重试。';
    retryable = true;
  } else if (status === 404) {
    title = '接口或资源不存在';
    hint = '分享链接可能已过期；若为接口 404，则后端可能尚未部署该路由。';
    retryable = false;
  } else if (code === 'HTTP_ERROR') {
    title = '服务返回异常';
    hint = '服务端返回了非成功状态；请稍后重试。';
    retryable = status === 0 || status >= 500;
  } else {
    title = '查询失败';
    hint = '请稍后重试；若持续失败，请查看下方错误信息。';
    retryable = status === 0 || status >= 500;
  }
  let message = rawMsg || title;
  if (code === 'RATE_LIMITED' && retryAfter && !/秒/.test(message)) {
    message = `${message}（约 ${retryAfter} 秒后可重试）`;
  }
  return { code: code || 'ERROR', title, message, hint, retryable, retryAfter, status };
}

/* ============================== 输入识别 ============================== */

/** 把输入分为空 / 代理 / 普通查询（IP 或域名）。 */
export function classifyInput(raw) {
  const value = trimQuery(raw);
  if (!value) return { kind: 'empty', value: '' };
  if (looksLikeProxy(value)) return { kind: 'proxy', value };
  return { kind: 'query', value };
}

/* ============================== 各字段归一化 ============================== */

function normalizeScore(q) {
  const raw = q.score;
  let value = null;
  let label = '';
  let tone = '';
  if (raw && typeof raw === 'object') {
    value = toNumber(raw.value ?? raw.score ?? raw.total ?? raw.points);
    label = str(raw.label ?? raw.level ?? raw.text ?? raw.grade ?? '');
    tone = str(raw.tone ?? '').toLowerCase();
  } else if (raw !== null && raw !== undefined && raw !== '') {
    value = toNumber(raw);
  }
  if (value === null && q.purity && typeof q.purity === 'object' && !Array.isArray(q.purity)) {
    const pv = toNumber(q.purity.score ?? q.purity.value ?? q.purity.total);
    if (pv !== null) {
      value = pv;
      if (!label) label = str(q.purity.label ?? '');
      if (!tone) tone = str(q.purity.tone ?? '').toLowerCase();
    }
  }
  if (value === null && q.cleanScore !== undefined) value = toNumber(q.cleanScore);
  if (value !== null) value = Math.round(clampScore(value));
  if (!SCORE_TONES.has(tone)) tone = value === null ? 'unknown' : toneOf(value);
  if (!label) label = value === null ? '暂无评分' : defaultScoreLabel(value);
  return { value, label, tone, raw: raw ?? null };
}

function normalizePurity(raw) {
  const out = { bars: [], deductions: [], notes: [], confidence: null, raw: raw ?? null };
  if (raw === null || raw === undefined) return out;
  const pushBars = (list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (item === null || item === undefined) continue;
      if (typeof item === 'number' || typeof item === 'string') {
        const n = toNumber(item);
        out.bars.push({ label: '', value: n === null ? null : Math.round(clampScore(n)) });
      } else if (typeof item === 'object') {
        const value = toNumber(item.value ?? item.score ?? item.pct ?? item.points);
        const label = str(item.label ?? item.name ?? item.key ?? item.title ?? '');
        if (value === null && !label) continue;
        out.bars.push({ label, value: value === null ? null : Math.round(clampScore(value)) });
      }
    }
  };
  if (Array.isArray(raw)) {
    pushBars(raw);
    return out;
  }
  if (typeof raw !== 'object') {
    const n = toNumber(raw);
    if (n !== null) out.bars.push({ label: '综合', value: Math.round(clampScore(n)) });
    return out;
  }
  pushBars(raw.bars ?? raw.factors ?? raw.dimensions ?? raw.items ?? raw.details);
  const ded = raw.deductions ?? raw.penalties;
  if (Array.isArray(ded)) {
    for (const d of ded) {
      if (d === null || d === undefined) continue;
      if (typeof d === 'number' || typeof d === 'string') {
        const value = toNumber(d);
        out.deductions.push({ label: '扣分项', value, detail: '' });
        continue;
      }
      if (typeof d !== 'object') continue;
      const value = toNumber(d.value ?? d.points ?? d.deduction ?? d.score ?? d.penalty ?? d.delta);
      const label = str(d.label ?? d.name ?? d.reason ?? d.key ?? '');
      const detail = str(d.detail ?? d.desc ?? d.description ?? d.note ?? '');
      if (value === null && !label && !detail) continue;
      out.deductions.push({ label: label || '扣分项', value, detail });
    }
  }
  const notesRaw = raw.notes ?? raw.reasons ?? raw.note;
  if (notesRaw !== null && notesRaw !== undefined) {
    if (Array.isArray(notesRaw)) {
      out.notes = notesRaw
        .map((x) => (typeof x === 'string' ? x.trim() : str(x?.label ?? x?.text ?? x?.message ?? x?.reason ?? '')))
        .filter(Boolean);
    } else {
      const n = str(notesRaw);
      if (n) out.notes = [n];
    }
  }
  out.confidence = raw.confidence ?? null;
  if (!out.bars.length && !out.deductions.length && !out.notes.length) {
    // 容错：{ 维度: 分值 } 形式的纯数值映射（跳过已知元字段）。
    const skip = new Set(['score', 'label', 'tone', 'confidence', 'deductions', 'penalties', 'notes', 'reasons', 'note', 'raw', 'available', 'bars', 'factors', 'dimensions', 'items', 'details']);
    for (const [k, v] of Object.entries(raw)) {
      if (skip.has(k)) continue;
      const n = toNumber(v);
      if (n !== null && n >= 0 && n <= 100) out.bars.push({ label: humanKey(k), value: Math.round(n) });
    }
  }
  return out;
}

function normalizeRiskLevel(raw) {
  if (raw === null || raw === undefined || raw === '') return { level: 'unknown', label: '风险未知', tone: 'unknown', available: false };
  let level = '';
  let label = '';
  let tone = '';
  const fromObj = raw && typeof raw === 'object' && !Array.isArray(raw);
  if (fromObj) {
    level = String(raw.level ?? raw.value ?? raw.risk ?? raw.grade ?? '').trim().toLowerCase();
    label = str(raw.label ?? raw.text ?? raw.name ?? '');
    tone = str(raw.tone ?? '').toLowerCase();
  } else if (typeof raw === 'string') {
    level = raw.trim().toLowerCase();
  }
  const ALIAS = {
    low: 'low',
    safe: 'low',
    clean: 'low',
    none: 'low',
    minimal: 'low',
    medium: 'medium',
    moderate: 'medium',
    mid: 'medium',
    high: 'high',
    critical: 'high',
    severe: 'high',
    very_high: 'high',
    veryhigh: 'high',
    unknown: 'unknown',
  };
  const key = ALIAS[level] || '';
  const meta = key ? RISK_LEVEL_META[key] : null;
  if (!meta) {
    return {
      level: 'unknown',
      label: label || (typeof raw === 'string' ? raw : '风险未知'),
      tone: SCORE_TONES.has(tone) ? tone : 'unknown',
      available: fromObj,
    };
  }
  return {
    level: key,
    label: label || meta.label,
    tone: SCORE_TONES.has(tone) ? tone : meta.tone,
    available: true,
  };
}

function normalizeIpType(raw) {
  let value = '';
  let label = '';
  let confidence = null;
  let sources = [];
  let tone = '';
  let note = '';
  if (typeof raw === 'string') {
    value = raw.trim().toLowerCase();
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    value = String(raw.value ?? raw.type ?? raw.id ?? raw.code ?? '').trim().toLowerCase();
    label = str(raw.label ?? raw.name ?? raw.title ?? '');
    confidence = raw.confidence ?? raw.score ?? null;
    sources = normStrArray(raw.sources ?? raw.by ?? raw.source);
    tone = str(raw.tone ?? '').toLowerCase();
    note = str(raw.note ?? raw.detail ?? '');
  }
  const known = IP_TYPE_LABELS[value] || null;
  const finalLabel = label || known?.label || (value && value !== 'unknown' ? value : '未知');
  const finalTone = SCORE_TONES.has(tone) ? tone : known?.tone || (value && value !== 'unknown' ? 'info' : 'unknown');
  return { value: value || 'unknown', label: finalLabel, tone: finalTone, confidence, sources, note };
}

function normalizeProxyVerdict(raw) {
  if (typeof raw === 'boolean') return { detected: raw, type: '', sources: [] };
  if (typeof raw === 'string') return { detected: normTri(raw), type: raw, sources: [] };
  if (!raw || typeof raw !== 'object') return { detected: null, type: '', sources: [] };
  return {
    detected: normTri(raw.detected ?? raw.isProxy ?? raw.proxy ?? raw.proxyDetected),
    type: str(raw.type ?? raw.proxyType ?? ''),
    sources: normStrArray(raw.sources ?? raw.by ?? raw.providers ?? raw.source),
  };
}

function normalizeRiskVotes(raw) {
  const groups = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { raw: raw ?? null, groups, all: [] };
  for (const [gk, gv] of Object.entries(raw)) {
    if (gk === 'raw' || gk === 'total' || gk === 'available' || gk === 'sources') continue;
    let entries = [];
    if (Array.isArray(gv)) entries = gv;
    else if (gv && typeof gv === 'object') {
      entries = Object.entries(gv).map(([k, v]) => (v && typeof v === 'object' ? { id: k, ...v } : { id: k, detected: v }));
    } else continue;
    const items = [];
    for (const entry of entries) {
      if (typeof entry === 'string') {
        const id = entry.trim();
        if (!id) continue;
        items.push({ id, label: humanKey(id), detected: true, sources: [], total: null });
        continue;
      }
      if (!entry || typeof entry !== 'object') continue;
      const id = str(entry.id ?? entry.key ?? entry.type ?? entry.name ?? '');
      const label = str(entry.label ?? entry.name ?? '');
      if (!id && !label) continue;
      const detectedRaw = normTri(entry.detected ?? entry.value ?? entry.present ?? entry.hit);
      const sources = normStrArray(entry.sources ?? entry.by ?? entry.providers ?? entry.source ?? entry.sites);
      const total = toNumber(entry.total ?? entry.count ?? entry.of ?? entry.votes);
      items.push({
        id: id || label,
        label: label || humanKey(id),
        detected: detectedRaw === null ? true : detectedRaw,
        sources,
        total,
      });
    }
    if (items.length) groups.push({ key: gk, label: RISK_GROUP_LABELS[gk] || humanKey(gk), items });
  }
  const all = [];
  for (const g of groups) {
    for (const it of g.items) all.push({ ...it, group: g.key, groupLabel: g.label });
  }
  return { raw, groups, all };
}

function blacklistGroup(id, source, forced) {
  if (forced === 'dnsbl' || forced === 'static') return forced;
  const src = String(source || '').toLowerCase();
  if (src.includes('dnsbl') || src.includes('dns')) return 'dnsbl';
  if (src.includes('static')) return 'static';
  const k = String(id || '').toLowerCase();
  if (STATIC_IDS.has(k) || k.startsWith('spamhaus-drop') || k.startsWith('firehol')) return 'static';
  if (DNSBL_IDS.has(k) || k.startsWith('spamhaus-zen') || k.startsWith('uceprotect')) return 'dnsbl';
  return 'static';
}

function normalizeBlacklistEntry(entry, forcedGroup) {
  if (entry === null || entry === undefined) return null;
  if (typeof entry === 'string') {
    const id = entry.trim().toLowerCase();
    if (!id) return null;
    return { id, name: BLACKLIST_NAMES[id] || id, group: blacklistGroup(id, '', forcedGroup), listed: null, status: 'unknown', detail: '', codes: [], source: '', zone: '', listedBy: [] };
  }
  if (typeof entry !== 'object') return null;
  const rawId = str(entry.id ?? entry.key ?? entry.zone ?? entry.name ?? entry.host ?? '');
  const id = rawId.toLowerCase().replace(/\s+/g, '-');
  const name = str(entry.name ?? entry.label ?? entry.title ?? '');
  if (!id && !name) return null;
  const finalId = id || name.toLowerCase().replace(/\s+/g, '-');
  const explicitGroup = forcedGroup || (entry.group === 'dnsbl' || entry.group === 'static' ? entry.group : null);
  const statusRaw = str(entry.status ?? entry.state ?? '').toLowerCase();
  let listed = typeof entry.listed === 'boolean' ? entry.listed : null;
  if (listed === null) listed = normTri(entry.listed ?? entry.detected ?? entry.hit);
  if (listed === null) {
    if (['listed', 'hit', 'blocked', 'blacklisted', 'yes', 'true', 'bad', 'found', 'positive'].includes(statusRaw)) listed = true;
    else if (['clean', 'ok', 'not-listed', 'not_listed', 'unlisted', 'pass', 'good', 'no', 'false', 'negative'].includes(statusRaw)) listed = false;
  }
  let codes = [];
  if (Array.isArray(entry.codes)) codes = entry.codes.map(String);
  else if (Array.isArray(entry.returnCodes)) codes = entry.returnCodes.map(String);
  else if (entry.code !== undefined && entry.code !== null && entry.code !== '') codes = [String(entry.code)];
  else if (entry.returnCode !== undefined && entry.returnCode !== null) codes = [String(entry.returnCode)];
  const source = str(entry.source ?? entry.list ?? entry.provider ?? '').toLowerCase();
  let detail = str(entry.detail ?? entry.reason ?? entry.error ?? entry.message ?? '');
  if (!detail && codes.length) detail = `返回码 ${codes.join(', ')}`;
  if (!detail && listed === null && statusRaw) detail = statusRaw;
  return {
    id: finalId,
    name: name || BLACKLIST_NAMES[finalId] || finalId,
    group: blacklistGroup(finalId, source || str(entry.group ?? ''), explicitGroup),
    listed,
    status: listed === true ? 'listed' : listed === false ? 'clean' : 'unknown',
    detail,
    codes,
    source,
    zone: str(entry.zone ?? ''),
    listedBy: normStrArray(entry.listedBy ?? entry.sources ?? entry.by ?? null),
  };
}

/** 归并 blacklists 与 risk.dnsbl，并分组为 dnsbl / static。 */
export function buildBlacklists(primary, dnsblList) {
  const map = new Map();
  const add = (entry, forcedGroup) => {
    const n = normalizeBlacklistEntry(entry, forcedGroup);
    if (!n) return;
    if (!map.has(n.id)) {
      map.set(n.id, n);
      return;
    }
    const prev = map.get(n.id);
    map.set(n.id, {
      ...prev,
      ...n,
      listed: n.listed !== null ? n.listed : prev.listed,
      status: n.listed !== null ? n.status : prev.status,
      detail: n.detail || prev.detail,
      source: n.source || prev.source,
      codes: n.codes.length ? n.codes : prev.codes,
      listedBy: uniqStrings([...(prev.listedBy || []), ...(n.listedBy || [])]),
    });
  };
  for (const e of Array.isArray(primary) ? primary : []) add(e, null);
  for (const e of Array.isArray(dnsblList) ? dnsblList : []) add(e, 'dnsbl');
  const all = [...map.values()];
  return {
    all,
    dnsbl: all.filter((e) => e.group === 'dnsbl'),
    static: all.filter((e) => e.group === 'static'),
    other: all.filter((e) => e.group !== 'dnsbl' && e.group !== 'static'),
    listed: all.filter((e) => e.listed === true),
    unknown: all.filter((e) => e.listed === null),
    clean: all.filter((e) => e.listed === false),
  };
}

function normalizeAbuse(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return { confidence: raw, totalReports: null, lastReportedAt: null, source: '', raw };
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  const keys = ['confidence', 'totalReports', 'lastReportedAt', 'source', 'score', 'reports', 'lastReported'];
  if (!keys.some((k) => raw[k] !== undefined && raw[k] !== null)) return null;
  return {
    confidence: raw.confidence ?? raw.score ?? null,
    totalReports: toNumber(raw.totalReports ?? raw.reports ?? raw.reportCount),
    lastReportedAt: raw.lastReportedAt ?? raw.lastReported ?? raw.lastReport ?? null,
    source: str(raw.source ?? raw.provider ?? ''),
    raw,
  };
}

function normalizeFraud(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return { score: raw, label: '', source: '', raw };
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  const score = toNumber(raw.score ?? raw.value ?? raw.fraudScore ?? raw.risk ?? raw.probability);
  const label = str(raw.label ?? raw.level ?? raw.verdict ?? '');
  if (score === null && !label) return null;
  return { score, label, source: str(raw.source ?? raw.provider ?? ''), raw };
}

function normalizeProvider(p) {
  if (!p || typeof p !== 'object') return null;
  const id = sourceId(p.id ?? p.provider ?? p.source ?? p.name ?? '');
  if (!id) return null;
  const meta = metaFor(id);
  const error = str(p.error ?? p.reason ?? p.message ?? '');
  let skipped = p.skipped === true || /skipped/i.test(str(p.status ?? ''));
  if (!skipped && error && /未配置|未设置|not configured|not configured|missing key|no key|no api key|skipped|未提供 key/i.test(error)) skipped = true;
  const fields = p.fields && typeof p.fields === 'object' && !Array.isArray(p.fields) ? p.fields : null;
  let ok = typeof p.ok === 'boolean' ? p.ok : null;
  if (skipped) ok = false;
  else if (fields && Object.keys(fields).length) ok = true;
  else if (ok === null) ok = false;
  return {
    id,
    name: str(p.name ?? meta.name ?? id),
    label: str(p.label ?? meta.label ?? id),
    role: meta.role || '',
    ok: ok === true,
    skipped,
    ms: toNumber(p.ms ?? p.elapsedMs ?? p.durationMs),
    error,
    fields,
  };
}

function normalizeRawSources(list) {
  const out = [];
  for (const s of Array.isArray(list) ? list : []) {
    if (!s || typeof s !== 'object') continue;
    const id = sourceId(s.id ?? s.provider ?? s.name ?? s.source ?? '');
    if (!id) continue;
    const meta = metaFor(id);
    const error = str(s.error ?? s.reason ?? s.detail ?? s.message ?? '');
    let status = str(s.status ?? '').toLowerCase();
    let skipped = s.skipped === true || status === 'skipped';
    if (!skipped && /未配置|未设置|not configured|missing key|no key|no api key|skipped/i.test(error)) skipped = true;
    let ok = typeof s.ok === 'boolean' ? s.ok : null;
    if (skipped) {
      status = 'skipped';
      ok = false;
    } else if (status === 'ok' || status === 'success') {
      status = 'ok';
      ok = true;
    } else if (status === 'failed' || status === 'fail' || status === 'error') {
      status = 'failed';
      ok = false;
    } else if (ok === true) {
      status = 'ok';
    } else if (ok === false) {
      status = 'failed';
    } else {
      status = 'unknown';
    }
    out.push({
      id,
      name: str(s.name ?? meta.name ?? id),
      label: str(s.label ?? meta.label ?? id),
      role: meta.role || '',
      key: meta.key || 'none',
      status,
      ok: ok === true,
      skipped,
      ms: toNumber(s.ms ?? s.elapsedMs ?? s.durationMs),
      error: error || (skipped ? '未配置 Key / 已跳过' : ''),
    });
  }
  return out;
}

/* ============================== 数据源状态 / 对照表 ============================== */

/** 11 源状态列表（始终按 QUALITY_SOURCES 顺序输出全部 11 项）。 */
export function buildSourceList(n) {
  const map = new Map();
  const seed = (rawId) => {
    const id = sourceId(rawId) || 'unknown';
    if (!map.has(id)) {
      const meta = metaFor(id);
      map.set(id, {
        id,
        name: meta.name || id,
        label: meta.label || id,
        role: meta.role || '',
        key: meta.key || 'none',
        status: 'unknown',
        ok: false,
        skipped: false,
        ms: null,
        error: '',
      });
    }
    return map.get(id);
  };
  for (const meta of QUALITY_SOURCES) seed(meta.id);
  const srcInput = Array.isArray(n.rawSources) ? n.rawSources : Array.isArray(n.sources) ? n.sources : [];
  const providers = Array.isArray(n.rawProviders) ? n.rawProviders : [];
  const states = [];
  for (const s of normalizeRawSources(srcInput)) {
    const e = seed(s.id);
    if (s.name) e.name = s.name;
    if (s.label) e.label = s.label;
    if (s.ms !== null) e.ms = s.ms;
    if (s.error) e.error = s.error;
    states.push({ e, status: s.status });
  }
  for (const p of providers) {
    if (!p || !p.id) continue;
    const e = seed(p.id);
    if (p.name) e.name = p.name;
    if (p.label) e.label = p.label;
    if (p.ms !== null && p.ms !== undefined) e.ms = p.ms;
    if (p.error) e.error = p.error;
    const status = p.skipped ? 'skipped' : p.ok ? 'ok' : 'failed';
    states.push({ e, status });
  }
  // 合并优先级：skipped > ok > failed > unknown（跳过表示该源未参与，信息量最大）。
  const rank = { unknown: 0, failed: 1, ok: 2, skipped: 3 };
  for (const { e, status } of states) {
    if ((rank[status] ?? 0) > (rank[e.status] ?? 0)) {
      e.status = status;
      e.ok = status === 'ok';
      e.skipped = status === 'skipped';
    }
    if (status === 'skipped') {
      e.status = 'skipped';
      e.ok = false;
      e.skipped = true;
    }
  }
  const orderOf = (id) => {
    const i = SOURCE_INDEX.get(id);
    return i === undefined ? 900 : i;
  };
  return [...map.values()]
    .sort((a, b) => orderOf(a.id) - orderOf(b.id) || a.id.localeCompare(b.id))
    .map((e) => {
      if (e.status === 'skipped' && !e.error) e.error = '未配置 Key / 已跳过';
      return e;
    });
}

/** 11 源状态表行（对照表不可用时的降级展示也复用它）。 */
export function buildStatusRows(n) {
  return (Array.isArray(n.sources) ? n.sources : buildSourceList(n)).map((s) => {
    const meta = metaFor(s.id);
    const tone = s.status === 'ok' ? 'good' : s.status === 'failed' ? 'bad' : 'unknown';
    return {
      id: s.id,
      name: s.name || meta.name || s.id,
      role: s.role || meta.role || '',
      status: s.status,
      statusLabel: STATUS_LABELS[s.status] || STATUS_LABELS.unknown,
      tone,
      ms: s.ms ?? null,
      error: s.error || '',
      key: s.key || meta.key || 'none',
    };
  });
}

const EXTRA_KEY_SKIP = new Set(['id', 'provider', 'source', 'name', 'ok', 'skipped', 'ms', 'error', 'fields', 'status', 'reason']);

function formatCell(key, value) {
  if (value === null || value === undefined || value === '') return { text: '—', empty: true, tone: '' };
  if (typeof value === 'boolean') {
    const tone = value ? BOOL_TONE[key] || 'warn' : '';
    return { text: value ? '是' : '否', empty: false, tone };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { text: '—', empty: true, tone: '' };
    return { text: key === 'asn' ? asnText(value) : String(value), empty: false, tone: '' };
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((v) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)))
      .filter(Boolean);
    if (!parts.length) return { text: '—', empty: true, tone: '' };
    return { text: truncate(parts.join('、'), 120), empty: false, tone: '' };
  }
  if (typeof value === 'object') {
    try {
      const s = JSON.stringify(value);
      if (!s || s === '{}') return { text: '—', empty: true, tone: '' };
      return { text: truncate(s, 120), empty: false, tone: '' };
    } catch {
      return { text: '[对象]', empty: false, tone: '' };
    }
  }
  let text = String(value).trim();
  if (!text) return { text: '—', empty: true, tone: '' };
  if (key === 'asn') text = text.replace(/^as\s*/i, 'AS');
  else if (key === 'countryCode') text = text.toUpperCase();
  else if (key === 'proxy' || key === 'vpn' || key === 'tor' || key === 'relay' || key === 'hosting' || key === 'mobile' || key === 'crawler' || key === 'abuser') {
    const t = normTri(text);
    if (t !== null) return { text: t ? '是' : '否', empty: false, tone: t ? BOOL_TONE[key] || 'warn' : '' };
  }
  return { text: truncate(text, 140), empty: false, tone: '' };
}

/**
 * 构建 11 源 × 字段 对照矩阵。
 * - columns：有字段返回且非 skipped 的源（按 QUALITY_SOURCES 顺序）；
 * - rows：固定字段 + 源返回的额外字段（剔除整包 raw 类字段、全空行）；
 * - skipped / failed：来自 sources 状态（无 sources 时从 rawProviders 推断）。
 */
export function buildMatrix(n) {
  const providers = Array.isArray(n.rawProviders) ? n.rawProviders : [];
  const srcList = Array.isArray(n.sources) && n.sources.length ? n.sources : buildSourceList(n);
  const skippedIds = new Set(srcList.filter((s) => s.status === 'skipped' || s.skipped).map((s) => s.id));
  const skipped = srcList
    .filter((s) => s.status === 'skipped' || s.skipped)
    .map((s) => ({ id: s.id, name: s.name || metaFor(s.id).name, reason: s.error || '未配置 Key / 已跳过' }));
  const failed = srcList
    .filter((s) => s.status === 'failed')
    .map((s) => ({ id: s.id, name: s.name || metaFor(s.id).name, error: s.error || '请求失败' }));
  const unknown = srcList
    .filter((s) => s.status === 'unknown')
    .map((s) => ({ id: s.id, name: s.name || metaFor(s.id).name }));

  const byId = new Map();
  for (const p of providers) {
    if (!p || !p.id || p.skipped || skippedIds.has(p.id)) continue;
    if (!p.fields || typeof p.fields !== 'object') continue;
    const clean = {};
    for (const [k, v] of Object.entries(p.fields)) {
      if (RAWTYPE_KEYS.has(k) || EXTRA_KEY_SKIP.has(k)) continue;
      clean[k] = v;
    }
    if (!Object.keys(clean).length) continue;
    const prev = byId.get(p.id);
    if (prev) byId.set(p.id, { ...prev, ...p, fields: { ...prev.fields, ...clean }, ms: p.ms ?? prev.ms });
    else byId.set(p.id, { ...p, fields: clean });
  }
  const orderOf = (id) => {
    const i = SOURCE_INDEX.get(id);
    return i === undefined ? 900 : i;
  };
  const columns = [...byId.values()]
    .sort((a, b) => orderOf(a.id) - orderOf(b.id) || String(a.id).localeCompare(String(b.id)))
    .map((p) => {
      const meta = metaFor(p.id);
      return {
        id: p.id,
        name: p.name || meta.name || p.id,
        label: p.label || meta.label || p.id,
        role: p.role || meta.role || '',
        ms: p.ms ?? null,
        error: p.error || '',
        fields: p.fields,
      };
    });

  const keys = [];
  for (const def of FIELD_DEFS) keys.push(def.key);
  for (const col of columns) {
    for (const k of Object.keys(col.fields)) {
      if (!keys.includes(k)) keys.push(k);
    }
  }
  const rows = [];
  for (const key of keys) {
    if (RAWTYPE_KEYS.has(key)) continue;
    const def = FIELD_BY_KEY.get(key) || null;
    const label = def?.label || EXTRA_FIELD_LABELS[key] || humanKey(key);
    const cells = columns.map((col) => formatCell(key, col.fields[key]));
    if (!cells.some((c) => !c.empty)) continue;
    rows.push({ key, label, cells });
  }
  return {
    available: columns.length > 0 && rows.length > 0,
    columns,
    rows,
    skipped,
    failed,
    unknown,
    sourceCount: columns.length,
    totalSources: QUALITY_SOURCES.length,
  };
}

/* ============================== 风险项 / 多源共识 ============================== */

/** 由 flags / flagSources / riskVotes / blacklists 生成风险项（含未命中与未知）。 */
export function buildRiskItems(n) {
  const flags = n.flags || {};
  const flagSources = n.flagSources || {};
  const voteAll = n.riskVotes?.all || [];
  const voteByFlag = new Map();
  const handled = new Set();
  for (const v of voteAll) {
    const fk = VOTE_TO_FLAG[String(v.id || '').toLowerCase().replace(/[^a-z0-9]/g, '')];
    if (!fk) continue;
    if (!voteByFlag.has(fk)) voteByFlag.set(fk, v);
  }
  const items = [];
  for (const def of FLAG_DEFS) {
    const vote = voteByFlag.get(def.key) || null;
    if (vote) handled.add(vote);
    let detected = flags[def.key] ?? null;
    if (detected === null && vote && vote.detected === true) detected = true;
    const sources = uniqStrings([...(flagSources[def.key] || []), ...(vote?.sources || [])]);
    items.push({
      key: def.key,
      label: def.label,
      group: def.group,
      groupLabel: RISK_GROUP_LABELS[def.group] || '其他',
      detected,
      sources,
      total: vote?.total ?? null,
      tone: def.tone,
      risk: def.risk,
      detail: '',
    });
  }
  for (const v of voteAll) {
    if (handled.has(v)) continue;
    if (v.detected !== true) continue;
    items.push({
      key: `vote:${v.id}`,
      label: v.label || v.id,
      group: v.group || 'other',
      groupLabel: v.groupLabel || RISK_GROUP_LABELS.other,
      detected: true,
      sources: v.sources || [],
      total: v.total ?? null,
      tone: 'warn',
      risk: true,
      detail: '多源风险投票',
    });
  }
  for (const b of n.blacklists?.all || []) {
    if (b.listed !== true) continue;
    items.push({
      key: `blacklist:${b.id}`,
      label: b.name ? `黑名单命中 · ${b.name}` : '黑名单命中',
      group: 'blacklist',
      groupLabel: RISK_GROUP_LABELS.blacklist,
      detected: true,
      sources: b.source ? [b.source] : b.listedBy || [],
      total: null,
      tone: 'bad',
      risk: true,
      detail: b.detail || '',
    });
  }
  const toneRank = { bad: 0, warn: 1, info: 2 };
  const groupRank = { blacklist: 0, anonymity: 1, environment: 2, automation: 3, abuse: 4, other: 5 };
  const detected = items
    .filter((i) => i.detected === true)
    .sort((a, b) => (toneRank[a.tone] ?? 3) - (toneRank[b.tone] ?? 3) || (groupRank[a.group] ?? 9) - (groupRank[b.group] ?? 9));
  const undetected = items.filter((i) => i.detected === false);
  const unknown = items.filter((i) => i.detected === null);
  return { items, detected, undetected, unknown };
}

/** 多源共识（consensus）容错整理。 */
export function buildConsensus(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { items: [] };
  const items = [];
  for (const [k, v] of Object.entries(raw)) {
    if (['total', 'available', 'sources', 'raw'].includes(k)) continue;
    let detected = null;
    let sources = [];
    let agree = null;
    let total = null;
    let label = '';
    if (typeof v === 'boolean') detected = v;
    else if (typeof v === 'number') {
      agree = v;
    } else if (typeof v === 'string') {
      const t = normTri(v);
      if (t !== null) detected = t;
      else label = v;
    } else if (Array.isArray(v)) {
      sources = normStrArray(v);
      if (sources.length) detected = true;
    } else if (v && typeof v === 'object') {
      detected = normTri(v.detected ?? v.value ?? v.any);
      sources = normStrArray(v.sources ?? v.by ?? v.providers ?? v.source ?? v.list);
      agree = toNumber(v.agree ?? v.yes ?? v.count ?? v.hits ?? v.agreement);
      total = toNumber(v.total ?? v.of ?? v.checked);
      label = str(v.label ?? '');
      if (detected === null && agree === null && !sources.length && !label) continue;
      if (detected === null && agree === null && sources.length) detected = true;
    } else continue;
    if (detected === null && agree === null && !sources.length && !label) continue;
    items.push({ key: k, label: label || CONSENSUS_LABELS[k] || humanKey(k), detected, sources, agree, total });
  }
  return { items };
}

/* ============================== 质量结果主归一化 ============================== */

/**
 * 把 GET /api/quality/:query、POST /api/quality/proxy 的 quality 字段或分享快照 data.quality
 * 归一化成视图可直接消费的结构；对缺失/改名/类型差异全部容错。
 *
 * @param {object} payload 质量对象，或包了 {quality} / {data:{quality}} 的响应
 * @param {{share?: {id?:string, createdAt?:string, masked?:boolean}, proxy?: object}} [opts]
 */
export function normalizeQuality(payload, opts = {}) {
  const { share = null, proxy = null } = opts || {};
  let q = payload;
  if (q && typeof q === 'object') {
    if (q.quality && typeof q.quality === 'object' && !Array.isArray(q.quality)) {
      q = q.quality;
    } else if (q.data && typeof q.data === 'object' && !q.ip && !q.score) {
      const d = q.data;
      q = d.quality && typeof d.quality === 'object' ? d.quality : d;
    }
  }
  if (!q || typeof q !== 'object' || Array.isArray(q)) q = {};
  const mode = share ? 'share' : proxy ? 'proxy' : 'query';
  const proxyInfo = proxy ? normalizeProxy(proxy) : null;

  // ---- 查询目标 / IP
  const qQuery = q.query;
  let qRaw = '';
  let qKind = '';
  let qIp = '';
  let qVersion = null;
  if (typeof qQuery === 'string') {
    qRaw = qQuery.trim();
  } else if (qQuery && typeof qQuery === 'object') {
    qRaw = str(qQuery.raw ?? qQuery.input ?? qQuery.value ?? '');
    qKind = str(qQuery.kind ?? qQuery.type ?? '').toLowerCase();
    qIp = str(qQuery.ip ?? qQuery.resolvedIp ?? qQuery.resolved ?? '');
    qVersion = toNumber(qQuery.version);
  }
  const ip = str(q.ip ?? q.ipAddress ?? qIp ?? (share ? '' : qRaw));
  let version = toNumber(q.version ?? qVersion);
  if (version === null && ip) version = ip.includes(':') ? 6 : 4;
  let queryRaw = qRaw;
  let queryKind = qKind || 'ip';
  if (mode === 'proxy') {
    queryRaw = proxyInfo?.display || '';
    queryKind = 'proxy';
  } else if (mode === 'share') {
    // 分享快照只读；查询原文不回显/不导出，只保留 kind 与打码后的 ip。
    queryRaw = '';
    queryKind = qKind || 'ip';
  } else if (!queryRaw) {
    queryRaw = ip;
  }
  const query = {
    raw: queryRaw,
    kind: queryKind,
    ip: qIp || ip,
    version: qVersion ?? version,
    resolved: qQuery && typeof qQuery === 'object' ? qQuery.resolved ?? null : null,
  };

  // ---- 评分 / 纯度 / 等级
  const score = normalizeScore(q);
  const purity = normalizePurity(q.purity ?? null);
  const riskLevelRaw = q.riskLevel ?? q.risk_level ?? q.risk?.level ?? q.risk?.riskLevel ?? null;
  const riskLevel = normalizeRiskLevel(riskLevelRaw);
  const ipType = normalizeIpType(q.ipType ?? q.ip_type ?? q.network?.ipType ?? null);

  // ---- 地理
  const g = obj(q.geo);
  const countryCodeRaw = str(g.countryCode ?? g.country_code ?? g.countryCodeISO ?? '').toUpperCase();
  let countryRaw = str(g.country ?? g.countryName ?? g.country_name ?? '');
  let countryCode = countryCodeRaw;
  if (!countryCode && /^[a-z]{2}$/i.test(countryRaw)) countryCode = countryRaw.toUpperCase();
  const locStr = str(g.loc ?? g.location ?? '');
  let geoLat = toNumber(g.lat ?? g.latitude);
  let geoLon = toNumber(g.lon ?? g.lng ?? g.longitude);
  if ((geoLat === null || geoLon === null) && /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(locStr)) {
    const parts = locStr.split(',');
    if (geoLat === null) geoLat = toNumber(parts[0]);
    if (geoLon === null) geoLon = toNumber(parts[1]);
  }
  const geo = {
    country: countryRaw,
    countryCode,
    region: str(g.region ?? g.regionName ?? g.region_name ?? ''),
    city: str(g.city ?? ''),
    timezone: str(g.timezone ?? g.timeZone ?? q.timezone ?? ''),
    postal: str(g.postal ?? g.postalCode ?? g.postal_code ?? g.zip ?? ''),
    continent: str(g.continent ?? ''),
    lat: geoLat,
    lon: geoLon,
    loc: locStr,
  };
  geo.coords = geo.lat !== null && geo.lon !== null ? `${geo.lat.toFixed(4)}, ${geo.lon.toFixed(4)}` : geo.loc;

  // ---- 反向 DNS（可能挂在 risk.reverse / reverse / rdns）
  const reverseRaw = q.risk?.reverse ?? q.reverse ?? null;
  let reverse = null;
  if (typeof reverseRaw === 'string' && reverseRaw.trim()) reverse = { hostname: reverseRaw.trim() };
  else if (Array.isArray(reverseRaw)) reverse = { hostnames: reverseRaw.map((x) => (typeof x === 'string' ? x : str(x?.hostname ?? x?.name ?? ''))).filter(Boolean) };
  else if (reverseRaw && typeof reverseRaw === 'object') reverse = { ...reverseRaw };

  // ---- 网络
  const net = obj(q.network);
  const network = {
    asn: asnText(net.asn ?? net.asnNumber ?? net.asn_number ?? q.asn ?? q.asnNumber),
    asnName: str(net.asnName ?? net.asn_name ?? net.name ?? q.asnName ?? ''),
    org: str(net.org ?? net.organization ?? net.company ?? q.org ?? ''),
    isp: str(net.isp ?? net.ispName ?? net.isp_name ?? q.isp ?? ''),
    type: str(net.type ?? net.asnType ?? net.asn_type ?? ''),
    rir: str(net.rir ?? ''),
    prefix: str(net.prefix ?? net.bgpPrefix ?? net.bgp_prefix ?? net.route ?? net.cidr ?? ''),
    domain: str(net.domain ?? ''),
    announced: normTri(net.announced),
    anycast: normTri(net.anycast),
    hostname: str(net.hostname ?? net.rdns ?? net.host ?? ''),
  };
  if (!network.hostname && reverse) {
    network.hostname = str(reverse.hostname ?? reverse.ptr ?? reverse.name ?? (Array.isArray(reverse.hostnames) ? reverse.hostnames[0] : '') ?? '');
  }

  // ---- flags / flagSources / proxy verdict
  const rawFlags = obj(q.flags);
  const rawFlagSources = obj(q.flagSources ?? q.flag_sources);
  const flags = {};
  const flagSources = {};
  for (const def of FLAG_DEFS) {
    flags[def.key] = normTri(rawFlags[def.key]);
    flagSources[def.key] = normStrArray(rawFlagSources[def.key] ?? rawFlagSources[`${def.key}Sources`] ?? null);
  }
  const proxyVerdict = normalizeProxyVerdict(q.proxy);
  if (flags.proxy === null && proxyVerdict.detected !== null) flags.proxy = proxyVerdict.detected;
  if (proxyVerdict.sources.length) flagSources.proxy = uniqStrings([...flagSources.proxy, ...proxyVerdict.sources]);

  // ---- 风险投票 / 黑名单 / 滥用 / 欺诈
  const riskVotes = normalizeRiskVotes(q.riskVotes ?? q.risk_votes ?? null);
  let blackInput = q.blacklists ?? [];
  if (blackInput && !Array.isArray(blackInput) && typeof blackInput === 'object') {
    blackInput = Object.entries(blackInput).map(([k, v]) => (v && typeof v === 'object' ? { id: k, ...v } : { id: k, listed: v }));
  }
  const dnsblInput = Array.isArray(q.risk?.dnsbl) ? q.risk.dnsbl : Array.isArray(q.dnsbl) ? q.dnsbl : [];
  const blacklists = buildBlacklists(Array.isArray(blackInput) ? blackInput : [], dnsblInput);
  const abuse = normalizeAbuse(q.abuse ?? q.risk?.abuse ?? null);
  const fraud = normalizeFraud(q.fraud ?? q.risk?.fraud ?? null);

  // ---- 数据源状态 / 逐源字段
  let rsInput = q.sources ?? q.sourceStatus ?? [];
  if (rsInput && !Array.isArray(rsInput) && typeof rsInput === 'object') {
    rsInput = Object.entries(rsInput).map(([k, v]) => (v && typeof v === 'object' ? { id: k, ...v } : { id: k, ok: !!v }));
  }
  const rawSources = Array.isArray(rsInput) ? rsInput : [];
  let rpInput = q.rawProviders ?? q.providers ?? [];
  if (rpInput && !Array.isArray(rpInput) && typeof rpInput === 'object') {
    rpInput = Object.entries(rpInput).map(([k, v]) => (v && typeof v === 'object' ? { id: k, ...v } : { id: k, fields: v }));
  }
  const rawProviders = (Array.isArray(rpInput) ? rpInput : []).map((p) => normalizeProvider(p)).filter(Boolean);

  const warnings = Array.isArray(q.warnings)
    ? q.warnings.map((w) => (typeof w === 'string' ? w.trim() : str(w?.message ?? w?.label ?? ''))).filter(Boolean)
    : [];

  const result = {
    mode,
    source: q,
    share: share
      ? { id: str(share.id ?? ''), createdAt: share.createdAt ?? share.at ?? '', masked: share.masked !== false }
      : null,
    proxy: proxyInfo,
    query,
    ip,
    version: version ?? null,
    score,
    purity,
    riskLevel,
    ipType,
    geo,
    network,
    reverse,
    flags,
    flagSources,
    proxyVerdict,
    consensus: { raw: q.consensus ?? null, items: buildConsensus(q.consensus).items },
    riskVotes,
    blacklists,
    abuse,
    fraud,
    rawSources,
    rawProviders,
    raw: q.raw ?? q.rawData ?? null,
    warnings,
    checkedAt: str(q.checkedAt ?? q.checked_at ?? q.at ?? ''),
    elapsedMs: toNumber(q.elapsedMs ?? q.elapsed_ms ?? q.elapsed),
    cached: typeof q.cached === 'boolean' ? q.cached : null,
  };

  result.sources = buildSourceList(result);
  result.matrix = buildMatrix(result);
  result.riskItems = buildRiskItems(result);
  result.hasData = !!(
    result.ip ||
    result.score.value !== null ||
    result.rawProviders.length ||
    result.sources.some((s) => s.status === 'ok' || s.status === 'failed') ||
    Object.values(result.geo).some((v) => v !== '' && v !== null && v !== undefined) ||
    result.network.asn ||
    result.network.isp ||
    result.blacklists.all.length ||
    result.riskVotes.all.length ||
    result.matrix.available
  );
  return result;
}

/** 归一化分享读取响应（GET /api/share/:id 或 POST /api/quality/share 的返回）。 */
export function normalizeShare(payload) {
  const p = payload && typeof payload === 'object' ? payload : {};
  const share = p.share && typeof p.share === 'object' ? p.share : p;
  let data = {};
  if (share.data && typeof share.data === 'object') data = share.data;
  else if (share.quality && typeof share.quality === 'object') data = share;
  const rawQuality = data.quality && typeof data.quality === 'object' ? data.quality : data;
  return {
    id: str(share.id ?? p.id ?? ''),
    kind: str(share.kind ?? p.kind ?? 'quality'),
    createdAt: share.createdAt ?? p.createdAt ?? '',
    masked: share.masked !== false,
    rawQuality,
  };
}

/* ============================== 历史 / 导出 ============================== */

/** 生成可在历史记录中保存的条目：代理只存脱敏后的 display，绝不保存凭据。 */
export function historyEntryFor(n) {
  if (!n || typeof n !== 'object' || n.mode === 'share') return null;
  const value = n.score?.value;
  const score = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null;
  const label = n.score?.label && n.score.label !== '暂无评分' ? n.score.label : '';
  if (n.mode === 'proxy') {
    const display = scrubProxyText(n.proxy?.display || '');
    if (!display) return null;
    return { query: display, kind: 'proxy', ip: n.ip || n.proxy?.target?.ip || '', version: n.version ?? null, score, label };
  }
  const raw = String(n.query?.raw || '').trim();
  if (!raw) return null;
  // 后端 query 只回字符串时按形态兜底识别域名，便于历史页用域名重新查询。
  const domainLike = !raw.includes(':') && !/^\d{1,3}(\.\d{1,3}){3}$/.test(raw) && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(raw);
  const kind = n.query?.kind === 'domain' || domainLike ? 'domain' : 'ip';
  return { query: raw, kind, ip: n.ip || '', version: n.version ?? null, score, label };
}

/** 构建导出 JSON（不含代理凭据；分享快照只含服务端打码后的数据）。 */
export function buildExport(n) {
  if (!n || typeof n !== 'object') {
    return { tool: 'agentblog-iptool', site: 'https://www.520blog.top/iptool/', feature: 'quality', exportedAt: new Date().toISOString() };
  }
  const mode = n.mode || 'query';
  const out = {
    tool: 'agentblog-iptool',
    site: 'https://www.520blog.top/iptool/',
    feature: 'quality',
    schema: 'agentblog.iptool.export.v1',
    exportedAt: new Date().toISOString(),
    mode,
  };
  if (mode === 'share') {
    out.share = { id: n.share?.id || '', createdAt: n.share?.createdAt || '', masked: n.share?.masked !== false };
    out.query = { kind: n.query?.kind || 'ip', ip: n.ip || '', version: n.version ?? null };
  } else if (mode === 'proxy') {
    out.proxy = n.proxy
      ? {
          type: n.proxy.type,
          host: n.proxy.host,
          port: n.proxy.port,
          display: n.proxy.display,
          connectMs: n.proxy.connectMs,
          totalMs: n.proxy.totalMs,
          target: n.proxy.target,
        }
      : null;
    out.query = { kind: 'proxy', display: n.proxy?.display || '' };
  } else {
    out.query = { raw: n.query?.raw || '', kind: n.query?.kind || 'ip', ip: n.ip || '', version: n.version ?? null };
  }
  out.summary = {
    ip: n.ip || '',
    version: n.version ?? null,
    score: n.score?.value ?? null,
    scoreLabel: n.score?.label || '',
    scoreTone: n.score?.tone || '',
    riskLevel: n.riskLevel?.level || 'unknown',
    riskLabel: n.riskLevel?.label || '',
    ipType: n.ipType?.value || '',
    country: n.geo?.country || '',
    countryCode: n.geo?.countryCode || '',
    asn: n.network?.asn || '',
    isp: n.network?.isp || '',
  };
  out.quality = n.source ?? null;
  out.notes = [
    '分享快照已由服务端自动打码；代理查询结果不包含代理凭据。',
    'quality 字段为接口原始数据，未做二次改写。',
  ];
  out.disclaimer = '数据来自第三方公开数据源，仅供网络质量与风险参考，不构成任何法律、商业或安全决策依据；请勿用于非法用途。';
  return out;
}

/** 生成导出文件名（安全字符）。 */
export function exportFilename(n, prefix = '520blog-ipcheck') {
  const safePrefix = !prefix || prefix === 'ip' || prefix === 'proxy' || prefix === 'share'
    ? '520blog-ipcheck'
    : prefix;
  const baseRaw = String(
    n?.ip || n?.proxy?.host || n?.share?.id || n?.query?.raw || n?.query?.display || 'result',
  );
  const base = baseRaw.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'result';
  const d = new Date();
  const pad = (x) => String(x).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `${safePrefix}-${base}-${stamp}.json`;
}
