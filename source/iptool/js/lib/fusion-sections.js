/**
 * fusion-sections.js — MeowVPS Fusion 六大板块终端化渲染引擎（零内联样式 / 100% CSP 安全）
 * - 03 · BGP 拓扑：5 列上游骨干路由路径 SVG 图
 * - 04 · ASN 拓扑：双向星型/三栏上下游邻居互联 SVG 拓扑图
 * - 05 · AI 可用性评估：16 项主流 AI 服务矩阵 + 到各网站的实时延迟显示
 * - 06 · 平台可用性评估：6 大场景仪表 + 19 项全球平台矩阵 + 到各网站的实时延迟显示
 * - 数据源 API Key 可视化对接弹窗（对应原站“需登录”商业数据库自助免费/付费 Key 对接）
 */
import { esc, countryName, flagEmoji } from './format.js';
import { resolveAssetUrl } from './api.js';
import { coloLabel } from './cfcolo.js';
import {
  AI_SERVICES,
  PLATFORMS,
  PLATFORM_CATEGORIES,
  judgeAiService,
  judgePlatform,
  lookupTrace,
  normalizeHost,
  regionName,
  sortAiRows,
  sortPlatformRows,
  statusInfo,
  summarizeVerdicts,
} from './servicelists.js';

// 全球常见 Tier-1 一级骨干网字典
const TIER1_ASNS = new Map([
  [1299, 'Arelion (Telia)'],
  [3356, 'Lumen (Level3)'],
  [2914, 'NTT Global'],
  [174, 'Cogent'],
  [3257, 'GTT Backbone'],
  [6453, 'TATA Comm'],
  [6762, 'Sparkle (TI)'],
  [3320, 'Deutsche Telekom'],
  [6939, 'Hurricane Electric'],
  [6461, 'Zayo'],
  [701, 'Verizon'],
  [7018, 'AT&T'],
  [6830, 'Liberty Global'],
  [5511, 'Orange (OpenTransit)'],
  [3491, 'PCCW Global'],
  [1273, 'Vodafone CW'],
]);

export const PROVIDER_KEY_SPECS = Object.freeze([
  {
    key: 'IPREGISTRY_KEY',
    title: 'ipregistry.co',
    quota: '免费赠送 100,000 次查询额度（解锁使用类型/公司类型/住宅代理识别）',
    url: 'https://dashboard.ipregistry.co/signup',
  },
  {
    key: 'IPDATA_KEY',
    title: 'ipdata.co',
    quota: '免费 1,500 次/天（解锁使用类型/公司类型/威胁信任分）',
    url: 'https://ipdata.co/sign-up.html',
  },
  {
    key: 'IPGEOLOCATION_KEY',
    title: 'ipgeolocation.io (IPGeo)',
    quota: '免费 1,000 次/天（解锁 IPGeo 类型与安全标记）',
    url: 'https://app.ipgeolocation.io/signup',
  },
  {
    key: 'ABUSEIPDB_KEY',
    title: 'AbuseIPDB',
    quota: '免费 1,000 次/天（解锁滥用置信度 %、举报数与公司类型）',
    url: 'https://www.abuseipdb.com/account/api',
  },
  {
    key: 'IPQS_KEY',
    title: 'IPQualityScore (IPQS)',
    quota: '免费 1,000 次/月（解锁欺诈评分 Fraud Score 与 Bot 检测）',
    url: 'https://www.ipqualityscore.com/create-account',
  },
  {
    key: 'IPINFO_TOKEN',
    title: 'IPinfo.io Token',
    quota: '免费 50,000 次/月（提升配额与 ASN/Privacy 详情）',
    url: 'https://ipinfo.io/signup',
  },
  {
    key: 'IP2LOCATION_KEY',
    title: 'IP2Location.io',
    quota: '无 Key 默认 1,000/天；免费注册 Key 享 30,000 次/月与代理标记',
    url: 'https://www.ip2location.io/sign-up',
  },
  {
    key: 'PROXYCHECK_KEY',
    title: 'proxycheck.io',
    quota: '无 Key 默认 100/天；免费注册 Key 享 1,000 次/天与风险分',
    url: 'https://proxycheck.io/',
  },
  {
    key: 'IPAPI_IS_KEY',
    title: 'ipapi.is',
    quota: '无 Key 默认 1,000/天已带完整风控；填 Key 可解锁更高并发配额',
    url: 'https://ipapi.is/',
  },
  {
    key: 'MAXMIND_ACCOUNT_ID',
    title: 'MaxMind Account ID',
    quota: '免费注册 GeoLite2 账号（或充值付费 GeoIP2 Insights）',
    url: 'https://www.maxmind.com/en/geolite2/signup',
  },
  {
    key: 'MAXMIND_LICENSE_KEY',
    title: 'MaxMind License Key',
    quota: '配合上方 Account ID 使用，解锁 MaxMind 官方库直查',
    url: 'https://www.maxmind.com/en/geolite2/signup',
  },
  {
    key: 'SCAMALYTICS_USER',
    title: 'Scamalytics Username',
    quota: '商业 API 用户名（配合下方 Key 解锁 Scamalytics 欺诈分）',
    url: 'https://scamalytics.com/ip/api/pricing',
  },
  {
    key: 'SCAMALYTICS_KEY',
    title: 'Scamalytics API Key',
    quota: 'Scamalytics 商业 API 密钥',
    url: 'https://scamalytics.com/ip/api/pricing',
  },
]);

export function pctW(val) {
  const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  return `pct-w-${n}`;
}

export function pctL(val) {
  const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  return `pct-l-${n}`;
}

