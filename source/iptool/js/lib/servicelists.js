// 服务清单与判定逻辑：代理错误映射、平台/AI 服务清单与出口评估、
// Claude 环境一致性（时区/语言/WebRTC/IPv6/出口/官方状态）与受限地区数据。
// 纯数据 + 纯函数，不访问 DOM / 网络；所有结论均为公开数据与经验的参考判断，非任何服务官方结论。
// 本文件不提供、也不建议任何绕过地区限制或风控的做法。
import { coloLabel } from './cfcolo.js';
import { countryName } from './format.js';

/* =========================================================================
 * 基础工具
 * ========================================================================= */

const UP = (value) => String(value ?? '').trim().toUpperCase();
const LOW = (value) => String(value ?? '').trim().toLowerCase();

function finiteOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function uniqueStrings(list) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    const text = String(item ?? '').trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

/** 国家/地区代码 → 中文名；未知代码原样返回，空返回“未知”。 */
export function regionName(code) {
  const cc = UP(code);
  return cc ? countryName(cc, cc) : '未知';
}

/** 规范化主机名：去协议、路径、端口、凭据、末尾点，转小写。 */
export function normalizeHost(value) {
  let s = LOW(value);
  if (!s) return '';
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  s = s.split(/[/?#]/)[0];
  const at = s.lastIndexOf('@');
  if (at >= 0) s = s.slice(at + 1);
  if (s.startsWith('[')) {
    const end = s.indexOf(']');
    s = end > 0 ? s.slice(0, end + 1) : s;
  } else {
    s = s.replace(/:\d{1,5}$/, '');
  }
  return s.replace(/\.$/, '');
}

/* =========================================================================
 * 代理检测：脱敏、错误码映射、历史记录常量
 * ========================================================================= */

export const PROXY_HISTORY_KEY = 'iptools.proxy.history.v1';
export const PROXY_HISTORY_LIMIT = 6;

/** 代理协议可读名。 */
export const PROXY_TYPE_LABELS = Object.freeze({
  http: 'HTTP',
  https: 'HTTPS',
  socks5: 'SOCKS5',
  socks: 'SOCKS5',
  socks4: 'SOCKS4',
});

export function proxyTypeLabel(type) {
  const key = LOW(type);
  return PROXY_TYPE_LABELS[key] || (key ? key.toUpperCase() : '代理');
}

/** 从用户输入中提取主机部分（去掉协议、凭据、路径、端口）。 */
export function extractProxyHost(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const at = s.lastIndexOf('@');
  if (at >= 0) s = s.slice(at + 1);
  if (s.startsWith('[')) {
    const end = s.indexOf(']');
    if (end > 0) return s.slice(1, end);
    return s.replace(/^\[/, '');
  }
  s = s.split(/[/?#]/)[0];
  const hostPort = s.match(/^(.*):(\d{1,5})$/);
  if (hostPort && hostPort[1]) return hostPort[1];
  return s;
}

/**
 * 主机脱敏：IPv4 保留前两段；IPv6 保留前两组；域名保留首段前 2-3 字符与后缀。
 * 仅用于展示，不用于任何判定。
 */
export function maskHost(host) {
  const h = String(host ?? '').trim().replace(/^\[|\]$/g, '');
  if (!h) return '—';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const parts = h.split('.');
    return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (h.includes(':')) {
    const parts = h.split(':').filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}:${parts[1]}:***`;
    return `${h.slice(0, 4)}***`;
  }
  const labels = h.split('.').filter(Boolean);
  if (labels.length >= 3) return `${labels[0].slice(0, 2)}***.${labels.slice(1).join('.')}`;
  if (labels.length === 2) return `${labels[0].slice(0, 3)}***.${labels[1]}`;
  return `${h.slice(0, 2)}***`;
}

/** 整条代理地址 → 脱敏后的展示文本（协议://脱敏主机:端口），绝不包含凭据。 */
export function maskProxyAddress(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return '—';
  const host = extractProxyHost(text);
  if (!host) return '已隐藏';
  const scheme = (text.match(/^([a-z][a-z0-9+.-]*):\/\//i) || [])[1];
  const portMatch = text.match(/:(\d{1,5})(?:[/?#]|$)/);
  const port = portMatch && !text.includes(`[${host}]`) ? portMatch[1] : text.startsWith('[') || host.includes(':') ? (text.match(/\]:(\d{1,5})/) || [])[1] : '';
  const prefix = scheme ? `${proxyTypeLabel(scheme)} ` : '';
  return `${prefix}${maskHost(host)}${port ? `:${port}` : ''}`;
}

/**
 * 清理错误文本，避免把用户输入的凭据/原始主机回显到页面。
 * @param {string} text
 * @param {string} [rawInput] 用户提交的原始代理地址
 */
export function redactProxyText(text, rawInput = '') {
  let s = String(text ?? '');
  if (!s) return '';
  const raw = String(rawInput ?? '').trim();
  if (raw) s = s.split(raw).join('***');
  const host = extractProxyHost(raw);
  if (host) {
    const escaped = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      s = s.replace(new RegExp(escaped, 'gi'), maskHost(host));
    } catch {
      /* 正则构造失败时忽略，后续脱敏仍会处理凭据 */
    }
  }
  s = s.replace(/([a-z][a-z0-9+.-]*:\/\/)([^\s/@]+)@/gi, '$1***@');
  s = s.replace(/\b[^\s:@/]+:[^\s@/]+@/g, '***@');
  return s;
}

/**
 * 代理检测错误码 → 页面文案。
 * 覆盖契约（PROXY_UNSUPPORTED/AUTH_FAILED/CONNECT_FAILED/TIMEOUT/TIMEOUT/BLOCKED_HOST/INVALID_PROXY）
 * 与后端实际返回的全部错误码。
 */
export const PROXY_ERROR_MAP = Object.freeze({
  INVALID_PROXY: {
    title: '代理地址格式无效',
    detail: '请按“协议://主机:端口”填写，例如 http://1.2.3.4:8080 或 socks5://user:pass@host:1080。',
    hint: '支持 http、https、socks5 三种协议；主机与端口需合法。',
  },
  PROXY_UNSUPPORTED: {
    title: '不支持的代理协议',
    detail: '当前仅支持 http、https、socks5 代理。',
    hint: '请检查协议前缀是否拼写正确。',
  },
  PROXY_AUTH_FAILED: {
    title: '代理认证失败',
    detail: '代理要求认证，或用户名/密码不正确、认证方式不被接受（HTTP 407）。',
    hint: '核对用户名与密码；凭据只用于本次检测，不保存、不回显。',
  },
  PROXY_CONNECT_FAILED: {
    title: '代理拒绝建立连接',
    detail: '代理服务器拒绝了到目标站点的隧道/连接请求。',
    hint: '确认代理允许访问外部 HTTPS 目标，或稍后重试。',
  },
  PROXY_TIMEOUT: {
    title: '代理连接超时',
    detail: '连接代理或经代理访问目标站点超时。',
    hint: '检查代理地址是否可达、出口网络是否稳定后重试。',
  },
  TIMEOUT: {
    title: '检测超时',
    detail: '代理检测超过服务端时限（约 20 秒）。',
    hint: '稍后重试，或更换响应更快的代理。',
  },
  PROXY_UNREACHABLE: {
    title: '无法连接代理',
    detail: '无法解析代理主机、连接被拒绝或连接中断。',
    hint: '确认代理主机与端口正确、代理在线，且当前网络可访问它。',
  },
  PROXY_PROTOCOL: {
    title: '代理响应异常',
    detail: '代理返回了无法识别的响应，或协议握手失败。',
    hint: '确认协议类型（http / https / socks5）与代理实际实现一致。',
  },
  PROXY_TLS_FAILED: {
    title: '代理 TLS 握手失败',
    detail: '与 HTTPS 代理建立 TLS 连接失败。',
    hint: '检查代理的 TLS 配置；可先尝试 http 或 socks5 协议。',
  },
  PROXY_HOST_FORBIDDEN: {
    title: '代理主机被禁止',
    detail: '出于安全考虑，代理主机不能指向内网、回环、保留地址或本机域名。',
    hint: '请使用公网可达的代理地址。',
  },
  PROXY_PROBE_FAILED: {
    title: '经代理探测失败',
    detail: '已连上代理，但通过代理获取出口信息失败。',
    hint: '确认代理可正常访问外网（目标为公开 IP 查询站点）后重试。',
  },
  PROXY_CONFIG: {
    title: '代理检测服务配置异常',
    detail: '服务端代理探测配置有误，暂时无法完成检测。',
    hint: '稍后重试；若持续出现，请联系维护者。',
  },
  BLOCKED_HOST: {
    title: '目标主机被禁止',
    detail: '本次探测的目标地址被安全策略拦截。',
    hint: '该错误与代理本身无关，请稍后重试。',
  },
  RATE_LIMITED: {
    title: '请求过于频繁',
    detail: '短时间内发起的代理检测次数过多，已被限流。',
    hint: '请稍等片刻后重试。',
  },
  ABORTED: {
    title: '检测已取消',
    detail: '请求被取消（例如已离开页面）。',
    hint: '如仍需检测，请重新提交。',
  },
});

/**
 * 把 /api/proxy-check 抛出的错误映射为页面可展示的结构。
 * 不包含任何凭据或未脱敏的代理主机。
 * @param {any} err
 * @param {string} [rawInput] 用户提交的原始代理地址（仅用于脱敏替换，不会回显）
 */
export function proxyErrorInfo(err, rawInput = '') {
  const status = finiteOrNull(err?.status) ?? 0;
  let code = UP(err?.code || '');
  if (!code) {
    if (err?.name === 'TimeoutError') code = 'TIMEOUT';
    else if (err?.name === 'AbortError') code = 'ABORTED';
    else code = 'UNKNOWN';
  }
  const raw = redactProxyText(err?.message || '', rawInput);
  const mapped = PROXY_ERROR_MAP[code];
  if (mapped) {
    return { code, title: mapped.title, detail: mapped.detail, hint: mapped.hint, raw, mapped: true, status };
  }
  if (code === 'UNKNOWN' || !raw) {
    return {
      code,
      title: '代理检测失败',
      detail: raw || '未能完成代理检测，请稍后重试。',
      hint: '请检查代理地址与网络后重试；若持续失败，可稍后再试或联系维护者。',
      raw,
      mapped: false,
      status,
    };
  }
  return {
    code,
    title: '代理检测失败',
    detail: raw,
    hint: '请稍后重试；若持续失败，请检查代理地址与网络。',
    raw,
    mapped: false,
    status,
  };
}

/* =========================================================================
 * 本机出口报告（/api/ip）摘要
 * ========================================================================= */

export const IP_TYPE_LABELS = Object.freeze({
  hosting: '机房/托管',
  isp: '家庭宽带/ISP',
  business: '企业网络',
  education: '教育网络',
  government: '政府网络',
  military: '军事网络',
  bank: '金融机构',
  cdn: 'CDN/云服务',
  mobile: '移动网络',
  proxy: '代理服务',
  vpn: 'VPN 服务',
  tor: 'Tor 出口',
  unknown: '未知类型',
});

export function ipTypeLabel(type) {
  const key = LOW(type);
  if (!key) return '未知类型';
  return IP_TYPE_LABELS[key] || key.toUpperCase();
}

export const FLAG_LABELS = Object.freeze({
  hosting: '机房/托管',
  proxy: '代理',
  vpn: 'VPN',
  tor: 'Tor',
  relay: '中继/Relay',
  crawler: '爬虫',
  abuser: '滥用记录',
  mobile: '移动网络',
});

function flagValue(value) {
  if (value === true) return true;
  if (value === false || value === null || value === undefined) return false;
  const text = LOW(value);
  return text === 'true' || text === 'yes' || text === '1';
}

/**
 * 把 `/api/ip`（或代理检测返回的 report）整理为页面展示用的摘要。
 * 对字段缺失/类型变化保持容错。
 * @param {any} report
 */
export function extractReportSummary(report) {
  if (!report || typeof report !== 'object') return null;
  const geo = report.geo && typeof report.geo === 'object' ? report.geo : {};
  const net = report.network && typeof report.network === 'object' ? report.network : {};
  const flags = report.flags && typeof report.flags === 'object' ? report.flags : {};
  const purity = report.purity && typeof report.purity === 'object' ? report.purity : {};
  const risk = report.risk && typeof report.risk === 'object' ? report.risk : {};
  const dnsbl = Array.isArray(risk.dnsbl) ? risk.dnsbl.filter((x) => x && typeof x === 'object') : [];
  const listed = dnsbl.filter((x) => LOW(x.status) === 'listed').length;
  const known = dnsbl.filter((x) => {
    const st = LOW(x.status);
    return st && st !== 'unknown' && st !== 'na' && st !== 'n/a';
  }).length;

  let type = LOW(net.type);
  if (!type) {
    const rawType = report.ipType;
    if (typeof rawType === 'string') type = LOW(rawType);
    else if (rawType && typeof rawType === 'object') type = LOW(rawType.value ?? rawType.id ?? rawType.code ?? '');
  }
  const cc = UP(geo.countryCode);
  const score = finiteOrNull(purity.score);
  const activeFlags = [];
  for (const [key, on] of Object.entries(flags)) {
    if (flagValue(on) && FLAG_LABELS[key]) activeFlags.push({ key, label: FLAG_LABELS[key] });
  }
  if (type === 'hosting' && !activeFlags.some((f) => f.key === 'hosting')) activeFlags.unshift({ key: 'hosting', label: FLAG_LABELS.hosting });
  if (type === 'cdn' && !activeFlags.some((f) => f.key === 'hosting')) activeFlags.unshift({ key: 'hosting', label: FLAG_LABELS.hosting });

  // /api/ip 的 query 可能是字符串（旧格式）或对象 { raw, kind, ip, version, resolved }；
  // 直接 String(query) 会把对象变成 "[object Object]"，这里显式取 IP 字段。
  const q = report.query;
  let ipRaw = '';
  if (typeof q === 'string') ipRaw = q;
  else if (q && typeof q === 'object') ipRaw = q.ip ?? q.raw ?? '';
  if (!ipRaw && typeof report.ip === 'string') ipRaw = report.ip;

  return {
    ip: String(ipRaw || '').trim(),
    countryCode: cc,
    country: String(geo.country || (cc ? countryName(cc, cc) : '') || ''),
    region: String(geo.region || ''),
    city: String(geo.city || ''),
    timezone: String(geo.timezone || ''),
    asn: finiteOrNull(net.asn),
    asnName: String(net.asnName || ''),
    org: String(net.org || ''),
    isp: String(net.isp || ''),
    type,
    typeLabel: ipTypeLabel(type),
    hosting: flagValue(flags.hosting) || type === 'hosting' || type === 'cdn',
    proxyFlag: flagValue(flags.proxy) || type === 'proxy',
    vpnFlag: flagValue(flags.vpn) || type === 'vpn',
    torFlag: flagValue(flags.tor) || type === 'tor',
    activeFlags,
    purityScore: score,
    purityLabel: String(purity.label || ''),
    purityTone: String(purity.tone || '') || (score === null ? 'unknown' : score >= 70 ? 'good' : score >= 30 ? 'warn' : 'bad'),
    purityConfidence: String(purity.confidence || ''),
    purityNotes: Array.isArray(purity.notes) ? purity.notes.filter((x) => typeof x === 'string') : [],
    dnsblListed: listed,
    dnsblKnown: known,
    checkedAt: String(report.checkedAt || ''),
    raw: report,
  };
}

/** 出口 IP 报告摘要的“地区”展示串。 */
export function regionLine(summary) {
  if (!summary) return '未知';
  const parts = [];
  if (summary.countryCode) parts.push(regionName(summary.countryCode));
  if (summary.region && summary.region !== summary.country) parts.push(summary.region);
  if (summary.city) parts.push(summary.city);
  return parts.length ? parts.join(' · ') : '未知';
}

/* =========================================================================
 * /api/trace 结果索引与失败原因辅助
 * ========================================================================= */

export function indexTrace(items) {
  const map = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item !== 'object') continue;
    const key = normalizeHost(item.host);
    if (key) map.set(key, item);
  }
  return map;
}

/** 按平台域名在 trace 索引里查找（容忍 www. 有无）。 */
export function lookupTrace(map, host) {
  if (!map) return null;
  const base = normalizeHost(host);
  if (!base) return null;
  const candidates = [base];
  if (base.startsWith('www.')) candidates.push(base.slice(4));
  else candidates.push(`www.${base}`);
  for (const key of candidates) {
    const hit = map instanceof Map ? map.get(key) : map[key];
    if (hit) return hit;
  }
  return null;
}

/** 判断 trace 失败文本是否更像“该站点不是 Cloudflare / 未提供 cdn-cgi/trace”。 */
export function isNonCfTraceError(error) {
  const text = LOW(error);
  if (!text) return false;
  return /(^|\D)404(\D|$)|not\s*found|非\s*cloudflare|non[- ]?cloudflare|不是\s*cloudflare|未返回.*trace|trace.*未返回|无.*trace/.test(text);
}

/* =========================================================================
 * 平台清单（/platforms）
 * 受限地区为常见服务地区/制裁/访问限制的经验整理，非官方完整清单。
 * ========================================================================= */

export const PLATFORM_CATEGORIES = Object.freeze([
  { id: 'payments', label: '支付/金融', hint: '对出口纯净度、机房特征与地区政策最敏感的一类' },
  { id: 'commerce', label: '电商/自由职业', hint: '账户与收款政策受地区影响较大' },
  { id: 'social', label: '社交/内容', hint: '重点看访问可达性与地区限制' },
  { id: 'streaming', label: '流媒体', hint: '版权分区与订阅地区是主要限制来源' },
]);

export const PLATFORMS = Object.freeze([
  // 支付/金融
  {
    id: 'paypal',
    name: 'PayPal',
    domain: 'paypal.com',
    category: 'payments',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
    note: '中国大陆账户功能与跨境收付款规则受限。',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    domain: 'stripe.com',
    category: 'payments',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    note: '中国大陆不在标准开户支持地区内。',
  },
  {
    id: 'wise',
    name: 'Wise',
    domain: 'wise.com',
    category: 'payments',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    note: '开户与收款可用地区受当地监管限制。',
  },
  // 电商/自由职业
  {
    id: 'amazon',
    name: 'Amazon',
    domain: 'amazon.com',
    category: 'commerce',
    strict: true,
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU'],
    note: '不同站点（.com/.de/.jp 等）可售区域与支付方式不同。',
  },
  {
    id: 'ebay',
    name: 'eBay',
    domain: 'ebay.com',
    category: 'commerce',
    strict: true,
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU'],
  },
  {
    id: 'etsy',
    name: 'Etsy',
    domain: 'etsy.com',
    category: 'commerce',
    strict: true,
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    note: '卖家地区与收款政策受制裁与合规限制。',
  },
  {
    id: 'fiverr',
    name: 'Fiverr',
    domain: 'www.fiverr.com',
    category: 'commerce',
    strict: true,
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    note: '卖家账户与提现受地区政策影响。',
  },
  {
    id: 'upwork',
    name: 'Upwork',
    domain: 'www.upwork.com',
    category: 'commerce',
    strict: true,
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    note: '部分国家/地区暂停服务或限制注册与提现。',
  },
  // 社交/内容
  {
    id: 'discord',
    name: 'Discord',
    domain: 'discord.com',
    category: 'social',
    strict: false,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
    note: '中国大陆、俄罗斯等地区存在访问限制。',
  },
  {
    id: 'x',
    name: 'X（Twitter）',
    domain: 'x.com',
    category: 'social',
    strict: false,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
    note: '中国大陆、俄罗斯等地区存在访问限制。',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    domain: 'www.instagram.com',
    category: 'social',
    strict: false,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  },
  {
    id: 'facebook',
    name: 'Facebook',
    domain: 'www.facebook.com',
    category: 'social',
    strict: false,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  },
  {
    id: 'telegram',
    name: 'Telegram',
    domain: 'telegram.org',
    category: 'social',
    strict: false,
    restricted: ['CN', 'IR', 'KP', 'SY', 'CU'],
    note: '部分地区对 Telegram 有访问限制。',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    domain: 'www.reddit.com',
    category: 'social',
    strict: false,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  },
  // 流媒体
  {
    id: 'netflix',
    name: 'Netflix',
    domain: 'www.netflix.com',
    category: 'streaming',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    note: '内容库按地区分区，不在服务地区时不可用。',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    domain: 'open.spotify.com',
    category: 'streaming',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
    note: '音乐版权按地区授权，可用地区有限。',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    domain: 'www.youtube.com',
    category: 'streaming',
    strict: false,
    restricted: ['CN', 'IR', 'KP', 'SY', 'CU'],
    note: '部分内容存在地区限制；高级订阅按地区提供。',
  },
  {
    id: 'disneyplus',
    name: 'Disney+',
    domain: 'www.disneyplus.com',
    category: 'streaming',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    note: '仅在已上线地区提供订阅服务。',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    domain: 'www.tiktok.com',
    category: 'streaming',
    strict: true,
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
    note: '中国大陆使用独立产品抖音；部分地区停用或限制。',
  },
]);

export const PLATFORM_VERDICT_LABELS = Object.freeze([
  '适合使用',
  '可能触发验证',
  '风控风险高',
  '所在地区受限',
  '无法连接',
  '评估中',
]);

export const PLATFORM_VERDICT_TONES = Object.freeze({
  适合使用: 'good',
  可能触发验证: 'warn',
  风控风险高: 'bad',
  所在地区受限: 'bad',
  无法连接: 'unknown',
  评估中: 'unknown',
});

const PLATFORM_VERDICT_RANK = Object.freeze({
  所在地区受限: 0,
  无法连接: 1,
  风控风险高: 2,
  可能触发验证: 3,
  评估中: 4,
  适合使用: 5,
});

/**
 * 平台出口评估（经验参考）。
 * @param {object} platform PLATFORMS 中的条目
 * @param {{trace?: object|null, traceApiDown?: boolean, report?: object|null, reportError?: string}} evidence
 *   report 为 extractReportSummary() 的结果；trace 为 /api/trace 单条结果。
 */
export function judgePlatform(platform, evidence = {}) {
  const trace = evidence.trace && typeof evidence.trace === 'object' ? evidence.trace : null;
  const traceApiDown = Boolean(evidence.traceApiDown);
  const report = evidence.report && typeof evidence.report === 'object' ? evidence.report : null;
  const reportError = String(evidence.reportError || '');
  const traceOk = Boolean(trace && trace.ok);
  const traceError = trace && !trace.ok ? String(trace.error || '') : '';
  const exitIp = traceOk ? String(trace.ip || '') : report ? String(report.ip || '') : '';
  const exitSource = traceOk && trace.ip ? 'trace' : report && report.ip ? 'local' : 'none';
  let countryCode = traceOk ? UP(trace.loc) : '';
  if (!countryCode) countryCode = report ? UP(report.countryCode) : '';
  const region = countryCode ? regionName(countryCode) : '未知';
  const restricted = Boolean(countryCode && Array.isArray(platform.restricted) && platform.restricted.includes(countryCode));
  const score = report && finiteOrNull(report.purityScore) !== null ? finiteOrNull(report.purityScore) : null;
  const hosting = Boolean(report && report.hosting);
  const colo = traceOk ? String(trace.colo || '') : '';
  const reasons = [];

  if (traceOk) {
    const warp = LOW(trace.warp) === 'on' ? '开启' : LOW(trace.warp) === 'off' ? '关闭' : '未知';
    reasons.push(`Cloudflare 边缘实测出口 ${exitIp || '未知'}，地区 ${region}，节点 ${coloLabel(colo, colo || '—')}（${String(trace.http || '—')} · TLS ${String(trace.tls || '—')} · WARP ${warp}）`);
  } else if (traceApiDown) {
    reasons.push(report ? `按目标 IP ${report.ip || '—'}（${region}）的多源归属地与风控纯净度评估` : '边缘探测暂不可用，且目标 IP 报告缺失');
  } else if (trace) {
    const nonCf = isNonCfTraceError(traceError);
    reasons.push(
      report
        ? (nonCf
            ? `非 Cloudflare 边缘站点，按目标 IP ${report.ip || '—'}（${region}）归属地与风控特征评估`
            : `按目标 IP ${report.ip || '—'}（${region}）归属地与风控特征评估`)
        : '目标 IP 报告缺失',
    );
  } else {
    reasons.push(report ? `按目标 IP ${report.ip || '—'}（${region}）的多源归属地、ASN 属性与风控纯净度综合评估` : '等待目标 IP 报告数据');
  }

  if (restricted) reasons.push(`出口地区 ${region} 在该平台常见受限清单内（经验参考）`);
  if (report) {
    const purityText = score === null ? '未知' : `${score} 分（${report.purityLabel || '—'}）`;
    reasons.push(`目标 IP 纯净度 ${purityText}${report.asn !== null ? `；ASN ${report.asn}${report.asnName ? `（${report.asnName}）` : ''}` : ''}`);
    if (report.type || hosting) reasons.push(`IP 类型：${report.typeLabel || '未知类型'}${hosting ? '，带机房/托管特征' : ''}`);
    if (report.dnsblListed > 0) reasons.push(`DNSBL 黑名单命中 ${report.dnsblListed} 项`);
  } else if (reportError) {
    reasons.push(`目标 IP 报告不可用：${reportError}`);
  }

  let label;
  if (restricted) label = '所在地区受限';
  else if (!traceOk && !report) label = '无法连接';
  else if (!report || score === null) label = '评估中';
  else {
    let level;
    if (score < 40) level = 'high';
    else if (score < 65) level = 'medium';
    else if (hosting && platform.strict) level = 'medium';
    else level = 'low';
    label = level === 'high' ? '风控风险高' : level === 'medium' ? '可能触发验证' : '适合使用';
  }

  return {
    id: platform.id,
    name: platform.name,
    label,
    tone: PLATFORM_VERDICT_TONES[label] || 'unknown',
    rank: PLATFORM_VERDICT_RANK[label] ?? 99,
    restricted,
    restrictedCodes: platform.restricted,
    note: platform.note || '',
    reasons,
    exitIp,
    exitSource,
    countryCode,
    regionName: region,
    colo,
    coloLabel: colo ? coloLabel(colo, colo) : '',
    traceOk,
    traceError,
    traceApiDown,
    purityScore: score,
    purityLabel: report?.purityLabel || '',
    purityTone: report?.purityTone || 'unknown',
    ipType: report?.type || '',
    ipTypeLabel: report?.typeLabel || '',
    asn: report?.asn ?? null,
    asnName: report?.asnName || '',
  };
}

/** 平台结果排序：风险高在前；同结论按纯净度低→高；再按清单顺序。 */
export function sortPlatformRows(rows) {
  const order = new Map(PLATFORMS.map((p, index) => [p.id, index]));
  return [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const ja = a?.judgement || {};
    const jb = b?.judgement || {};
    const rankDiff = (ja.rank ?? 99) - (jb.rank ?? 99);
    if (rankDiff !== 0) return rankDiff;
    const sa = ja.purityScore === null || ja.purityScore === undefined ? 999 : ja.purityScore;
    const sb = jb.purityScore === null || jb.purityScore === undefined ? 999 : jb.purityScore;
    if (sa !== sb) return sa - sb;
    return (order.get(a?.platform?.id) ?? 99) - (order.get(b?.platform?.id) ?? 99);
  });
}

/* =========================================================================
 * AI 服务清单（/ai）
 * ========================================================================= */

export const AI_SERVICES = Object.freeze([
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    vendor: 'OpenAI',
    domain: 'chatgpt.com',
    homepage: 'https://chatgpt.com/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['chatgpt', 'openai'],
    note: '地区支持与账号政策以 OpenAI 官方为准。',
  },
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    domain: 'claude.ai',
    homepage: 'https://claude.ai/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['claude', 'anthropic'],
    note: 'Anthropic 官方支持地区为权威依据；可到 Claude 环境检测页做本地一致性自查。',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google',
    domain: 'gemini.google.com',
    homepage: 'https://gemini.google.com/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['gemini', 'google-gemini', 'google-ai'],
    note: '可用地区与账号类型相关，以 Google 官方为准。',
  },
  {
    id: 'grok',
    name: 'Grok',
    vendor: 'xAI',
    domain: 'grok.com',
    homepage: 'https://grok.com/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['grok', 'xai', 'x-ai'],
    note: '可用地区以 xAI 官方为准。',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    vendor: 'Perplexity',
    domain: 'www.perplexity.ai',
    homepage: 'https://www.perplexity.ai/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['perplexity', 'perplexity-ai'],
  },
  {
    id: 'poe',
    name: 'Poe',
    vendor: 'Quora',
    domain: 'poe.com',
    homepage: 'https://poe.com/',
    restricted: ['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['poe', 'quora'],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    vendor: 'Anysphere',
    domain: 'cursor.com',
    homepage: 'https://cursor.com/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['cursor', 'anysphere'],
    note: '地区政策相对宽松，主要受制裁与支付渠道影响；以官方为准。',
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    vendor: 'GitHub',
    domain: 'github.com',
    homepage: 'https://github.com/features/copilot',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['copilot', 'github-copilot', 'github'],
    note: '受 GitHub 与模型提供方地区政策共同影响。',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    vendor: 'Mistral AI',
    domain: 'chat.mistral.ai',
    homepage: 'https://chat.mistral.ai/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['mistral', 'mistral-ai', 'la-plateforme'],
    note: '地区政策相对宽松，主要受制裁地区限制；以官方为准。',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    domain: 'chat.deepseek.com',
    homepage: 'https://chat.deepseek.com/',
    restricted: [],
    statusIds: ['deepseek', 'deepseek-ai'],
    note: '中国大陆可直接访问；其他地区是否可用以官方为准（部分地区对 App 有限制）。',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    vendor: 'OpenRouter',
    domain: 'openrouter.ai',
    homepage: 'https://openrouter.ai/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['openrouter'],
    note: '聚合平台，具体模型的可用性还取决于上游提供方政策。',
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    vendor: 'Hugging Face',
    domain: 'huggingface.co',
    homepage: 'https://huggingface.co/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['huggingface', 'hugging-face', 'hf'],
    note: '模型与 Space 的可用性可能因地区与模型许可而异。',
  },
  {
    id: 'midjourney',
    name: 'Midjourney',
    vendor: 'Midjourney',
    domain: 'www.midjourney.com',
    homepage: 'https://www.midjourney.com/',
    restricted: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY'],
    statusIds: ['midjourney'],
    note: '主要依赖 Web 与 Discord 使用，受地区与平台政策影响。',
  },
  {
    id: 'suno',
    name: 'Suno',
    vendor: 'Suno',
    domain: 'suno.com',
    homepage: 'https://suno.com/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['suno', 'suno-ai'],
    note: '地区政策以官方为准。',
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    vendor: 'ElevenLabs',
    domain: 'elevenlabs.io',
    homepage: 'https://elevenlabs.io/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['elevenlabs', 'eleven-labs'],
    note: '地区政策以官方为准。',
  },
  {
    id: 'groq',
    name: 'Groq',
    vendor: 'Groq',
    domain: 'groq.com',
    homepage: 'https://groq.com/',
    restricted: ['IR', 'KP', 'SY', 'CU', 'RU', 'BY'],
    statusIds: ['groq', 'groqcloud'],
    note: '地区政策以官方为准。',
  },
]);

export const AI_VERDICT_LABELS = Object.freeze([
  '推荐使用',
  '可用但风险高',
  '官方轻微故障',
  '评估中等',
  '地区受限',
  '无法连接',
]);

export const AI_VERDICT_TONES = Object.freeze({
  推荐使用: 'good',
  可用但风险高: 'warn',
  官方轻微故障: 'warn',
  评估中等: 'unknown',
  地区受限: 'bad',
  无法连接: 'unknown',
});

const AI_VERDICT_RANK = Object.freeze({
  地区受限: 0,
  无法连接: 1,
  官方轻微故障: 2,
  可用但风险高: 3,
  评估中等: 4,
  推荐使用: 5,
});

export function getAiService(id) {
  return AI_SERVICES.find((s) => s.id === id) || null;
}

/** Claude 对应的服务条目。 */
export function getClaudeService() {
  return getAiService('claude');
}

/* =========================================================================
 * /api/status 解析与官方状态标签
 * ========================================================================= */

const STATUS_INDICATORS = Object.freeze({
  operational: { label: '运行正常', tone: 'good' },
  degraded_performance: { label: '性能下降', tone: 'warn' },
  partial_outage: { label: '部分故障', tone: 'warn' },
  major_outage: { label: '重大故障', tone: 'bad' },
  under_maintenance: { label: '维护中', tone: 'warn' },
  unknown: { label: '状态未知', tone: 'unknown' },
});

function statusServiceList(statusData) {
  if (!statusData || typeof statusData !== 'object') return null;
  if (Array.isArray(statusData.services)) return statusData.services;
  if (Array.isArray(statusData.items)) return statusData.items;
  if (statusData.data && Array.isArray(statusData.data.services)) return statusData.data.services;
  return null;
}

function extractRawIndicator(raw) {
  if (!raw || typeof raw !== 'object') return '';
  const value = raw.indicator ?? raw.status ?? raw.state ?? raw.level ?? raw.health ?? '';
  if (value && typeof value === 'object') return value.indicator ?? value.status ?? value.state ?? '';
  return value;
}

function normalizeIndicator(value) {
  const text = LOW(value).replace(/[\s-]+/g, '_');
  if (!text) return 'unknown';
  if (['operational', 'ok', 'up', 'online', 'normal', 'none', 'good', '正常', '运行正常', '可用', '良好'].includes(text)) return 'operational';
  if (['degraded', 'degraded_performance', 'degradedperformance', 'performance', 'slow', '性能下降', '降级', '性能受损'].includes(text)) return 'degraded_performance';
  if (['partial', 'partial_outage', 'partialoutage', 'minor', 'minor_outage', '部分故障', '部分中断', '轻微故障'].includes(text)) return 'partial_outage';
  if (['major', 'major_outage', 'majoroutage', 'outage', 'down', 'critical', '重大故障', '故障', '中断', '不可用'].includes(text)) return 'major_outage';
  if (['maintenance', 'under_maintenance', 'undermaintenance', '维护中', '维护'].includes(text)) return 'under_maintenance';
  return 'unknown';
}

/** 在 /api/status 结果中按 id / 名称 / 域名匹配某个服务；找不到返回 null。 */
export function findStatusService(statusData, service) {
  const list = statusServiceList(statusData);
  if (!list || !service || typeof service !== 'object') return null;
  const ids = new Set([service.id, ...(Array.isArray(service.statusIds) ? service.statusIds : [])].map(LOW).filter(Boolean));
  const names = new Set([service.name, ...(Array.isArray(service.statusNames) ? service.statusNames : [])].map(LOW).filter(Boolean));
  const domain = normalizeHost(service.domain || '');
  let fallback = null;
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const id = LOW(raw.id ?? raw.slug ?? raw.key ?? '');
    if (id && ids.has(id)) return raw;
    const rawName = LOW(raw.name ?? raw.title ?? '');
    if (rawName) {
      if (names.has(rawName)) return raw;
      for (const name of names) {
        if (name.length >= 4 && (rawName.includes(name) || name.includes(rawName))) {
          if (!fallback) fallback = raw;
        }
      }
    }
    if (!fallback) {
      const hp = normalizeHost(raw.homepage ?? raw.url ?? raw.link ?? '');
      if (hp && domain && (hp === domain || hp.endsWith(`.${domain}`) || domain.endsWith(`.${hp}`))) fallback = raw;
    }
  }
  return fallback;
}

/**
 * 官方状态信息。API 不可用/未收录均返回 available:false（页面应忽略，不影响环境判断）。
 * @param {any} statusData /api/status 响应
 * @param {object} service AI_SERVICES 条目
 */
export function statusInfo(statusData, service) {
  const list = statusServiceList(statusData);
  if (!list) {
    return {
      apiAvailable: false,
      available: false,
      missing: false,
      ok: null,
      indicator: '',
      label: '官方状态暂不可用（已忽略）',
      tone: 'unknown',
      description: '',
      updatedAt: null,
      name: service?.name || '',
      homepage: '',
    };
  }
  const raw = findStatusService(statusData, service);
  if (!raw) {
    return {
      apiAvailable: true,
      available: false,
      missing: true,
      ok: null,
      indicator: '',
      label: '官方状态未收录（已忽略）',
      tone: 'unknown',
      description: '',
      updatedAt: null,
      name: service?.name || '',
      homepage: '',
    };
  }
  const indicator = normalizeIndicator(extractRawIndicator(raw));
  const meta = STATUS_INDICATORS[indicator] || STATUS_INDICATORS.unknown;
  return {
    apiAvailable: true,
    available: true,
    missing: false,
    ok: indicator === 'operational',
    indicator,
    label: meta.label,
    tone: meta.tone,
    description: String(raw.description ?? raw.detail ?? raw.message ?? ''),
    updatedAt: raw.updatedAt ?? raw.updated_at ?? raw.updated ?? raw.time ?? null,
    name: String(raw.name ?? raw.title ?? service?.name ?? ''),
    homepage: String(raw.homepage ?? raw.url ?? ''),
    raw,
  };
}

/**
 * AI 服务可用性评估（经验参考）。
 * @param {object} service AI_SERVICES 条目
 * @param {{trace?: object|null, traceApiDown?: boolean, report?: object|null, reportError?: string, statusData?: any}} evidence
 *   report 为 extractReportSummary() 的结果；statusData 为 /api/status 响应（不可用时传 null）。
 */
export function judgeAiService(service, evidence = {}) {
  const trace = evidence.trace && typeof evidence.trace === 'object' ? evidence.trace : null;
  const traceApiDown = Boolean(evidence.traceApiDown);
  const report = evidence.report && typeof evidence.report === 'object' ? evidence.report : null;
  const reportError = String(evidence.reportError || '');
  const st = statusInfo(evidence.statusData ?? null, service);
  const traceOk = Boolean(trace && trace.ok);
  const traceError = trace && !trace.ok ? String(trace.error || '') : '';
  const nonCf = Boolean(trace && !trace.ok && isNonCfTraceError(traceError));
  const exitIp = traceOk ? String(trace.ip || '') : report ? String(report.ip || '') : '';
  const exitSource = traceOk && trace.ip ? 'trace' : report && report.ip ? 'local' : 'none';
  let countryCode = traceOk ? UP(trace.loc) : '';
  if (!countryCode) countryCode = report ? UP(report.countryCode) : '';
  const region = countryCode ? regionName(countryCode) : '未知';
  const restricted = Boolean(countryCode && Array.isArray(service.restricted) && service.restricted.includes(countryCode));
  const score = report && finiteOrNull(report.purityScore) !== null ? finiteOrNull(report.purityScore) : null;
  const hosting = Boolean(report && report.hosting);
  const colo = traceOk ? String(trace.colo || '') : '';
  const reasons = [];

  if (traceOk) {
    const warp = LOW(trace.warp) === 'on' ? '开启' : LOW(trace.warp) === 'off' ? '关闭' : '未知';
    reasons.push(`Cloudflare 边缘实测出口 ${exitIp || '未知'}，地区 ${region}，节点 ${coloLabel(colo, colo || '—')}（${String(trace.http || '—')} · TLS ${String(trace.tls || '—')} · WARP ${warp}）`);
  } else if (traceApiDown) {
    reasons.push(report ? `按目标 IP ${report.ip || '—'}（${region}）的多源归属地与风控纯净度评估` : '边缘探测暂不可用，且目标 IP 报告缺失');
  } else if (trace) {
    if (nonCf) reasons.push(report ? `非 Cloudflare 边缘站点，按目标 IP ${report.ip || '—'}（${region}）归属地与风控特征评估` : '目标 IP 报告缺失');
    else reasons.push(report ? `按目标 IP ${report.ip || '—'}（${region}）归属地与风控特征评估` : '目标 IP 报告缺失');
  } else {
    reasons.push(report ? `按目标 IP ${report.ip || '—'}（${region}）的多源归属地、ASN 属性与风控纯净度综合评估` : '等待目标 IP 报告数据');
  }

  if (restricted) reasons.push(`出口地区 ${region} 在该服务常见受限清单内（经验参考）`);
  if (report) {
    const purityText = score === null ? '未知' : `${score} 分（${report.purityLabel || '—'}）`;
    reasons.push(`目标 IP 纯净度 ${purityText}${report.asn !== null ? `；ASN ${report.asn}${report.asnName ? `（${report.asnName}）` : ''}` : ''}`);
    if (report.type || hosting) reasons.push(`IP 类型：${report.typeLabel || '未知类型'}${hosting ? '，带机房/托管特征（AI 服务通常更严格）' : ''}`);
    if (report.dnsblListed > 0) reasons.push(`DNSBL 黑名单命中 ${report.dnsblListed} 项`);
  } else if (reportError) {
    reasons.push(`目标 IP 报告不可用：${reportError}`);
  }

  const hasConfirmedOutage = Boolean(st.available && st.ok === false && st.indicator && st.indicator !== 'unknown');
  if (st.available && st.indicator !== 'unknown') {
    reasons.push(`官方状态：${st.label}${st.description ? `（${st.description}）` : ''}`);
  }

  let label;
  if (restricted) {
    label = '地区受限';
  } else if (!traceOk && !report) {
    label = '无法连接';
  } else if (hasConfirmedOutage) {
    label = '官方轻微故障';
  } else if (!traceOk) {
    // 本机视角回退：缺少平台边缘数据，只能依据本机出口报告
    if (score === null) label = '评估中等';
    else if (score < 45 || hosting) label = '可用但风险高';
    else label = '评估中等';
  } else {
    // 平台边缘可达：按纯净度与 IP 类型分级
    if (score === null) label = '评估中等';
    else if (score < 45 || hosting) label = '可用但风险高';
    else if (score < 70) label = '评估中等';
    else label = '推荐使用';
  }

  return {
    id: service.id,
    name: service.name,
    label,
    tone: AI_VERDICT_TONES[label] || 'unknown',
    rank: AI_VERDICT_RANK[label] ?? 99,
    restricted,
    restrictedCodes: service.restricted,
    note: service.note || '',
    reasons,
    exitIp,
    exitSource,
    countryCode,
    regionName: region,
    colo,
    coloLabel: colo ? coloLabel(colo, colo) : '',
    traceOk,
    traceError,
    traceApiDown,
    edgeFallback: !traceOk && Boolean(report),
    nonCf,
    purityScore: score,
    purityLabel: report?.purityLabel || '',
    purityTone: report?.purityTone || 'unknown',
    ipType: report?.type || '',
    ipTypeLabel: report?.typeLabel || '',
    asn: report?.asn ?? null,
    asnName: report?.asnName || '',
    status: st,
  };
}

/** AI 结果排序：风险/故障在前；同结论按纯净度低→高；再按清单顺序。 */
export function sortAiRows(rows) {
  const order = new Map(AI_SERVICES.map((s, index) => [s.id, index]));
  return [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const ja = a?.judgement || {};
    const jb = b?.judgement || {};
    const rankDiff = (ja.rank ?? 99) - (jb.rank ?? 99);
    if (rankDiff !== 0) return rankDiff;
    const sa = ja.purityScore === null || ja.purityScore === undefined ? 999 : ja.purityScore;
    const sb = jb.purityScore === null || jb.purityScore === undefined ? 999 : jb.purityScore;
    if (sa !== sb) return sa - sb;
    return (order.get(a?.service?.id) ?? 99) - (order.get(b?.service?.id) ?? 99);
  });
}

/** 统计各结论数量（用于摘要 chips）。接受 judgement 数组或标签字符串数组。 */
export function summarizeVerdicts(items) {
  const counts = {};
  const toneCounts = { good: 0, warn: 0, bad: 0, unknown: 0 };
  let total = 0;
  for (const item of Array.isArray(items) ? items : []) {
    const label = typeof item === 'string' ? item : String(item?.label || '');
    if (!label) continue;
    total += 1;
    counts[label] = (counts[label] || 0) + 1;
    const tone = typeof item === 'string' ? 'unknown' : String(item?.tone || 'unknown');
    if (tone in toneCounts) toneCounts[tone] += 1;
  }
  return { total, counts, toneCounts };
}

/* =========================================================================
 * Claude：受限地区、常用时区/语言规则
 * ========================================================================= */

/**
 * 常见 Claude 受限/高风险地区（经验整理，非官方完整清单）。
 * 以 Anthropic 官方支持地区列表与服务条款为权威依据；此处不提供绕过方法。
 * 注：契约 §6.1 提到 RO；罗马尼亚为欧盟成员，通常可用，故未列入。
 */
export const CLAUDE_RESTRICTED_CODES = Object.freeze(['CN', 'HK', 'MO', 'RU', 'IR', 'KP', 'SY', 'CU', 'BY']);

export function isClaudeRestricted(code) {
  return CLAUDE_RESTRICTED_CODES.includes(UP(code));
}

export const CLAUDE_REGION_NOTE =
  '常见受限/高风险地区（经验整理）：中国大陆、香港、澳门、俄罗斯、伊朗、朝鲜、叙利亚、古巴、白俄罗斯。非官方完整清单，请以 Anthropic 官方支持地区与条款为准。';

/**
 * 出口国家/地区 → 常用时区、常用语言（经验整理）。
 * 语言只列当地主要官方/常用语言；时区覆盖该国主要时区。
 * 未收录的地区回退为“浏览器时区与出口 IP 归属时区比较”，无法判断时标注未知。
 */
export const COUNTRY_LOCALE_RULES = Object.freeze({
  US: {
    languages: ['en-US', 'en'],
    timezones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu', 'America/Detroit', 'America/Indiana/Indianapolis', 'America/Kentucky/Louisville', 'America/Boise', 'America/Juneau', 'America/Sitka', 'America/Adak', 'America/Nome'],
  },
  CA: {
    languages: ['en-CA', 'en', 'fr-CA', 'fr'],
    timezones: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns', 'America/Regina', 'America/Whitehorse', 'America/Iqaluit', 'America/Moncton'],
  },
  GB: { languages: ['en-GB', 'en'], timezones: ['Europe/London'] },
  IE: { languages: ['en-IE', 'en', 'ga'], timezones: ['Europe/Dublin'] },
  AU: {
    languages: ['en-AU', 'en'],
    timezones: ['Australia/Sydney', 'Australia/Melbourne', 'Australia/Brisbane', 'Australia/Perth', 'Australia/Adelaide', 'Australia/Hobart', 'Australia/Darwin', 'Australia/Lord_Howe', 'Australia/Eucla', 'Australia/Broken_Hill'],
  },
  NZ: { languages: ['en-NZ', 'en', 'mi'], timezones: ['Pacific/Auckland', 'Pacific/Chatham'] },
  SG: { languages: ['en-SG', 'en', 'zh-SG', 'zh-Hans-SG', 'zh', 'ms-SG', 'ta-SG'], timezones: ['Asia/Singapore'] },
  HK: { languages: ['zh-HK', 'zh-Hant-HK', 'zh-Hant', 'zh', 'en-HK', 'en', 'yue'], timezones: ['Asia/Hong_Kong'] },
  MO: { languages: ['zh-MO', 'zh-Hant', 'zh', 'pt', 'en'], timezones: ['Asia/Macau'] },
  TW: { languages: ['zh-TW', 'zh-Hant-TW', 'zh-Hant', 'zh'], timezones: ['Asia/Taipei'] },
  JP: { languages: ['ja-JP', 'ja'], timezones: ['Asia/Tokyo'] },
  KR: { languages: ['ko-KR', 'ko'], timezones: ['Asia/Seoul'] },
  CN: { languages: ['zh-CN', 'zh-Hans-CN', 'zh-Hans', 'zh'], timezones: ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Urumqi'] },
  DE: { languages: ['de-DE', 'de'], timezones: ['Europe/Berlin', 'Europe/Busingen'] },
  FR: { languages: ['fr-FR', 'fr'], timezones: ['Europe/Paris'] },
  NL: { languages: ['nl-NL', 'nl'], timezones: ['Europe/Amsterdam'] },
  ES: { languages: ['es-ES', 'es', 'ca', 'eu', 'gl'], timezones: ['Europe/Madrid', 'Atlantic/Canary'] },
  IT: { languages: ['it-IT', 'it'], timezones: ['Europe/Rome'] },
  PT: { languages: ['pt-PT', 'pt'], timezones: ['Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira'] },
  SE: { languages: ['sv-SE', 'sv'], timezones: ['Europe/Stockholm'] },
  NO: { languages: ['nb-NO', 'nb', 'nn'], timezones: ['Europe/Oslo'] },
  DK: { languages: ['da-DK', 'da'], timezones: ['Europe/Copenhagen'] },
  FI: { languages: ['fi-FI', 'fi', 'sv'], timezones: ['Europe/Helsinki'] },
  PL: { languages: ['pl-PL', 'pl'], timezones: ['Europe/Warsaw'] },
  CH: { languages: ['de-CH', 'de', 'fr-CH', 'fr', 'it-CH', 'it'], timezones: ['Europe/Zurich'] },
  AT: { languages: ['de-AT', 'de'], timezones: ['Europe/Vienna'] },
  BE: { languages: ['nl-BE', 'nl', 'fr-BE', 'fr', 'de-BE', 'de'], timezones: ['Europe/Brussels'] },
  CZ: { languages: ['cs-CZ', 'cs'], timezones: ['Europe/Prague'] },
  RO: { languages: ['ro-RO', 'ro', 'hu'], timezones: ['Europe/Bucharest'] },
  HU: { languages: ['hu-HU', 'hu'], timezones: ['Europe/Budapest'] },
  GR: { languages: ['el-GR', 'el'], timezones: ['Europe/Athens'] },
  BG: { languages: ['bg-BG', 'bg'], timezones: ['Europe/Sofia'] },
  HR: { languages: ['hr-HR', 'hr'], timezones: ['Europe/Zagreb'] },
  SK: { languages: ['sk-SK', 'sk'], timezones: ['Europe/Bratislava'] },
  SI: { languages: ['sl-SI', 'sl'], timezones: ['Europe/Ljubljana'] },
  LT: { languages: ['lt-LT', 'lt'], timezones: ['Europe/Vilnius'] },
  LV: { languages: ['lv-LV', 'lv'], timezones: ['Europe/Riga'] },
  EE: { languages: ['et-EE', 'et'], timezones: ['Europe/Tallinn'] },
  LU: { languages: ['lb', 'fr', 'de'], timezones: ['Europe/Luxembourg'] },
  IS: { languages: ['is-IS', 'is'], timezones: ['Atlantic/Reykjavik'] },
  RS: { languages: ['sr-RS', 'sr'], timezones: ['Europe/Belgrade'] },
  UA: { languages: ['uk-UA', 'uk', 'ru'], timezones: ['Europe/Kyiv', 'Europe/Kiev'] },
  TR: { languages: ['tr-TR', 'tr'], timezones: ['Europe/Istanbul'] },
  IL: { languages: ['he-IL', 'he', 'ar'], timezones: ['Asia/Jerusalem'] },
  AE: { languages: ['ar-AE', 'ar', 'en'], timezones: ['Asia/Dubai'] },
  SA: { languages: ['ar-SA', 'ar'], timezones: ['Asia/Riyadh'] },
  IN: { languages: ['en-IN', 'en', 'hi-IN', 'hi'], timezones: ['Asia/Kolkata', 'Asia/Calcutta'] },
  ID: { languages: ['id-ID', 'id'], timezones: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] },
  MY: { languages: ['ms-MY', 'ms', 'en'], timezones: ['Asia/Kuala_Lumpur'] },
  TH: { languages: ['th-TH', 'th'], timezones: ['Asia/Bangkok'] },
  VN: { languages: ['vi-VN', 'vi'], timezones: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'] },
  PH: { languages: ['en-PH', 'en', 'fil', 'tl'], timezones: ['Asia/Manila'] },
  PK: { languages: ['en-PK', 'en', 'ur'], timezones: ['Asia/Karachi'] },
  BD: { languages: ['bn-BD', 'bn', 'en'], timezones: ['Asia/Dhaka'] },
  KZ: { languages: ['kk-KZ', 'kk', 'ru'], timezones: ['Asia/Almaty', 'Asia/Aqtobe', 'Asia/Atyrau', 'Asia/Oral', 'Asia/Qyzylorda', 'Asia/Qostanay'] },
  BR: {
    languages: ['pt-BR', 'pt'],
    timezones: ['America/Sao_Paulo', 'America/Manaus', 'America/Fortaleza', 'America/Recife', 'America/Bahia', 'America/Belem', 'America/Cuiaba', 'America/Porto_Velho', 'America/Rio_Branco', 'America/Noronha', 'America/Maceio', 'America/Santarem', 'America/Boa_Vista', 'America/Araguaina'],
  },
  MX: {
    languages: ['es-MX', 'es'],
    timezones: ['America/Mexico_City', 'America/Monterrey', 'America/Cancun', 'America/Tijuana', 'America/Chihuahua', 'America/Hermosillo', 'America/Mazatlan', 'America/Merida', 'America/Bahia_Banderas', 'America/Ojinaga', 'America/Matamoros'],
  },
  AR: { languages: ['es-AR', 'es'], timezones: ['America/Argentina/Buenos_Aires', 'America/Argentina/Cordoba', 'America/Argentina/Mendoza', 'America/Argentina/Salta', 'America/Argentina/Tucuman', 'America/Argentina/Ushuaia'] },
  CL: { languages: ['es-CL', 'es'], timezones: ['America/Santiago', 'Pacific/Easter'] },
  CO: { languages: ['es-CO', 'es'], timezones: ['America/Bogota'] },
  ZA: { languages: ['en-ZA', 'en', 'af', 'zu', 'xh'], timezones: ['Africa/Johannesburg'] },
  NG: { languages: ['en-NG', 'en', 'ha', 'ig', 'yo'], timezones: ['Africa/Lagos'] },
  EG: { languages: ['ar-EG', 'ar', 'en'], timezones: ['Africa/Cairo'] },
  RU: {
    languages: ['ru-RU', 'ru'],
    timezones: ['Europe/Moscow', 'Europe/Kaliningrad', 'Europe/Samara', 'Asia/Yekaterinburg', 'Asia/Omsk', 'Asia/Novosibirsk', 'Asia/Barnaul', 'Asia/Tomsk', 'Asia/Novokuznetsk', 'Asia/Krasnoyarsk', 'Asia/Irkutsk', 'Asia/Chita', 'Asia/Yakutsk', 'Asia/Vladivostok', 'Asia/Magadan', 'Asia/Sakhalin', 'Asia/Kamchatka', 'Asia/Anadyr', 'Asia/Srednekolymsk', 'Asia/Ust-Nera', 'Asia/Khandyga'],
  },
});

export const LOCALE_RULE_REGIONS = Object.freeze(Object.keys(COUNTRY_LOCALE_RULES));

/** 规则覆盖的常用时区（去重）。 */
export const COMMON_TIMEZONES = Object.freeze(
  uniqueStrings(Object.values(COUNTRY_LOCALE_RULES).flatMap((rule) => rule.timezones || [])),
);

/** 规则覆盖的常用语言（去重）。 */
export const COMMON_LANGUAGES = Object.freeze(
  uniqueStrings(Object.values(COUNTRY_LOCALE_RULES).flatMap((rule) => rule.languages || [])),
);

const TZ_STATE = Object.freeze({
  match: { label: '一致', tone: 'good' },
  mismatch: { label: '不一致', tone: 'warn' },
  unknown: { label: '无法判断', tone: 'unknown' },
});

const LANG_STATE = Object.freeze({
  match: { label: '一致', tone: 'good' },
  partial: { label: '部分一致', tone: 'info' },
  mismatch: { label: '不一致', tone: 'warn' },
  unknown: { label: '无法判断', tone: 'unknown' },
});

function normalizeLanguages(languages, language) {
  const source = Array.isArray(languages) && languages.length ? languages : language ? [language] : [];
  return uniqueStrings(source);
}

function langBase(tag) {
  return LOW(tag).split(/[-_]/)[0];
}

/**
 * Claude 环境一致性：时区与语言相对出口地区的匹配（经验参考）。
 * @param {{timezone?: string, languages?: string[], language?: string, countryCode?: string, exitTimezone?: string}} input
 *   countryCode 来自出口 IP 报告；exitTimezone 为出口 IP 归属时区（report.geo.timezone，可空）。
 */
export function evaluateClaudeRegion({ timezone = '', languages = [], language = '', countryCode = '', exitTimezone = '' } = {}) {
  const cc = UP(countryCode);
  const rule = cc ? COUNTRY_LOCALE_RULES[cc] || null : null;
  const restricted = isClaudeRestricted(cc);
  const tz = String(timezone || '').trim();
  const exitTz = String(exitTimezone || '').trim();
  const langs = normalizeLanguages(languages, language);
  const region = {
    code: cc,
    name: cc ? regionName(cc) : '未知',
    restricted,
    ruleKnown: Boolean(rule),
    note: restricted ? CLAUDE_REGION_NOTE : '',
  };

  // ---- 时区 ----
  const tzExpected = rule ? [...rule.timezones] : [];
  let tzState = 'unknown';
  let tzDetail = '';
  if (!tz) {
    tzState = 'unknown';
    tzDetail = '未能读取浏览器时区（Intl 不可用或被禁用），无法判断。';
  } else if (rule) {
    if (rule.timezones.includes(tz)) {
      tzState = 'match';
      tzDetail = exitTz && exitTz !== tz
        ? `浏览器时区 ${tz} 与出口 IP 归属时区 ${exitTz} 不同，但同属出口地区（${region.name}）常用时区，按一致处理。`
        : `浏览器时区 ${tz} 属于出口地区（${region.name}）常用时区。`;
    } else if (exitTz && tz === exitTz) {
      tzState = 'match';
      tzDetail = `浏览器时区 ${tz} 与出口 IP 归属时区一致。`;
    } else {
      tzState = 'mismatch';
      tzDetail = `浏览器时区 ${tz} 不在出口地区（${region.name}）常用时区内${exitTz ? `，也与出口 IP 归属时区 ${exitTz} 不一致` : ''}。`;
    }
  } else if (exitTz) {
    tzState = tz === exitTz ? 'match' : 'mismatch';
    tzDetail = tz === exitTz
      ? `浏览器时区 ${tz} 与出口 IP 归属时区一致（未收录该地区规则，按 IP 归属时区比较）。`
      : `浏览器时区 ${tz} 与出口 IP 归属时区 ${exitTz} 不一致（未收录该地区规则，按 IP 归属时区比较）。`;
  } else {
    tzState = 'unknown';
    tzDetail = '未收录该出口地区的时区规则，且出口 IP 报告未提供归属时区，无法判断。';
  }
  const tzMeta = TZ_STATE[tzState];
  const timezoneResult = {
    state: tzState,
    label: tzMeta.label,
    tone: tzMeta.tone,
    actual: tz,
    expected: tzExpected,
    exitTimezone: exitTz,
    detail: tzDetail,
  };

  // ---- 语言 ----
  const langExpected = rule ? [...rule.languages] : [];
  let langState = 'unknown';
  let langDetail = '';
  const primary = langs[0] || '';
  if (!primary) {
    langState = 'unknown';
    langDetail = '未能读取浏览器语言（navigator.languages 为空），无法判断。';
  } else if (!rule) {
    langState = 'unknown';
    langDetail = '未收录该出口地区的语言规则，无法判断浏览器语言与地区是否匹配。';
  } else {
    const primaryMatch = langExpected.some((tag) => LOW(tag) === LOW(primary) || langBase(tag) === langBase(primary));
    if (primaryMatch) {
      langState = 'match';
      langDetail = `浏览器主语言 ${primary} 属于出口地区（${region.name}）常用语言。`;
    } else {
      const matched = langs.find((tag) => langExpected.some((exp) => LOW(exp) === LOW(tag) || langBase(exp) === langBase(tag)));
      if (matched) {
        langState = 'partial';
        langDetail = `浏览器主语言 ${primary} 与出口地区（${region.name}）常用语言不同，但接受语言列表包含 ${matched}，按部分一致处理。`;
      } else {
        langState = 'mismatch';
        langDetail = `浏览器语言（${langs.join(', ')}）未包含出口地区（${region.name}）常用语言（${langExpected.join(', ')}）。`;
      }
    }
  }
  const langMeta = LANG_STATE[langState];
  const languageResult = {
    state: langState,
    label: langMeta.label,
    tone: langMeta.tone,
    actual: langs,
    expected: langExpected,
    detail: langDetail,
  };

  return { region, restricted, timezone: timezoneResult, language: languageResult };
}

/* =========================================================================
 * WebRTC / IPv6 结果判定（基于 lib/webrtc.js、lib/detect.js 的探测结果）
 * ========================================================================= */

/**
 * WebRTC 泄漏判定：发现的公网候选是否与出口 IP 一致。
 * @param {{supported?: boolean, candidates?: object[], errors?: string[], exitIp?: string, exitIpv6?: string}} input
 */
export function evaluateWebrtc({ supported = false, candidates = [], errors = [], exitIp = '', exitIpv6 = '' } = {}) {
  const list = Array.isArray(candidates) ? candidates.filter((c) => c && typeof c === 'object') : [];
  const errs = Array.isArray(errors) ? errors.filter((e) => typeof e === 'string' && e) : [];
  const publicList = list.filter((c) => c.public && !c.mdns && c.ip);
  const publicIps = uniqueStrings(publicList.map((c) => String(c.ip)));
  const exits = uniqueStrings([exitIp, exitIpv6].filter(Boolean).map(String));
  const exitSet = new Set(exits);
  const extra = publicIps.filter((ip) => !exitSet.has(ip));
  const exitMatched = publicIps.filter((ip) => exitSet.has(ip));
  const groupOf = (c) => {
    const groups = Array.isArray(c.groups) && c.groups.length ? c.groups : c.group ? [c.group] : [];
    return groups;
  };
  const domesticCount = list.filter((c) => groupOf(c).includes('domestic')).length;
  const globalCount = list.filter((c) => groupOf(c).includes('global')).length;
  const mdnsCount = list.filter((c) => c.mdns).length;

  let state;
  let label;
  let tone;
  let detail;
  if (!supported) {
    state = 'unsupported';
    label = '不支持 WebRTC';
    tone = 'unknown';
    detail = '当前浏览器不支持 RTCPeerConnection，无法进行 WebRTC 检测；不能据此确认是否泄漏。';
  } else if (!list.length && errs.length) {
    state = 'unknown';
    label = '未取得候选';
    tone = 'unknown';
    detail = 'STUN 探测未返回任何 ICE 候选（可能被浏览器或网络策略拦截）。无法仅凭此确认是否泄漏，请结合泄漏检测页与网络环境判断。';
  } else if (!publicIps.length) {
    state = 'hidden';
    label = '未发现公网候选';
    tone = 'unknown';
    detail = mdnsCount
      ? `候选地址已通过 mDNS 隐藏（${mdnsCount} 条），或仅有本地地址；未发现泄漏迹象，但不能完全排除。`
      : '未发现公网 IP 候选（仅本地地址或未收到候选）；未发现泄漏迹象，但不能完全排除。';
  } else if (!exits.length) {
    state = 'public';
    label = '发现公网候选（出口未知）';
    tone = 'unknown';
    detail = `发现公网候选 ${publicIps.join(', ')}，但未取得出口 IP，无法比对是否泄漏。请确认本机出口后复查。`;
  } else if (extra.length) {
    state = 'leak';
    label = '发现额外公网 IP';
    tone = 'bad';
    detail = `发现与出口（${exits.join(' / ')}）不一致的公网候选：${extra.join(', ')}。这通常意味着真实网络出口经 WebRTC 暴露，可能造成 IP 泄漏。`;
  } else {
    state = 'match';
    label = '候选与出口一致';
    tone = 'good';
    detail = `发现的公网候选（${publicIps.join(', ')}）与当前出口一致，未发现 WebRTC 泄漏。`;
  }

  return {
    state,
    label,
    tone,
    detail,
    supported,
    publicIps,
    extra,
    exitMatched,
    exits,
    candidates: list,
    errors: errs,
    mdnsCount,
    domesticCount,
    globalCount,
  };
}

/**
 * IPv6 判定：是否可用、与 IPv4 出口地区是否一致、是否可能绕过主出口。
 * @param {{ipv6?: string|{ip?:string}|null, ipv4?: string|{ip?:string}|null, ipv6Report?: object|null, report?: object|null}} input
 *   ipv6Report 为 IPv6 地址的 /api/ip 报告（可空）；report 为 IPv4/主出口报告摘要。
 */
export function evaluateIpv6({ ipv6 = null, ipv4 = null, ipv6Report = null, report = null } = {}) {
  const v6 = String(typeof ipv6 === 'object' && ipv6 ? ipv6.ip || '' : ipv6 || '').trim();
  const v4 = String(report?.ip || (typeof ipv4 === 'object' && ipv4 ? ipv4.ip || '' : ipv4 || '')).trim();
  const v4Country = UP(report?.countryCode || '');
  const v6Report = ipv6Report && typeof ipv6Report === 'object' ? extractReportSummary(ipv6Report) : null;
  const v6Country = v6Report ? UP(v6Report.countryCode || '') : '';

  if (!v6) {
    return {
      available: false,
      state: 'unavailable',
      label: '未检测到 IPv6',
      tone: 'unknown',
      risk: false,
      riskTone: 'info',
      detail: '未探测到可用的公网 IPv6 地址（当前仅使用 IPv4 出口）；不构成 IPv6 泄漏。',
      ipv6: '',
      ipv4: v4,
      v6Country: '',
      v4Country,
      v6Region: '',
      v4Region: v4Country ? regionName(v4Country) : '',
      ipv6Report: null,
    };
  }

  const v6Region = v6Country ? regionName(v6Country) : '';
  const v4Region = v4Country ? regionName(v4Country) : '';
  const v6Restricted = isClaudeRestricted(v6Country);
  const v4Restricted = isClaudeRestricted(v4Country);

  let state;
  let label;
  let tone;
  let detail;
  let risk = false;
  let riskTone = 'info';

  if (v6Country && v4Country && v6Country !== v4Country) {
    state = 'mismatch';
    label = 'IPv6 出口与 IPv4 不一致';
    tone = 'bad';
    detail = `IPv6 出口 ${v6} 归属 ${v6Region}，而 IPv4/主出口归属 ${v4Region}；部分服务可能经 IPv6 访问并看到不同地区。`;
    risk = true;
    riskTone = v6Restricted && !v4Restricted ? 'bad' : 'warn';
  } else if (v6Country && v4Country && v6Country === v4Country) {
    state = 'match';
    label = 'IPv6 与 IPv4 出口地区一致';
    tone = 'good';
    detail = `IPv6（${v6}）与 IPv4/主出口同属 ${v4Region}，未发现 IPv6 出口不一致。`;
  } else if (!v6Report) {
    state = 'unknown';
    label = 'IPv6 可用（归属未知）';
    tone = 'unknown';
    detail = '已获得公网 IPv6 地址，但未能取得其归属报告；无法与 IPv4 出口比对，请结合 IPv6 检测页确认出口地区。';
  } else if (v6Country && !v4Country) {
    state = 'available';
    label = 'IPv6 可用';
    tone = 'unknown';
    detail = `IPv6 出口 ${v6} 归属 ${v6Region}；IPv4/主出口地区未知，无法比对。`;
    if (v6Restricted) {
      risk = true;
      riskTone = 'warn';
      detail += ' 该 IPv6 出口地区在常见受限/高风险清单内。';
    }
  } else {
    state = 'available';
    label = 'IPv6 可用';
    tone = 'unknown';
    detail = `已获得公网 IPv6 地址 ${v6}；出口归属信息不足，无法与 IPv4 比对。`;
  }

  return {
    available: true,
    state,
    label,
    tone,
    risk,
    riskTone,
    detail,
    ipv6: v6,
    ipv4: v4,
    v6Country,
    v4Country,
    v6Region,
    v4Region,
    ipv6Report: v6Report,
  };
}

/* =========================================================================
 * 本地近似指纹摘要（不引外链库，不联网、不上传）
 * ========================================================================= */

function fnv1a32(input) {
  const text = String(input ?? '');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * 把 collectFingerprint() 的关键字段整理成本地近似指纹摘要。
 * @param {object|null} fp
 */
export function fingerprintDigest(fp) {
  const f = fp && typeof fp === 'object' ? fp : {};
  const screen = f.screen && typeof f.screen === 'object' ? f.screen : {};
  const webgl = f.webgl && typeof f.webgl === 'object' ? f.webgl : {};
  const langs = Array.isArray(f.languages) && f.languages.length ? f.languages : f.language ? [f.language] : [];
  const parts = [
    { key: 'canvas', label: 'Canvas 指纹', value: f.canvasHash ? String(f.canvasHash) : '未取到' },
    { key: 'webgl', label: 'WebGL 渲染器', value: [webgl.vendor, webgl.renderer].filter(Boolean).join(' · ') || '未取到' },
    { key: 'timezone', label: '时区', value: f.timezone ? String(f.timezone) : '未取到' },
    { key: 'languages', label: '语言', value: langs.length ? langs.join(', ') : '未取到' },
    { key: 'screen', label: '屏幕', value: screen.width ? `${screen.width}×${screen.height} @${f.dpr ?? '—'}x` : '未取到' },
    { key: 'hardware', label: '硬件/平台', value: `${f.cores ?? '—'} 核 · ${f.memory ?? '—'} GB · ${f.platform || '未知平台'}` },
  ];
  const source = parts.map((p) => `${p.key}=${p.value}`).join('|');
  const digest = fnv1a32(source);
  return {
    digest,
    parts,
    note: '本地近似指纹摘要：仅由上述本机字段做 FNV-1a 哈希得到，不联网、不上传；与 FingerprintJS 等商业指纹库的算法和结果无关。',
  };
}

/* =========================================================================
 * Claude 综合评估
 * ========================================================================= */

/**
 * Claude 使用环境综合评估（经验参考）。
 * @param {{
 *   env?: object|null,
 *   webrtc?: object|null,
 *   ipv6?: object|null,
 *   report?: object|null,
 *   reportError?: string,
 *   status?: object|null,
 *   traceApiDown?: boolean,
 * }} input
 *   env 为 evaluateClaudeRegion() 结果；report 为 extractReportSummary() 结果；
 *   status 为 statusInfo(statusData, getClaudeService()) 结果。
 */
export function evaluateClaudeOverall({ env = null, webrtc = null, ipv6 = null, report = null, reportError = '', status = null, traceApiDown = false } = {}) {
  const region = env?.region || { code: '', name: '未知', restricted: false, ruleKnown: false, note: '' };
  const tz = env?.timezone || { state: 'unknown', label: '无法判断', tone: 'unknown', detail: '未执行时区判断。' };
  const lang = env?.language || { state: 'unknown', label: '无法判断', tone: 'unknown', detail: '未执行语言判断。' };
  const risks = [];
  const infos = [];
  const advices = [];
  const addRisk = (tone, label, detail) => risks.push({ tone, label, detail });
  const addInfo = (label, detail, tone = 'info') => infos.push({ tone, label, detail });

  if (region.restricted) {
    addRisk('bad', `出口位于常见受限/高风险地区：${region.name}`, `出口地区 ${region.name}（${region.code}）在常见 Claude 受限/高风险地区清单内（经验参考，非官方完整清单）。`);
  }

  if (tz.state === 'mismatch') addRisk('warn', '时区与出口地区不一致', tz.detail);
  else if (tz.state === 'unknown') addInfo('时区一致性无法判断', tz.detail);
  if (lang.state === 'mismatch') addRisk('warn', '语言与出口地区不一致', lang.detail);
  else if (lang.state === 'partial') addInfo('语言仅部分一致', lang.detail);
  else if (lang.state === 'unknown') addInfo('语言一致性无法判断', lang.detail);

  if (webrtc) {
    if (webrtc.state === 'leak') addRisk('bad', 'WebRTC 暴露额外公网 IP', webrtc.detail);
    else if (webrtc.state === 'match') addInfo('WebRTC 候选与出口一致', webrtc.detail);
    else addInfo(webrtc.label, webrtc.detail);
  } else {
    addInfo('WebRTC 未检测', '未执行或未能完成 WebRTC 探测。');
  }

  if (ipv6) {
    if (ipv6.risk) addRisk(ipv6.riskTone === 'bad' ? 'bad' : 'warn', ipv6.label, ipv6.detail);
    else if (ipv6.available && ipv6.state === 'match') addInfo('IPv6 与 IPv4 出口地区一致', ipv6.detail);
    else addInfo(ipv6.label, ipv6.detail);
  }

  if (report) {
    const score = finiteOrNull(report.purityScore);
    if (score !== null && score < 45) {
      addRisk('warn', `出口 IP 纯净度偏低（${score} 分）`, `本机出口 ${report.ip || '—'} 纯净度 ${score} 分（${report.purityLabel || '—'}），可能更容易触发验证码或风控。`);
    } else if (report.hosting) {
      addRisk('warn', `出口为机房/托管 IP（${report.typeLabel || report.type || '—'}）`, 'AI 服务对机房/托管 IP 通常更严格，可能更容易触发人机验证；如条件允许，优先使用住宅/家宽出口。');
    } else if (score !== null && score < 70) {
      addInfo(`出口纯净度一般（${score} 分）`, `本机出口 ${report.ip || '—'} 纯净度 ${score} 分（${report.purityLabel || '—'}）。`);
    } else if (score !== null) {
      addInfo(`出口纯净度良好（${score} 分）`, `本机出口 ${report.ip || '—'} 纯净度 ${score} 分（${report.purityLabel || '—'}）。`);
    }
    if (report.proxyFlag || report.vpnFlag || report.torFlag) {
      addRisk('warn', '出口命中代理/VPN/Tor 风险标记', `公开风险源对本机出口 ${report.ip || '—'} 标记了代理/VPN/Tor 特征，可能提高风控概率（仅供参考）。`);
    }
    if (report.dnsblListed > 0) {
      addRisk('warn', `出口命中 DNSBL 黑名单 ${report.dnsblListed} 项`, '出口 IP 出现在公开黑名单中，可能提高验证码与拦截概率。');
    }
  } else if (reportError) {
    addInfo('本机 /api/ip 报告不可用', reportError);
  }

  if (status && status.available) {
    if (status.ok === false) addInfo(`Claude 官方状态：${status.label}`, status.description || '官方状态显示异常，登录/服务问题可能来自官方侧。', status.tone === 'bad' ? 'warn' : 'info');
    else addInfo(`Claude 官方状态：${status.label}`, '官方状态正常。', 'good');
  } else {
    addInfo('Claude 官方状态暂不可用', status?.label || '未取得官方状态或未收录（已忽略，不影响环境判断）。');
  }

  if (traceApiDown) addInfo('边缘探测接口暂不可用', '未取得平台边缘出口数据；本页基于本机出口报告与本地采集评估。');

  // ---- 建议 ----
  if (region.restricted) advices.push('该出口地区属于常见受限/高风险地区：请遵守 Anthropic 服务条款与地区政策；本页仅提供检测与自查，不提供、也不建议任何绕过地区限制的做法。');
  if (tz.state === 'mismatch') advices.push('如长期在出口地区使用，可将系统/浏览器时区调整为当地常用时区；短期访问或出差可不调整。');
  if (lang.state === 'mismatch') advices.push('如长期在出口地区使用，可将浏览器语言调整为当地常用语言；仅 Accept-Language 与地区不一致通常不是硬性风控项。');
  if (webrtc && webrtc.state === 'leak') advices.push('WebRTC 暴露了额外公网 IP：可在浏览器或扩展中限制 WebRTC 候选暴露，关闭相关扩展后到泄漏检测页复查。');
  else if (webrtc && webrtc.state !== 'match' && webrtc.state !== 'unsupported') advices.push('WebRTC 未发现公网候选或无法确认：如需确认是否泄漏，请到 WebRTC 泄漏检测页复查。');
  if (ipv6 && ipv6.risk) advices.push('IPv6 出口与 IPv4 不一致：如不需要 IPv6，可在系统/路由器层关闭，避免部分服务经 IPv6 看到不同地区。');
  if (report && ((finiteOrNull(report.purityScore) !== null && finiteOrNull(report.purityScore) < 45) || report.hosting)) advices.push('优先使用住宅/家宽或可信出口，可降低验证码与风控概率。');
  if (status && status.available && status.ok === false) advices.push('官方状态异常时，登录或服务问题可能来自官方侧，请以官方状态页为准。');
  advices.push('以上为本地采集与公开数据的经验性参考，非 Anthropic 官方判定；地区限制与风控策略可能随时变化，请以官方支持地区与条款为准。');

  const hasRegion = Boolean(region.code);
  const bad = risks.some((r) => r.tone === 'bad');
  const warn = risks.some((r) => r.tone === 'warn');
  let tone;
  let label;
  let detail;
  if (region.restricted) {
    tone = 'bad';
    label = '出口位于常见受限/高风险地区';
    detail = `出口地区为 ${region.name}（${region.code}），在常见 Claude 受限/高风险清单内；该结论为经验参考，非官方判定。`;
  } else if (!hasRegion) {
    tone = bad ? 'bad' : 'unknown';
    label = bad ? '存在高风险项（经验参考）' : '出口信息不足，无法综合判断';
    detail = bad ? '发现高风险项，请查看下方风险列表与建议。' : '未能确定出口地区（/api/ip 报告与出口探测不可用），时区、语言与地区一致性无法判断；其余本地项目仅供参考。';
  } else if (bad) {
    tone = 'bad';
    label = '存在高风险项（经验参考）';
    detail = '发现高风险项，请查看下方风险列表与建议。';
  } else if (warn) {
    tone = 'warn';
    label = '存在需注意的不一致项';
    detail = '发现一项或多项不一致/风险信号，多数可通过调整环境解决；请查看下方风险列表。';
  } else {
    tone = 'good';
    label = '未发现明显环境不一致';
    detail = '时区、语言、WebRTC、IPv6 与出口纯净度未发现明显风险；仍以官方判定为准。';
  }

  return {
    tone,
    label,
    detail,
    restricted: Boolean(region.restricted),
    risks,
    infos,
    advices,
    region,
    factors: { timezone: tz, language: lang, webrtc, ipv6 },
    status: status || null,
  };
}

/* =========================================================================
 * 固定说明文案（页面复用）
 * ========================================================================= */

export const NON_OFFICIAL_NOTE = '以上判定为基于公开数据与经验的参考结论，非服务官方判定；地区限制与风控策略可能随时变化，请以官方条款与支持地区为准。';
export const NO_BYPASS_NOTE = '本页仅用于检测与自查，不提供任何绕过地区限制或风控的操作。';