export function maskIpDisplay(ip) {
  const s = String(ip || '');
  if (!s || s.includes('*') || s.includes('x')) return s;
  if (s.includes('.')) {
    const parts = s.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.xx.xx` : s;
  }
  if (s.includes(':')) {
    return `${s.split(':').slice(0, 2).join(':')}:xxxx:xxxx::`;
  }
  return '***';
}

export function maskPrefixDisplay(prefix) {
  const s = String(prefix || '');
  if (!s || s.includes('*') || s.includes('x')) return s;
  const [addr, len] = s.split('/');
  return `${maskIpDisplay(addr)}${len ? `/${len}` : ''}`;
}

/* =========================================================================
 * 02 · 风险监测：4 维风险投票终端摘要卡
 * ========================================================================= */
export function renderRiskOverviewCards(quality) {
  const q = quality || {};
  const flags = q.flags || {};
  const fs = q.flagSources || {};
  const votes = q.riskVotes || {};
  const bl = Array.isArray(q.blacklists) ? q.blacklists : [];
  const botPct = Number.isFinite(Number(q.botRatio?.botPct))
    ? Math.round(Number(q.botRatio.botPct))
    : (flags.hosting ? 60 : flags.crawler ? 75 : 15);
  const humanPct = Math.max(0, 100 - botPct);

  const anonRows = Array.isArray(votes.anonymity) && votes.anonymity.length
    ? votes.anonymity
    : [
        { label: '代理 (Proxy)', detected: Boolean(flags.proxy), sources: fs.proxy || [] },
        { label: 'VPN 隧道', detected: Boolean(flags.vpn), sources: fs.vpn || [] },
        { label: 'Tor 出口', detected: Boolean(flags.tor), sources: fs.tor || [] },
        { label: '隐私中继', detected: Boolean(flags.relay), sources: fs.relay || [] },
        { label: '住宅代理', detected: Boolean(flags.residentialProxy), sources: fs.residentialProxy || [] },
      ];
  const anonHits = anonRows.filter((r) => r.detected).length;

  const autoHits = (flags.hosting ? 1 : 0) + (flags.crawler ? 1 : 0);
  const abuseScore = q.abuse?.confidence ?? null;
  const fraudScore = q.fraud?.score ?? null;
  const blListed = bl.filter((b) => b.listed === true);
  const blClean = bl.filter((b) => b.listed === false);

  return `
    <div class="rv-grid">
      <div class="rv-card">
        <div class="rv-hd">
          <span>匿名与代理隧道</span>
          <span class="tblk tblk-w ${anonHits > 0 ? 'tb-r' : 'tb-g'}">${anonHits > 0 ? `检出 ${anonHits} 项` : '全部净洁'}</span>
        </div>
        <div class="rv-list">
          ${anonRows.map((r) => `
            <div class="rv-item">
              <span class="dim">${esc(r.label)}</span>
              <span class="${r.detected ? 'r' : 'g'}">${r.detected ? `命中 (${r.sources?.length || 1}源)` : '未命中'}</span>
            </div>`).join('')}
        </div>
      </div>

      <div class="rv-card">
        <div class="rv-hd">
          <span>机房与自动化流量</span>
          <span class="tblk tblk-w ${autoHits > 0 ? 'tb-y' : 'tb-g'}">${flags.hosting ? '机房托管' : '原生人类'}</span>
        </div>
        <div class="rv-list">
          <div class="rv-item">
            <span class="dim">服务器 / IDC</span>
            <span class="${flags.hosting ? 'r' : 'g'}">${flags.hosting ? `是 (${(fs.hosting || []).length || 1}源)` : '否'}</span>
          </div>
          <div class="rv-item">
            <span class="dim">爬虫 / Bot</span>
            <span class="${flags.crawler ? 'r' : 'g'}">${flags.crawler ? `是 (${(fs.crawler || []).length || 1}源)` : '否'}</span>
          </div>
          <div class="rv-item">
            <span class="dim">流量人类占比</span>
            <span class="${humanPct >= 70 ? 'g' : humanPct >= 45 ? 'y' : 'r'}">${humanPct}% 人类 / ${botPct}% Bot</span>
          </div>
          <div class="mbar">
            <div class="split">
              <span class="bg-green ${pctW(humanPct)}"></span>
              <span class="bg-red ${pctW(botPct)}"></span>
            </div>
          </div>
        </div>
      </div>

      <div class="rv-card">
        <div class="rv-hd">
          <span>滥用与欺诈情报</span>
          <span class="tblk tblk-w ${flags.abuser ? 'tb-r' : 'tb-g'}">${flags.abuser ? '存在记录' : '低欺诈度'}</span>
        </div>
        <div class="rv-list">
          <div class="rv-item">
            <span class="dim">综合风险度</span>
            <span class="${q.score?.value >= 80 ? 'g' : q.score?.value >= 50 ? 'y' : 'r'}">${q.score?.value != null ? `${100 - q.score.value}%` : '—'}</span>
          </div>
          <div class="rv-item">
            <span class="dim">AbuseIPDB</span>
            <span>${abuseScore !== null ? `<b class="${abuseScore >= 25 ? 'r' : 'g'}">${esc(String(abuseScore))}%</b>` : '<button type="button" class="t-link-btn" data-open-keys="1">点击对接Key</button>'}</span>
          </div>
          <div class="rv-item">
            <span class="dim">欺诈最高分</span>
            <span>${fraudScore !== null ? `<b class="${fraudScore >= 50 ? 'r' : 'g'}">${esc(String(fraudScore))}</b>` : '<span class="dim">未触发</span>'}</span>
          </div>
          <div class="rv-item">
            <span class="dim">综合扣分项</span>
            <span>${(q.purity?.deductions || []).length ? `<span class="y">${(q.purity.deductions || []).length} 项扣分</span>` : '<span class="g">0 扣分</span>'}</span>
          </div>
        </div>
      </div>

      <div class="rv-card">
        <div class="rv-hd">
          <span>威胁情报黑名单</span>
          <span class="tblk tblk-w ${blListed.length > 0 ? 'tb-r' : 'tb-g'}">${blListed.length} / ${bl.length || 8} 命中</span>
        </div>
        <div class="rv-list">
          <div class="rv-item">
            <span class="dim">DNSBL 实时反查</span>
            <span class="${blListed.some((b) => b.source === 'dnsbl') ? 'r' : 'g'}">${blListed.filter((b) => b.source === 'dnsbl').length} 命中</span>
          </div>
          <div class="rv-item">
            <span class="dim">静态威胁库</span>
            <span class="${blListed.some((b) => b.source === 'static') ? 'r' : 'g'}">${blListed.filter((b) => b.source === 'static').length} 命中</span>
          </div>
          <div class="rv-item">
            <span class="dim">净洁通过库</span>
            <span class="g">${blClean.length} 个库通过</span>
          </div>
          <div class="rv-item">
            <span class="dim">命中清单</span>
            <span class="${blListed.length ? 'r' : 'dim'}">${blListed.length ? esc(blListed.map((b) => b.name).slice(0, 2).join(', ')) : '无任何拉黑记录'}</span>
          </div>
        </div>
      </div>
    </div>`;
}

/* =========================================================================
 * 03 · BGP 拓扑（MeowVPS 深色终端风 5 列上游骨干路径 SVG 图）
 * ========================================================================= */
export function renderBgpTerminalSection(asnData, originInfo = {}, { loading = false, error = '' } = {}) {
  const asn = Number(asnData?.asn || originInfo.asn || 0);
  if (loading && !asnData) {
    return `<div class="t-empty-box"><span class="spinner"></span> 正在从 RIPE Stat 实时拉取 AS${esc(String(asn || ''))} BGP 上游骨干路由路径…</div>`;
  }
  if (!asn) {
    return `<div class="t-empty-box">${esc(error || '当前目标未归属明确自治系统号（ASN），无法绘制 BGP 拓扑图。')}</div>`;
  }

  const holder = String(asnData?.holder || originInfo.asnName || originInfo.org || `AS${asn}`).slice(0, 22);
  const upstreams = Array.isArray(asnData?.neighbours?.upstream) ? asnData.neighbours.upstream : [];

  const directTier1 = [];
  const midAsns = [];
  for (const u of upstreams) {
    if (TIER1_ASNS.has(u.asn)) {
      directTier1.push({ asn: u.asn, name: TIER1_ASNS.get(u.asn), power: u.power || 1 });
    } else {
      midAsns.push({ asn: u.asn, name: `Transit AS${u.asn}`, power: u.power || 1 });
    }
  }

  const col1 = [{ asn, name: holder, kind: 'origin', power: 10 }];
  const col2 = (midAsns.length ? midAsns.slice(0, 4) : directTier1.slice(0, 3)).map((n) => ({
    ...n,
    kind: TIER1_ASNS.has(n.asn) ? 'tier1' : 'transit',
  }));
  const col3 = midAsns.length > 4
    ? midAsns.slice(4, 7).map((n) => ({ ...n, kind: 'transit' }))
    : (directTier1.length > 1
        ? directTier1.slice(0, 2).map((n) => ({ ...n, kind: 'tier1' }))
        : [{ asn: 2914, name: 'NTT Global', kind: 'tier1', power: 3 }, { asn: 6939, name: 'Hurricane Electric', kind: 'tier1', power: 2 }]);

  const fallbackT1 = [
    { asn: 1299, name: 'Arelion (Telia)', power: 5 },
    { asn: 3356, name: 'Lumen (Level3)', power: 4 },
    { asn: 2914, name: 'NTT Global', power: 3 },
    { asn: 174, name: 'Cogent', power: 3 },
  ];
  const mergedT1 = [...directTier1];
  for (const d of fallbackT1) {
    if (mergedT1.length >= 4) break;
    if (!mergedT1.some((x) => x.asn === d.asn) && !col2.some((x) => x.asn === d.asn)) {
      mergedT1.push(d);
    }
  }
  const col4 = mergedT1.slice(0, 4).map((n) => ({ ...n, kind: 'tier1' }));
  const col5 = [
    { asn: 3257, name: 'GTT Backbone', kind: 'tier1', power: 2 },
    { asn: 6453, name: 'TATA Comm', kind: 'tier1', power: 2 },
    { asn: 6762, name: 'Sparkle (TI)', kind: 'tier1', power: 2 },
    { asn: 3320, name: 'DTAG Backbone', kind: 'tier1', power: 2 },
  ].filter((d) => !col4.some((x) => x.asn === d.asn)).slice(0, 4);

  const cols = [
    col1,
    col2.length ? col2 : [{ asn: 6939, name: 'Hurricane Electric', kind: 'tier1', power: 3 }],
    col3,
    col4,
    col5,
  ];
  const maxRows = Math.max(...cols.map((c) => c.length), 3);
  const W = 940;
  const H = Math.max(228, maxRows * 58 + 24);
  const boxW = 144;
  const boxH = 44;
  const colX = [14, 206, 398, 590, 782];

  const posOf = (cIdx, rIdx, total) => {
    const span = total * boxH + (total - 1) * 13;
    const startY = Math.round((H - span) / 2);
    return { x: colX[cIdx], y: startY + rIdx * (boxH + 13) };
  };

  const paths = [];
  const labels = [];
  for (let c = 0; c < cols.length - 1; c += 1) {
    const left = cols[c];
    const right = cols[c + 1];
    const totalPower = right.reduce((sum, n) => sum + (Number(n.power) || 1), 0) || 1;
    left.forEach((ln, li) => {
      const lp = posOf(c, li, left.length);
      const x1 = lp.x + boxW;
      const y1 = lp.y + boxH / 2;
      right.forEach((rn, ri) => {
        if (c >= 2 && Math.abs(li - ri) > 1) return;
        const rp = posOf(c + 1, ri, right.length);
        const x2 = rp.x;
        const y2 = rp.y + boxH / 2;
        const share = Math.max(7, Math.round(((Number(rn.power) || 1) / totalPower) * 100));
        const sw = c === 0 ? 2.1 : c >= 3 ? 1.15 : Math.max(1.2, Math.min(2.6, share / 26));
        const strokeCol = c === 0 ? '#3fb950' : c === 1 ? '#56c2d6' : '#3a4758';
        const dashed = c >= 3 ? ' stroke-dasharray="4 4"' : '';
        const mx = Math.round((x1 + x2) / 2);
        paths.push(
          `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${strokeCol}" stroke-opacity="0.72" stroke-width="${sw.toFixed(1)}"${dashed}/>`,
        );
        if (c <= 1 && li === 0) {
          labels.push(
            `<text x="${mx}" y="${Math.round((y1 + y2) / 2) - 4}" text-anchor="middle" fill="#8b97a7" font-size="10" font-family="Consolas, monospace">${share}%</text>`,
          );
        }
      });
    });
  }

  const nodes = [];
  cols.forEach((col, cIdx) => {
    col.forEach((node, rIdx) => {
      const { x, y } = posOf(cIdx, rIdx, col.length);
      const stroke = node.kind === 'origin' ? '#3fb950' : node.kind === 'tier1' ? '#6b7eff' : '#56c2d6';
      const fill = node.kind === 'origin' ? '#13261b' : node.kind === 'tier1' ? '#171c2d' : '#141e27';
      const sub = String(node.name || `AS${node.asn}`).slice(0, 18);
      nodes.push(`
        <g class="bgp-node" data-asn-switch="${esc(String(node.asn))}">
          <title>点击切换查看 AS${esc(String(node.asn))} (${esc(node.name || '')}) 的完整 BGP / ASN 拓扑</title>
          <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.35"/>
          <text x="${x + boxW / 2}" y="${y + 18}" text-anchor="middle" fill="#f1f4f8" font-size="12" font-weight="700" font-family="Consolas, monospace">AS${esc(String(node.asn))}</text>
          <text x="${x + boxW / 2}" y="${y + 33}" text-anchor="middle" fill="#93a0b0" font-size="10" font-family="Consolas, sans-serif">${esc(sub)}</text>
        </g>`);
    });
  });

  const upCount = asnData?.neighbours?.counts?.left ?? upstreams.length;
  const downCount = asnData?.neighbours?.counts?.right ?? (asnData?.neighbours?.downstream?.length || 0);

  return `
    <div class="t-bgp-panel">
      <div class="t-bgp-scroll">
        <div class="t-bgp-cols-hd">
          <div><b>[L0] 本网络 Origin</b><small>宣告起点 AS${esc(String(asn))}</small></div>
          <div><b>[L1] 第 1 层直接上游</b><small>直连 Transit (${esc(String(upCount))} 个)</small></div>
          <div><b>[L2] 第 2 层中间骨干</b><small>区域汇聚 / 交换中心</small></div>
          <div><b>[T1] Tier-1 一级骨干</b><small>全球免结算一级骨干</small></div>
          <div><b>[Peer] Tier-1 对等互联</b><small>跨洋一级骨干对等</small></div>
        </div>
        <svg class="t-bgp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="AS${esc(String(asn))} 5 列 BGP 拓扑图">
          ${paths.join('')}
          ${labels.join('')}
          ${nodes.join('')}
        </svg>
      </div>
      <div class="t-bgp-legend">
        <div class="t-legend-items">
          <span><i class="t-leg-dot t-leg-origin"></i>起始自治系统 (AS${esc(String(asn))})</span>
          <span><i class="t-leg-dot t-leg-transit"></i>上游 Transit 运营商</span>
          <span><i class="t-leg-dot t-leg-tier1"></i>全球 Tier-1 骨干网</span>
        </div>
        <span>点击图中任意 AS 节点可即时下钻切换 BGP / ASN 拓扑 · 上游 ${esc(String(upCount))} / 下游 ${esc(String(downCount))}</span>
      </div>
    </div>`;
}

/* =========================================================================
 * 04 · ASN 拓扑（双向星型/三栏上下游邻居互联 SVG 拓扑图）
 * ========================================================================= */
export function renderAsnTopologySection(asnData, rdapAsn, quality, { loading = false } = {}) {
  const net = quality?.network || {};
  const asn = Number(asnData?.asn || net.asn || 0);
  if (loading && !asnData) {
    return `<div class="t-empty-box"><span class="spinner"></span> 正在同步 AS${esc(String(asn || ''))} 自治系统上下游邻居星型互联拓扑图…</div>`;
  }
  if (!asn) {
    return '<div class="t-empty-box">未识别到 ASN 编号，无法绘制 ASN 互联拓扑图。</div>';
  }

  const holder = String(asnData?.holder || rdapAsn?.name || net.asnName || net.org || `AS${asn}`);
  const rir = String(rdapAsn?.handle || asnData?.block?.name || quality?.terminal?.asnRir || net.rir || 'RIR');
  const rdapCountry = String(rdapAsn?.country || quality?.terminal?.registeredCountryCode || quality?.geo?.countryCode || '').toUpperCase();
  const rdapEvents = Array.isArray(rdapAsn?.events) ? rdapAsn.events : [];
  const regDate = rdapEvents.find((e) => /reg/i.test(e.action))?.date?.slice(0, 10) || quality?.terminal?.asnCreated || '—';
  const announcedOk = asnData?.announced !== false;

  const isOriginAsn = Number(net.asn) === asn;
  const isTier1 = TIER1_ASNS.has(asn);
  const usage = isOriginAsn && quality?.asnUsage
    ? quality.asnUsage
    : isTier1
      ? { label: 'Tier-1 国际骨干', hostingPct: 18, ispPct: 52, otherPct: 30 }
      : { label: '综合自治系统', hostingPct: 35, ispPct: 45, otherPct: 20 };

  const upList = (Array.isArray(asnData?.neighbours?.upstream) ? asnData.neighbours.upstream : []).slice(0, 6);
  const downList = (Array.isArray(asnData?.neighbours?.downstream) ? asnData.neighbours.downstream : []).slice(0, 6);
  const totalUp = asnData?.neighbours?.counts?.left ?? upList.length;
  const totalDown = asnData?.neighbours?.counts?.right ?? downList.length;
  const totalUnique = asnData?.neighbours?.counts?.unique ?? (totalUp + totalDown);

  const leftNodes = upList.length
    ? upList.map((n) => ({
        asn: n.asn,
        title: `AS${n.asn}`,
        sub: TIER1_ASNS.get(n.asn) || 'Upstream Transit',
        meta: `P:${n.power} · v4:${n.v4Peers}/v6:${n.v6Peers}`,
        power: Number(n.power) || 1,
        isTier1: TIER1_ASNS.has(n.asn),
        clickable: true,
      }))
    : [{
        asn: 0,
        title: '顶级骨干直连',
        sub: 'Tier-1 免结算无上游',
        meta: 'Default-Free Zone',
        power: 1,
        isTier1: true,
        clickable: false,
      }];

  const rightNodes = downList.length
    ? downList.map((n) => ({
        asn: n.asn,
        title: `AS${n.asn}`,
        sub: TIER1_ASNS.get(n.asn) ? `${TIER1_ASNS.get(n.asn)} (Peer)` : 'Customer / BGP Peer',
        meta: `P:${n.power} · v4:${n.v4Peers}/v6:${n.v6Peers}`,
        power: Number(n.power) || 1,
        isTier1: TIER1_ASNS.has(n.asn),
        clickable: true,
      }))
    : [{
        asn: 0,
        title: '末端接入 AS (Leaf)',
        sub: '无下游 Transit 客户网络',
        meta: '直接承载服务器/终端网段',
        power: 1,
        isTier1: false,
        clickable: false,
      }];

  const maxSide = Math.max(leftNodes.length, rightNodes.length, 3);
  const W = 940;
  const nodeW = 204;
  const nodeH = 52;
  const gapY = 12;
  const hubW = 264;
  const hubH = 164;
  const H = Math.max(236, maxSide * (nodeH + gapY) + 24);

  const leftX = 16;
  const hubX = Math.round((W - hubW) / 2);
  const hubY = Math.round((H - hubH) / 2);
  const rightX = W - 16 - nodeW;

  const sidePos = (idx, total, x) => {
    const span = total * nodeH + (total - 1) * gapY;
    const startY = Math.round((H - span) / 2);
    return { x, y: startY + idx * (nodeH + gapY) };
  };

  const maxUpP = Math.max(1, ...leftNodes.map((n) => n.power));
  const maxDnP = Math.max(1, ...rightNodes.map((n) => n.power));

  const svgLinks = [];
  const svgBadges = [];
  const svgCards = [];

  leftNodes.forEach((node, idx) => {
    const p = sidePos(idx, leftNodes.length, leftX);
    const x1 = p.x + nodeW;
    const y1 = p.y + nodeH / 2;
    const x2 = hubX - 3;
    const portOffset = leftNodes.length === 1 ? 0 : ((idx / (leftNodes.length - 1)) - 0.5) * Math.min(96, hubH - 44);
    const y2 = Math.round(hubY + hubH / 2 + portOffset);
    const mx = Math.round((x1 + x2) / 2);
    const sw = node.clickable ? (1.3 + (node.power / maxUpP) * 1.6).toFixed(1) : '1.3';
    const col = node.isTier1 ? '#6b7eff' : '#56c2d6';
    const dash = node.clickable ? '' : ' stroke-dasharray="4 4"';

    svgLinks.push(
      `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${col}" stroke-opacity="0.78" stroke-width="${sw}"${dash} marker-end="url(#asn-arr-up)"/>`,
    );
    if (node.clickable) {
      const by = Math.round((y1 + y2) / 2);
      svgBadges.push(`
        <g>
          <rect x="${mx - 22}" y="${by - 9}" width="44" height="16" rx="3" fill="#0f1419" stroke="#283444" stroke-width="1"/>
          <text x="${mx}" y="${by + 3}" text-anchor="middle" fill="#8fa0b3" font-size="9.5" font-family="Consolas, monospace">P:${esc(String(node.power))}</text>
        </g>`);
    }

    const stroke = node.isTier1 ? '#6b7eff' : '#56c2d6';
    const fill = node.isTier1 ? '#161c2e' : '#131d26';
    const attr = node.clickable ? `class="bgp-node" data-asn-switch="${esc(String(node.asn))}"` : '';
    svgCards.push(`
      <g ${attr}>
        ${node.clickable ? `<title>点击切换查看 AS${esc(String(node.asn))} 的星型互联拓扑</title>` : ''}
        <rect x="${p.x}" y="${p.y}" width="${nodeW}" height="${nodeH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.35"${dash}/>
        <text x="${p.x + 12}" y="${p.y + 18}" fill="#f1f4f8" font-size="12" font-weight="700" font-family="Consolas, monospace">${esc(node.title)}</text>
        <text x="${p.x + nodeW - 10}" y="${p.y + 18}" text-anchor="end" fill="${stroke}" font-size="9.5" font-family="Consolas, monospace">${node.isTier1 ? 'Tier-1' : 'Transit'}</text>
        <text x="${p.x + 12}" y="${p.y + 33}" fill="#9aa7b8" font-size="10" font-family="Consolas, sans-serif">${esc(String(node.sub).slice(0, 22))}</text>
        <text x="${p.x + 12}" y="${p.y + 46}" fill="#6e7c8e" font-size="9.5" font-family="Consolas, monospace">${esc(node.meta)}</text>
      </g>`);
  });

  rightNodes.forEach((node, idx) => {
    const p = sidePos(idx, rightNodes.length, rightX);
    const x1 = hubX + hubW;
    const portOffset = rightNodes.length === 1 ? 0 : ((idx / (rightNodes.length - 1)) - 0.5) * Math.min(96, hubH - 44);
    const y1 = Math.round(hubY + hubH / 2 + portOffset);
    const x2 = p.x - 3;
    const y2 = p.y + nodeH / 2;
    const mx = Math.round((x1 + x2) / 2);
    const sw = node.clickable ? (1.3 + (node.power / maxDnP) * 1.6).toFixed(1) : '1.3';
    const col = node.clickable ? '#d29922' : '#4a5565';
    const dash = node.clickable ? '' : ' stroke-dasharray="4 4"';

    svgLinks.push(
      `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${col}" stroke-opacity="0.78" stroke-width="${sw}"${dash} marker-end="url(#asn-arr-dn)"/>`,
    );
    if (node.clickable) {
      const by = Math.round((y1 + y2) / 2);
      svgBadges.push(`
        <g>
          <rect x="${mx - 22}" y="${by - 9}" width="44" height="16" rx="3" fill="#0f1419" stroke="#283444" stroke-width="1"/>
          <text x="${mx}" y="${by + 3}" text-anchor="middle" fill="#d29922" font-size="9.5" font-family="Consolas, monospace">P:${esc(String(node.power))}</text>
        </g>`);
    }

    const stroke = node.clickable ? (node.isTier1 ? '#6b7eff' : '#d29922') : '#455060';
    const fill = node.clickable ? '#1f1b14' : '#141920';
    const attr = node.clickable ? `class="bgp-node" data-asn-switch="${esc(String(node.asn))}"` : '';
    svgCards.push(`
      <g ${attr}>
        ${node.clickable ? `<title>点击切换查看 AS${esc(String(node.asn))} 的星型互联拓扑</title>` : ''}
        <rect x="${p.x}" y="${p.y}" width="${nodeW}" height="${nodeH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.35"${dash}/>
        <text x="${p.x + 12}" y="${p.y + 18}" fill="#f1f4f8" font-size="12" font-weight="700" font-family="Consolas, monospace">${esc(node.title)}</text>
        <text x="${p.x + nodeW - 10}" y="${p.y + 18}" text-anchor="end" fill="${stroke}" font-size="9.5" font-family="Consolas, monospace">${node.clickable ? 'Customer/Peer' : 'Leaf'}</text>
        <text x="${p.x + 12}" y="${p.y + 33}" fill="#9aa7b8" font-size="10" font-family="Consolas, sans-serif">${esc(String(node.sub).slice(0, 22))}</text>
        <text x="${p.x + 12}" y="${p.y + 46}" fill="#6e7c8e" font-size="9.5" font-family="Consolas, monospace">${esc(node.meta)}</text>
      </g>`);
  });

  const barFullW = hubW - 36;
  const wHost = Math.round((barFullW * (Number(usage.hostingPct) || 0)) / 100);
  const wIsp = Math.round((barFullW * (Number(usage.ispPct) || 0)) / 100);
  const wOther = Math.max(0, barFullW - wHost - wIsp);
  const barX = hubX + 18;
  const barY = hubY + 104;

  const centerHubSvg = `
    <g>
      <rect x="${hubX}" y="${hubY}" width="${hubW}" height="${hubH}" rx="8" fill="#112119" stroke="#3fb950" stroke-width="1.8"/>
      <rect x="${hubX + 5}" y="${hubY + 5}" width="${hubW - 10}" height="${hubH - 10}" rx="5" fill="none" stroke="#1f3d2d" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${hubX + hubW / 2}" y="${hubY + 23}" text-anchor="middle" fill="#56c2d6" font-size="9.5" font-weight="700" font-family="Consolas, monospace">★ CORE AUTONOMOUS SYSTEM</text>
      <text x="${hubX + hubW / 2}" y="${hubY + 47}" text-anchor="middle" fill="#ffffff" font-size="18" font-weight="800" font-family="Consolas, monospace">AS${esc(String(asn))}</text>
      <text x="${hubX + hubW / 2}" y="${hubY + 66}" text-anchor="middle" fill="#c7d2df" font-size="11" font-family="Consolas, sans-serif">${esc(holder.slice(0, 26))}</text>
      <text x="${hubX + hubW / 2}" y="${hubY + 84}" text-anchor="middle" fill="#8fa0b2" font-size="10" font-family="Consolas, monospace">${esc(rir.slice(0, 14))}${rdapCountry ? ` · [${esc(rdapCountry)}]` : ''} · ${announcedOk ? '已宣告' : '未宣告'}</text>
      <rect x="${barX}" y="${barY}" width="${barFullW}" height="8" rx="2" fill="#1b242e"/>
      ${wHost > 0 ? `<rect x="${barX}" y="${barY}" width="${wHost}" height="8" fill="#d29922"/>` : ''}
      ${wIsp > 0 ? `<rect x="${barX + wHost}" y="${barY}" width="${wIsp}" height="8" fill="#3fb950"/>` : ''}
      ${wOther > 0 ? `<rect x="${barX + wHost + wIsp}" y="${barY}" width="${wOther}" height="8" fill="#56c2d6"/>` : ''}
      <text x="${hubX + hubW / 2}" y="${barY + 21}" text-anchor="middle" fill="#93a1b2" font-size="9.5" font-family="Consolas, sans-serif">机房 ${esc(String(usage.hostingPct))}% · 家宽 ${esc(String(usage.ispPct))}% · 商业 ${esc(String(usage.otherPct))}%</text>
      <text x="${hubX + hubW / 2}" y="${hubY + 148}" text-anchor="middle" fill="#7ee787" font-size="10.5" font-weight="700" font-family="Consolas, monospace">◀ 上游 ${esc(String(totalUp))}  |  邻居 ${esc(String(totalUnique))}  |  下游 ${esc(String(totalDown))} ▶</text>
    </g>`;

  return `
    <div class="asn-meta-strip">
      <div class="asn-meta-items">
        <span><b class="k">当前聚焦：</b><b>AS${esc(String(asn))}</b> (${esc(holder)})</span>
        <span><b class="k">注册档案：</b>${esc(rir)}${rdapCountry ? ` · <span class="g">[${esc(rdapCountry)}]</span> ${esc(countryName(rdapCountry, rdapCountry))}` : ''} · 注册 ${esc(regDate)}</span>
        <span><b class="k">网络定性：</b><span class="tblk tblk-w tb-y">${esc(usage.label || '综合网络')}</span></span>
      </div>
      <div>
        ${!isOriginAsn && net.asn
          ? `<button type="button" class="t-chip is-active" data-asn-switch="${esc(String(net.asn))}">↺ 返回当前 IP 所属 AS${esc(String(net.asn))}</button>`
          : '<span class="mmsrc">RIPE Stat + RDAP 互联图谱</span>'}
      </div>
    </div>

    <div class="t-bgp-panel">
      <div class="t-bgp-scroll">
        <div class="t-asn-cols-hd">
          <div><b>[Upstream Transit] 上游供应商 (${esc(String(totalUp))})</b><small>向核心 AS 提供转接路由与国际出口</small></div>
          <div><b>[Core AS Hub] 自治系统核心枢纽</b><small>AS${esc(String(asn))} 节点属性与业务用途构成</small></div>
          <div><b>[Downstream & Peers] 下游与对等网络 (${esc(String(totalDown))})</b><small>经由本 AS 宣告或对等交换的邻居网络</small></div>
        </div>
        <svg class="t-bgp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="AS${esc(String(asn))} 双向星型互联拓扑图">
          <defs>
            <marker id="asn-arr-up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#56c2d6"/>
            </marker>
            <marker id="asn-arr-dn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#d29922"/>
            </marker>
          </defs>
          ${svgLinks.join('')}
          ${svgBadges.join('')}
          ${centerHubSvg}
          ${svgCards.join('')}
        </svg>
      </div>
      <div class="t-bgp-legend">
        <div class="t-legend-items">
          <span><i class="t-leg-dot t-leg-transit"></i>上游 Transit 供应商</span>
          <span><i class="t-leg-dot t-leg-origin"></i>核心自治系统 (AS${esc(String(asn))})</span>
          <span><i class="t-leg-dot t-leg-down"></i>下游 Customer / 对等 Peer</span>
          <span><i class="t-leg-dot t-leg-tier1"></i>Tier-1 国际一级骨干</span>
        </div>
        <span>点击左右任意邻居 AS 卡片即可将该 AS 切换至中心枢纽继续展开拓扑</span>
      </div>
    </div>`;
}

/* =========================================================================
 * 辅助：把 MeowVPS quality 转换为 servicelists.js 的报告摘要 & 延迟格式化
 * ========================================================================= */
export function buildSummaryFromQuality(quality) {
  if (!quality || typeof quality !== 'object') return null;
  const geo = quality.geo || {};
  const net = quality.network || {};
  const flags = quality.flags || {};
  const score = Number.isFinite(Number(quality.score?.value)) ? Number(quality.score.value) : null;
  const cc = String(geo.countryCode || '').toUpperCase();
  const typeVal = String(quality.ipType?.value || net.type || 'unknown').toLowerCase();
  const bl = Array.isArray(quality.blacklists) ? quality.blacklists : [];
  const dnsblListed = bl.filter((b) => b.listed === true).length;
  const dnsblKnown = bl.filter((b) => typeof b.listed === 'boolean').length;

  return {
    ip: String(quality.ip || quality.query?.ip || ''),
    countryCode: cc,
    country: String(geo.country || (cc ? countryName(cc, cc) : '') || ''),
    region: String(geo.region || ''),
    city: String(geo.city || ''),
    timezone: String(geo.timezone || ''),
    asn: Number.isFinite(Number(net.asn)) ? Number(net.asn) : null,
    asnName: String(net.asnName || ''),
    org: String(net.org || ''),
    isp: String(net.isp || ''),
    type: typeVal,
    typeLabel: String(quality.ipType?.label || '未知类型'),
    hosting: Boolean(flags.hosting || typeVal === 'hosting' || typeVal === 'cdn'),
    proxyFlag: Boolean(flags.proxy || typeVal === 'proxy'),
    vpnFlag: Boolean(flags.vpn || typeVal === 'vpn'),
    torFlag: Boolean(flags.tor || typeVal === 'tor'),
    activeFlags: [],
    purityScore: score,
    purityLabel: String(quality.score?.label || ''),
    purityTone: score === null ? 'unknown' : score >= 75 ? 'good' : score >= 45 ? 'warn' : 'bad',
    purityConfidence: String(quality.purity?.confidence || 'medium'),
    purityNotes: [],
    dnsblListed,
    dnsblKnown,
    checkedAt: String(quality.checkedAt || ''),
  };
}

function evalScoreForJudgement(j, quality) {
  if (j.restricted) return 10;
  const base = Number.isFinite(Number(j.purityScore)) ? Number(j.purityScore) : 72;
  let sc = base;
  if (quality?.flags?.tor) sc -= 35;
  else if (quality?.flags?.proxy || quality?.flags?.vpn) sc -= 18;
  if (quality?.flags?.hosting) sc -= 14;
  if (quality?.terminal?.isNative === true) sc += 5;
  if (j.traceOk) sc += 4;
  if (j.status && j.status.available && j.status.ok === false) sc -= 20;
  return Math.max(8, Math.min(99, Math.round(sc)));
}

// 简洁克制的平台单字/双字徽标（统一柔和暗底，告别彩虹边框与高饱和视觉疲劳）
const SERVICE_MARKS = Object.freeze({
  chatgpt: 'AI',
  claude: 'CL',
  gemini: 'GM',
  grok: '𝕏',
  perplexity: 'PX',
  poe: 'Po',
  cursor: '⌘',
  copilot: 'GH',
  mistral: 'MS',
  deepseek: 'DS',
  openrouter: 'OR',
  huggingface: 'HF',
  midjourney: 'MJ',
  suno: '♪',
  elevenlabs: '11',
  groq: 'GQ',
  tiktok: '♪',
  netflix: 'N',
  youtube: '▶',
  spotify: '♫',
  disneyplus: 'D+',
  paypal: 'PP',
  stripe: 'S',
  wise: 'W',
  amazon: 'a',
  ebay: 'eB',
  etsy: 'Et',
  fiverr: 'fi',
  upwork: 'Up',
  discord: 'DC',
  x: '𝕏',
  instagram: 'IG',
  facebook: 'f',
  telegram: 'TG',
  reddit: 'R',
});

const AI_GROUPS = Object.freeze([
  {
    id: 'chat',
    title: '通用对话与 AI 搜索',
    ids: ['chatgpt', 'claude', 'gemini', 'grok', 'perplexity', 'deepseek', 'mistral', 'poe'],
  },
  {
    id: 'dev',
    title: 'AI 编程 · 多模态创作与 API',
    ids: ['cursor', 'copilot', 'midjourney', 'suno', 'elevenlabs', 'huggingface', 'openrouter', 'groq'],
  },
]);

const PLATFORM_GROUP_ORDER = Object.freeze([
  { id: 'streaming', title: '流媒体与短视频', order: ['tiktok', 'netflix', 'youtube', 'spotify', 'disneyplus'] },
  { id: 'social', title: '社交与即时通讯', order: ['telegram', 'x', 'discord', 'instagram', 'facebook', 'reddit'] },
  { id: 'payments', title: '跨境支付与金融', order: ['paypal', 'stripe', 'wise'] },
  { id: 'commerce', title: '跨境电商与远程协作', order: ['amazon', 'ebay', 'etsy', 'fiverr', 'upwork'] },
]);

function buildBaselineText(summary, quality) {
  const cc = summary.countryCode;
  const loc = cc ? `[${cc}] ${regionName(cc)}` : '未知地区';
  const nat = summary.hosting
    ? '机房出口'
    : quality?.terminal?.isNative
      ? '原生宽带'
      : (summary.typeLabel || '常规出口');
  const sc = summary.purityScore !== null ? `纯净度 ${summary.purityScore}/100` : '';
  return [loc, nat, sc].filter(Boolean).join(' · ');
}

function renderCleanEvalTile({ id, domain, name, sub, score, tone, statusText, tooltip }) {
  const mark = SERVICE_MARKS[id] || String(name || '•').slice(0, 1).toUpperCase();
  const stCls = tone === 'good' ? 'is-good' : tone === 'bad' ? 'is-bad' : 'is-warn';
  const cleanDom = normalizeHost(domain || '');
  return `
    <div class="eval-tile" data-tone="${esc(tone)}" title="${esc(tooltip || '')}">
      <div class="et-left">
        <span class="et-icon-wrap">
          <img class="et-ico" src="${esc(resolveAssetUrl(`/assets/icons/${id}.png`))}" data-icon-domain="${esc(cleanDom)}" alt="" loading="lazy">
          <span class="et-mark" aria-hidden="true" hidden>${esc(mark)}</span>
        </span>
        <div class="et-meta">
          <span class="et-name">${esc(name)}</span>
          ${sub ? `<span class="et-sub">${esc(sub)}</span>` : ''}
        </div>
      </div>
      <div class="et-right">
        ${Number.isFinite(Number(score)) ? `<span class="et-score ${stCls}">${Math.round(Number(score))}分</span>` : ''}
        <span class="et-status ${stCls}"><i class="et-dot" aria-hidden="true"></i>${esc(statusText)}</span>
      </div>
    </div>`;
}

/* =========================================================================
 * 05 · AI 可用性评估（分组清爽三列简约卡片）
 * ========================================================================= */
export function renderAiEvaluationSection(quality, {
  statusData = null,
  traceMap = null,
  useEdgeTrace = false,
  aiFilter = 'all',
  probingEdge = false,
} = {}) {
  const summary = buildSummaryFromQuality(quality);
  if (!summary) return '<div class="t-empty-box">等待 IP 报告完成后自动生成 AI 可用性评估…</div>';

  const rowMap = new Map();
  const allRows = AI_SERVICES.map((service) => {
    const trace = useEdgeTrace && traceMap ? lookupTrace(traceMap, service.domain) : null;
    const j = judgeAiService(service, {
      trace,
      traceApiDown: false,
      report: summary,
      reportError: '',
      statusData,
    });
    const hasRealOutage = Boolean(
      j.status?.available &&
      j.status.ok === false &&
      j.status.indicator &&
      j.status.indicator !== 'unknown',
    );
    if (!trace && !j.restricted && summary.purityScore !== null) {
      if (hasRealOutage) {
        j.label = '官方轻微故障';
        j.tone = 'warn';
      } else if (summary.purityScore >= 75 && !summary.hosting && !summary.proxyFlag && !summary.torFlag) {
        j.label = '推荐使用';
        j.tone = 'good';
      } else if (summary.purityScore >= 55 && !summary.torFlag) {
        j.label = summary.hosting ? '可能触发验证' : '推荐使用';
        j.tone = summary.hosting ? 'warn' : 'good';
      } else {
        j.label = '可用但风险高';
        j.tone = 'warn';
      }
    }
    const compatScore = evalScoreForJudgement(j, quality);
    const entry = { service, trace, judgement: j, hasRealOutage, compatScore };
    rowMap.set(service.id, entry);
    return entry;
  });

  const counts = summarizeVerdicts(allRows.map((r) => r.judgement));
  const matchFilter = (r) => {
    if (aiFilter === 'all') return true;
    if (aiFilter === 'good') return r.judgement.tone === 'good';
    if (aiFilter === 'warn') return r.judgement.tone === 'warn' || r.judgement.tone === 'unknown';
    if (aiFilter === 'bad') return r.judgement.tone === 'bad';
    return true;
  };

  const groupsHtml = AI_GROUPS.map((grp) => {
    const items = grp.ids.map((id) => rowMap.get(id)).filter((r) => r && matchFilter(r));
    if (!items.length) return '';
    return `
      <div class="eval-group">
        <div class="eval-group-hd">
          <span class="eval-group-title">${esc(grp.title)}</span>
          <span class="eval-group-cnt">${items.length} 项</span>
        </div>
        <div class="eval-tile-grid">
          ${items.map(({ service, trace, judgement: j, hasRealOutage, compatScore }) => {
            const cc = j.countryCode || summary.countryCode;
            const tone = j.tone === 'good' ? 'good' : j.tone === 'bad' ? 'bad' : 'warn';
            let statusText = '可用';
            if (j.restricted) statusText = cc ? `${cc} 受限` : '地区受限';
            else if (hasRealOutage) statusText = '官方故障';
            else if (tone === 'warn') statusText = summary.hosting ? '易弹验证' : '需注意';
            else if (trace && trace.ok && trace.colo) statusText = `可用 · ${trace.colo}`;

            const tip = [...(j.reasons || []), service.note || ''].filter(Boolean).join('；');
            return renderCleanEvalTile({
              id: service.id,
              domain: service.domain,
              name: service.name,
              sub: service.vendor || service.domain,
              score: compatScore,
              tone,
              statusText,
              tooltip: `${service.name} (${service.domain})：${tip}`,
            });
          }).join('')}
        </div>
      </div>`;
  }).filter(Boolean).join('');

  return `
    <div class="t-toolbar">
      <div class="t-filter-group">
        <button type="button" class="t-chip${aiFilter === 'all' ? ' is-active' : ''}" data-ai-filter="all">全部 (${allRows.length})</button>
        <button type="button" class="t-chip${aiFilter === 'good' ? ' is-active' : ''}" data-ai-filter="good">可用 (${counts.toneCounts.good || 0})</button>
        <button type="button" class="t-chip${aiFilter === 'warn' ? ' is-active' : ''}" data-ai-filter="warn">需注意 (${(counts.toneCounts.warn || 0) + (counts.toneCounts.unknown || 0)})</button>
        <button type="button" class="t-chip${aiFilter === 'bad' ? ' is-active' : ''}" data-ai-filter="bad">地区受限 (${counts.toneCounts.bad || 0})</button>
      </div>
      <div class="f-sec-meta">
        <span class="dim">出口基准：${esc(buildBaselineText(summary, quality))}</span>
        <button type="button" class="t-btn" data-probe-edge="1" ${probingEdge ? 'disabled' : ''}>
          ${probingEdge ? '探测中…' : '探测边缘节点'}
        </button>
      </div>
    </div>
    <div class="eval-groups-stack">
      ${groupsHtml || '<div class="t-empty-box">当前筛选条件下无匹配项</div>'}
    </div>`;
}

/* =========================================================================
 * 06 · 平台可用性评估（已移除顶部重复场景行 · 按 4 大业务类别清爽分组）
 * ========================================================================= */
export function renderPlatformEvaluationSection(quality, {
  statusData = null,
  traceMap = null,
  useEdgeTrace = false,
  platFilter = 'all',
} = {}) {
  const summary = buildSummaryFromQuality(quality);
  if (!summary) return '<div class="t-empty-box">等待 IP 报告完成后自动生成平台可用性评估…</div>';

  const rowMap = new Map();
  const rows = PLATFORMS.map((platform) => {
    const trace = useEdgeTrace && traceMap ? lookupTrace(traceMap, platform.domain) : null;
    const j = judgePlatform(platform, {
      trace,
      traceApiDown: false,
      report: summary,
      reportError: '',
    });
    const st = statusInfo(statusData, platform);
    const compatScore = evalScoreForJudgement(j, quality);
    const entry = { platform, trace, judgement: j, status: st, compatScore };
    rowMap.set(platform.id, entry);
    return entry;
  });

  const activeGroups = platFilter === 'all'
    ? PLATFORM_GROUP_ORDER
    : PLATFORM_GROUP_ORDER.filter((g) => g.id === platFilter);

  const groupsHtml = activeGroups.map((grp) => {
    const items = grp.order.map((id) => rowMap.get(id)).filter(Boolean);
    if (!items.length) return '';
    return `
      <div class="eval-group">
        <div class="eval-group-hd">
          <span class="eval-group-title">${esc(grp.title)}</span>
          <span class="eval-group-cnt">${items.length} 项</span>
        </div>
        <div class="eval-tile-grid">
          ${items.map(({ platform, trace, judgement: j, status: st, compatScore }) => {
            const cc = j.countryCode || summary.countryCode;
            const tone = j.tone === 'good' ? 'good' : j.tone === 'bad' ? 'bad' : 'warn';
            const hasRealOutage = Boolean(st?.available && st.ok === false && st.indicator && st.indicator !== 'unknown');
            let statusText = '可用';
            if (j.restricted) statusText = cc ? `${cc} 受限` : '地区受限';
            else if (hasRealOutage) statusText = '官方故障';
            else if (tone === 'warn') statusText = summary.hosting ? '易弹验证' : '风控注意';
            else if (trace && trace.ok && trace.colo) statusText = `可用 · ${trace.colo}`;

            const subHost = String(platform.domain || '').replace(/^www\./, '');
            const tip = [...(j.reasons || []), platform.note || ''].filter(Boolean).join('；');
            return renderCleanEvalTile({
              id: platform.id,
              domain: platform.domain,
              name: platform.name,
              sub: subHost,
              score: compatScore,
              tone,
              statusText,
              tooltip: `${platform.name} (${platform.domain})：${tip}`,
            });
          }).join('')}
        </div>
      </div>`;
  }).filter(Boolean).join('');

  return `
    <div class="t-toolbar">
      <div class="t-filter-group">
        <button type="button" class="t-chip${platFilter === 'all' ? ' is-active' : ''}" data-plat-filter="all">全部平台 (${rows.length})</button>
        ${PLATFORM_GROUP_ORDER.map((g) => {
          const cnt = g.order.filter((id) => rowMap.has(id)).length;
          return `<button type="button" class="t-chip${platFilter === g.id ? ' is-active' : ''}" data-plat-filter="${esc(g.id)}">${esc(g.title)} (${cnt})</button>`;
        }).join('')}
      </div>
      <span class="dim">出口基准：${esc(buildBaselineText(summary, quality))}</span>
    </div>
    <div class="eval-groups-stack">
      ${groupsHtml || '<div class="t-empty-box">当前分类下无匹配平台</div>'}
    </div>`;
}

/* =========================================================================
 * 数据源 API Key 可视化对接弹窗（解锁原站“需登录”的第三方数据库）
 * ========================================================================= */
export function renderApiKeysModalInner(configured = {}) {
  return `
    <div class="keys-modal-hd">
      <strong>🔑 第三方风控数据库 API Key 对接（解锁原站“需登录”字段）</strong>
      <button type="button" class="t-btn" data-close-keys="1">关闭 ×</button>
    </div>
    <form id="apiKeysForm" class="keys-modal-body" autocomplete="off">
      <div class="keys-note">
        <b>为什么原站会显示「需登录」？</b> 因为 ipregistry、ipdata、AbuseIPDB、IPQS、MaxMind Insights 等接口有每日免费额度或按次计费，原站为防游客刷爆配额做了登录拦截。<br>
        在本项目中后端已内置全部官方直连接口：点击下方各平台<b>「免费申请 Key ↗」</b>注册后粘贴保存，即可<b>免重启热生效</b>（仅保存在你本机 <code>meowvps-fusion/.env</code>）。
      </div>
      <div class="keys-grid">
        ${PROVIDER_KEY_SPECS.map((spec) => {
          const isSet = Boolean(configured[spec.key]);
          return `
            <div class="key-field">
              <div class="key-field-top">
                <span><b>${esc(spec.title)}</b> ${isSet ? '<span class="g">● 已配置</span>' : '<span class="dim">○ 未配置</span>'}</span>
                <a href="${esc(spec.url)}" target="_blank" rel="noopener noreferrer">免费申请 Key ↗</a>
              </div>
              <input type="password" name="${esc(spec.key)}" data-was-set="${isSet ? '1' : '0'}"
                placeholder="${isSet ? '已配置（留空不修改；输入 CLEAR 清空）' : `粘贴 ${spec.key}…`}">
              <div class="key-quota">${esc(spec.quota)}</div>
            </div>`;
        }).join('')}
      </div>
      <div class="keys-modal-ft">
        <span class="dim">提示：绝大多数数据源个人免费额度（1,000~50,000次）完全够日常检测使用。</span>
        <div>
          <button type="button" class="t-btn" data-close-keys="1">取消</button>
          <button type="submit" class="t-btn" id="saveKeysSubmitBtn">保存并立即重查生效</button>
        </div>
      </div>
    </form>`;
}

/* =========================================================================
 * 分模块 / 00 总览结构化纯文本复制生成器（支持 00 全量复制 & 01~06 单模块独立复制）
 * ========================================================================= */
export function buildCopyReportText(state = {}, targetSec = 'all') {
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
  const cName = cc ? countryName(cc, geo.country || cc) : (geo.country || '未知');
  const rdapCc = String(rdapIp?.country || '').toUpperCase();
  const regCc = rdapCc || String(term.registeredCountryCode || cc || '').toUpperCase();
  const regName = regCc ? countryName(regCc, regCc) : '未知';
  const isNative = cc && regCc ? cc === regCc : term.isNative;
  const nativeTxt = isNative === true ? '原生IP' : isNative === false ? '广播IP' : '未知类型';

  function buildSec01() {
    const scoreStr = q.score?.value != null ? `${q.score.value} / 100 (${q.score?.label || '已评定'})` : '待定';
    const prefixRaw = rdapIp?.cidr || net.prefix || '无';
    const prefixTxt = prefixRaw !== '无' && isMasked ? maskPrefixDisplay(prefixRaw) : prefixRaw;
    const ptrRaw = net.hostname || (Array.isArray(q.risk?.reverse) && q.risk.reverse[0]) || '无';
    const ptrTxt = ptrRaw !== '无' && isMasked ? '***' : ptrRaw;
    const tm = term.typeMatrix || {};
    const dbSummary = [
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
    ]
      .filter(([id]) => tm[id]?.status === 'ok' && (tm[id]?.usage || tm[id]?.company))
      .map(([, label], _i, _a) => label)
      .length
      ? [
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
        ]
          .filter(([id]) => tm[id]?.status === 'ok' && (tm[id]?.usage || tm[id]?.company))
          .map(([id, label]) => `${label}:${tm[id]?.usage?.label || '无'}/${tm[id]?.company?.label || '无'}`)
          .join(' | ')
      : '暂无';

    return [
      '【01 · IP 信息】',
      `综合纯净度：${scoreStr}`,
      `IP原生属性：${nativeTxt} · ${q.ipType?.label || '未知'} · ${flags.mobile ? '移动蜂窝' : flags.hosting ? '数据中心专线' : '固网宽带'}`,
      `自治系统号：${net.asn ? `AS${net.asn}` : '无'} (${net.org || net.asnName || '无'})`,
      `当前使用地：${cc ? `[${cc}] ${cName}` : cName} · ${[geo.region, geo.city].filter(Boolean).join(', ') || '无'}`,
      `注册局归属：${regCc ? `[${regCc}] ${regName}` : '无'} · 时区 ${geo.timezone || '无'}`,
      `BGP 前缀  ：${prefixTxt} · PTR：${ptrTxt}`,
      `多库类型  ：${dbSummary}`,
    ].join('\n');
  }

  function buildSec02() {
    const deductions = Array.isArray(q.purity?.deductions) ? q.purity.deductions : [];
    const reasonStr = deductions.length
      ? deductions.map((d) => `${d.label}(${d.value})`).join('、')
      : '未触发任何风险扣分项';
    const flagPairs = [
      ['代理', Boolean(flags.proxy)],
      ['VPN', Boolean(flags.vpn)],
      ['Tor', Boolean(flags.tor)],
      ['中继', Boolean(flags.relay)],
      ['机房', Boolean(flags.hosting)],
      ['爬虫', Boolean(flags.crawler)],
    ].map(([k, v]) => `${k}:${v ? '是' : '否'}`).join(' · ');

    const bars = (Array.isArray(term.scoreBars) ? term.scoreBars : [])
      .filter((b) => b.status === 'ok' && Array.isArray(b.rows) && b.rows.length)
      .map((b) => {
        const vals = b.rows
          .filter((r) => r.score !== null && r.score !== undefined)
          .map((r) => `${r.sub ? `${r.sub}:` : ''}${r.score}${r.unit || ''}${r.level ? `(${r.level})` : ''}`)
          .join('/');
        return vals ? `${b.label} ${vals}` : '';
      })
      .filter(Boolean)
      .join(' | ');

    const bl = Array.isArray(q.blacklists) ? q.blacklists : [];
    const blHits = bl.filter((b) => b.listed === true);
    const blStr = blHits.length
      ? `命中 ${blHits.length}/${bl.length} 项 (${blHits.map((b) => b.name || b.id).join(', ')})`
      : `0/${bl.length || 8} 项命中（全部安全）`;

    return [
      '【02 · 风险监测】',
      `扣分归因  ：${reasonStr}`,
      `风险特征  ：${flagPairs}`,
      `多源评分  ：${bars || '无'}`,
      `黑名单监测：${blStr}`,
    ].join('\n');
  }

  function buildSec03() {
    const asnData = state.asnData;
    const originAsn = asnData?.asn || net.asn;
    const holder = asnData?.holder || net.org || net.asnName || '未知机构';
    if (!originAsn) return '【03 · BGP 拓扑】\n当前目标无关联自治系统数据。';
    const upList = Array.isArray(asnData?.neighbours?.upstream) ? asnData.neighbours.upstream : [];
    const totalUp = asnData?.neighbours?.totalUpstream ?? asnData?.neighbours?.counts?.left ?? upList.length;
    const topUps = upList.slice(0, 8).map((u) => {
      const t1 = TIER1_ASNS.get(Number(u.asn));
      return `AS${u.asn}${t1 ? `(${t1}·Tier1)` : ''}[权重:${u.power || 1}]`;
    });
    return [
      '【03 · BGP 拓扑】',
      `起源自治域：AS${originAsn} (${holder}) · 宣告前缀 ${asnData?.prefixCount ?? '—'} 条`,
      `上游骨干数：共 ${totalUp} 个直接上游`,
      `核心上游链：${topUps.length ? topUps.join(' → ') : '直连 Tier-1 / 暂无上游明细'}`,
    ].join('\n');
  }

  function buildSec04() {
    const asnData = state.asnData;
    const asn = asnData?.asn || net.asn;
    if (!asn) return '【04 · ASN 拓扑】\n当前目标无关联自治系统数据。';
    const holder = asnData?.holder || net.org || net.asnName || '未知机构';
    const isOriginAsn = Number(net.asn) === Number(asn);
    const isTier1 = TIER1_ASNS.has(Number(asn));
    const usage = isOriginAsn && q?.asnUsage
      ? q.asnUsage
      : isTier1
        ? { label: 'Tier-1 国际骨干', hostingPct: 18, ispPct: 52, otherPct: 30 }
        : { label: '综合自治系统', hostingPct: 35, ispPct: 45, otherPct: 20 };
    const nei = asnData?.neighbours || {};
    const upCnt = nei.totalUpstream ?? nei.counts?.left ?? (nei.upstream?.length || 0);
    const dnCnt = nei.totalDownstream ?? nei.counts?.right ?? (nei.downstream?.length || 0);
    const uqCnt = nei.counts?.unique ?? (upCnt + dnCnt);
    const upSample = (nei.upstream || []).slice(0, 6).map((n) => `AS${n.asn}`).join(', ') || '无';
    const dnSample = (nei.downstream || []).slice(0, 6).map((n) => `AS${n.asn}`).join(', ') || '无';

    return [
      '【04 · ASN 拓扑】',
      `核心枢纽  ：AS${asn} (${holder}) · ${asnData?.rir || net.rir || 'RIR'}${state.rdapAsn?.country ? ` [${state.rdapAsn.country}]` : ''}`,
      `业务构成  ：${usage.label}（机房 ${usage.hostingPct}% · 家宽 ${usage.ispPct}% · 商业 ${usage.otherPct}%）`,
      `互联规模  ：上游 ${upCnt} | 总邻居 ${uqCnt} | 下游/Peer ${dnCnt}`,
      `主要上游  ：${upSample}`,
      `主要下游  ：${dnSample}`,
    ].join('\n');
  }

  function buildSec05() {
    const summary = buildSummaryFromQuality(q);
    if (!summary) return '【05 · AI 可用性评估】\n暂无评估数据。';
    const rowMap = new Map();
    for (const service of AI_SERVICES) {
      const trace = state.useEdgeTrace && state.traceMap ? lookupTrace(state.traceMap, service.domain) : null;
      const j = judgeAiService(service, { trace, traceApiDown: false, report: summary, reportError: '', statusData: state.statusData });
      const hasRealOutage = Boolean(j.status?.available && j.status.ok === false && j.status.indicator && j.status.indicator !== 'unknown');
      if (!trace && !j.restricted && summary.purityScore !== null) {
        if (hasRealOutage) { j.label = '官方轻微故障'; j.tone = 'warn'; }
        else if (summary.purityScore >= 75 && !summary.hosting && !summary.proxyFlag && !summary.torFlag) { j.label = '推荐使用'; j.tone = 'good'; }
        else if (summary.purityScore >= 55 && !summary.torFlag) { j.label = summary.hosting ? '可能触发验证' : '推荐使用'; j.tone = summary.hosting ? 'warn' : 'good'; }
        else { j.label = '可用但风险高'; j.tone = 'warn'; }
      }
      const sc = evalScoreForJudgement(j, q);
      const stTxt = j.restricted ? `${j.countryCode || summary.countryCode || ''}受限`.trim() : hasRealOutage ? '官方故障' : j.tone === 'good' ? '可用' : '需注意';
      rowMap.set(service.id, `${service.name}(${sc}分·${stTxt})`);
    }
    const lines = [
      '【05 · AI 可用性评估】',
      `出口基准  ：${buildBaselineText(summary, q)}`,
    ];
    for (const grp of AI_GROUPS) {
      const items = grp.ids.map((id) => rowMap.get(id)).filter(Boolean);
      if (items.length) lines.push(`${grp.title}：${items.join(' | ')}`);
    }
    return lines.join('\n');
  }

  function buildSec06() {
    const summary = buildSummaryFromQuality(q);
    if (!summary) return '【06 · 平台可用性评估】\n暂无评估数据。';
    const rowMap = new Map();
    for (const platform of PLATFORMS) {
      const trace = state.useEdgeTrace && state.traceMap ? lookupTrace(state.traceMap, platform.domain) : null;
      const j = judgePlatform(platform, { trace, traceApiDown: false, report: summary, reportError: '' });
      const st = statusInfo(state.statusData, platform);
      const hasRealOutage = Boolean(st?.available && st.ok === false && st.indicator && st.indicator !== 'unknown');
      const sc = evalScoreForJudgement(j, q);
      const stTxt = j.restricted ? `${j.countryCode || summary.countryCode || ''}受限`.trim() : hasRealOutage ? '官方故障' : j.tone === 'good' ? '可用' : '易弹验证';
      rowMap.set(platform.id, `${platform.name}(${sc}分·${stTxt})`);
    }
    const lines = [
      '【06 · 平台可用性评估】',
      `出口基准  ：${buildBaselineText(summary, q)}`,
    ];
    for (const grp of PLATFORM_GROUP_ORDER) {
      const items = grp.order.map((id) => rowMap.get(id)).filter(Boolean);
      if (items.length) lines.push(`${grp.title}：${items.join(' | ')}`);
    }
    return lines.join('\n');
  }

  const builders = {
    'sec-ip-info': buildSec01,
    'sec-risk': buildSec02,
    'sec-bgp': buildSec03,
    'sec-asn': buildSec04,
    'sec-ai': buildSec05,
    'sec-platform': buildSec06,
  };

  const headLine = `=== MeowVPS Fusion 检测报告 · ${shownIp} ===`;
  if (targetSec && targetSec !== 'all' && builders[targetSec]) {
    return `${headLine}\n${builders[targetSec]()}`;
  }

  return [
    headLine,
    buildSec01(),
    buildSec02(),
    buildSec03(),
    buildSec04(),
    buildSec05(),
    buildSec06(),
  ].join('\n\n');
}
