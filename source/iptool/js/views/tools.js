/**
 * tools.js — MeowVPS 导航栏「工具」下拉菜单配套子工具：
 *   #/detector    综合特征检测（8 项代理与环境特征卡片，对标 meowvps.com/tools/detector/）
 *   #/ping        在线连接时延探针（多区域常见目标 HTTP RTT）
 *   #/value-calc  VPS 剩余价值计算器（汇率折算、剩余价值与溢价分析）
 *   #/about       11+ 数据源口径、自动打码说明与 MJJ 行业黑话速查
 */
import { esc } from '../lib/format.js';
import { QUALITY_SOURCES } from '../lib/meow.js';

const PING_TARGETS = [
  { name: 'Cloudflare Anycast', cat: '全球 CDN', url: 'https://1.1.1.1/cdn-cgi/trace' },
  { name: 'Google Generate 204', cat: '国际连通', url: 'https://www.google.com/generate_204' },
  { name: 'GitHub Assets', cat: '开发者网络', url: 'https://github.githubassets.com/favicons/favicon.svg' },
  { name: 'ChatGPT / OpenAI', cat: 'AI 服务', url: 'https://chatgpt.com/cdn-cgi/trace' },
  { name: 'Claude / Anthropic', cat: 'AI 服务', url: 'https://claude.ai/cdn-cgi/trace' },
  { name: 'YouTube', cat: '流媒体', url: 'https://www.youtube.com/generate_204' },
  { name: 'Netflix Static', cat: '流媒体', url: 'https://assets.nflxext.com/us/ffe/siteui/common/icons/nficon2016.ico' },
  { name: '百度国内节点', cat: '中国大陆', url: 'https://www.baidu.com/favicon.ico' },
  { name: '淘宝国内节点', cat: '中国大陆', url: 'https://www.taobao.com/favicon.ico' },
];

const GLOSSARY = [
  ['原生 IP (Native IP)', 'IP 的 WHOIS/RIR 注册国家与实际 BGP 广播落地国家一致，流媒体与风控信任度最高。'],
  ['广播 IP (Broadcast IP)', '将 A 国注册的 IP 段通过 BGP 宣告在 B 国机房使用，部分数据库未及时同步会出现定位漂移。'],
  ['双ISP / 家宽住宅', 'ASN 类型与公司类型均被识别为 ISP（家庭宽带运营商），TikTok / 电商运营常用的高纯净出口。'],
  ['机房 IP (Hosting / DCH)', '归属 AWS、Cloudflare、DigitalOcean、搬瓦工等 IDC 服务商的网段，容易触发 Cloudflare 质询。'],
  ['DNS / WebRTC 泄漏', '开启代理后，浏览器仍通过本地运营商 DNS 解析或经 STUN 暴露局域网/真实公网 IP。'],
  ['年付剩余价值', '二手 VPS 转让时按「剩余天数 ÷ 周期总天数 × 续费原价」折算的净残值，高于残值称为溢价。'],
];

async function probeRtt(url, signal) {
  const started = performance.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    await fetch(`${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}`, {
      mode: 'no-cors',
      cache: 'no-store',
      signal: ctrl.signal,
    });
    return Math.round(performance.now() - started);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function renderDetector(root, ctx) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '未知';
  const lang = navigator.language || '未知';
  const langs = (navigator.languages || [lang]).join(', ');
  const ua = navigator.userAgent || '';
  const webdriver = Boolean(navigator.webdriver);
  const cores = navigator.hardwareConcurrency || '未知';
  const mem = navigator.deviceMemory ? `${navigator.deviceMemory} GB` : '未公开';
  const screenInfo = `${window.screen.width}×${window.screen.height} @${window.devicePixelRatio || 1}x`;

  let glRenderer = '未启用 WebGL';
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      glRenderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    }
  } catch {
    /* 忽略 WebGL 受限 */
  }

  root.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="page-head">
        <div>
          <h1>特征检测工具</h1>
          <p>多项代理特征与本地浏览器环境交叉核验（对标 MeowVPS 综合特征检测）</p>
        </div>
        <button type="button" class="btn btn-primary" id="det-rerun">重新检测</button>
      </div>
      <div class="det-grid">
        <section class="det-card">
          <div class="det-hd"><h3>1. 出口 IP 与归属</h3><span class="det-pill det-warn" id="det-ip-pill">检测中…</span></div>
          <dl class="det-kv" id="det-ip-kv"><dt>状态</dt><dd>正在探测公网出口…</dd></dl>
        </section>
        <section class="det-card">
          <div class="det-hd"><h3>2. WebRTC 泄漏</h3><span class="det-pill det-warn" id="det-rtc-pill">检测中…</span></div>
          <dl class="det-kv" id="det-rtc-kv"><dt>状态</dt><dd>正在收集 STUN 候选地址…</dd></dl>
        </section>
        <section class="det-card">
          <div class="det-hd"><h3>3. 时区与语言一致性</h3><span class="det-pill det-good" id="det-tz-pill">已采集</span></div>
          <dl class="det-kv" id="det-tz-kv">
            <dt>系统时区</dt><dd>${esc(tz)}</dd>
            <dt>首选语言</dt><dd>${esc(langs)}</dd>
            <dt>交叉结论</dt><dd id="det-tz-verdict">等待出口国家比对…</dd>
          </dl>
        </section>
        <section class="det-card">
          <div class="det-hd"><h3>4. Cloudflare 边缘与协议</h3><span class="det-pill det-warn" id="det-cf-pill">检测中…</span></div>
          <dl class="det-kv" id="det-cf-kv"><dt>状态</dt><dd>正在请求 cdn-cgi/trace…</dd></dl>
        </section>
        <section class="det-card">
          <div class="det-hd"><h3>5. 浏览器与自动化痕迹</h3><span class="det-pill ${webdriver ? 'det-bad' : 'det-good'}">${webdriver ? '检出 WebDriver' : '正常'}</span></div>
          <dl class="det-kv">
            <dt>WebDriver</dt><dd>${webdriver ? 'true（高风险）' : 'false（未检出自动化）'}</dd>
            <dt>Cookie / 存储</dt><dd>${navigator.cookieEnabled ? '已启用' : '已禁用'}</dd>
            <dt>User-Agent</dt><dd>${esc(ua.slice(0, 96))}</dd>
          </dl>
        </section>
        <section class="det-card">
          <div class="det-hd"><h3>6. 硬件与渲染指纹</h3><span class="det-pill det-good">正常</span></div>
          <dl class="det-kv">
            <dt>屏幕参数</dt><dd>${esc(screenInfo)}</dd>
            <dt>CPU / 内存</dt><dd>${esc(String(cores))} 核 · ${esc(mem)}</dd>
            <dt>GPU 渲染器</dt><dd>${esc(String(glRenderer).slice(0, 78))}</dd>
          </dl>
        </section>
      </div>
    </div>`;

  root.querySelector('#det-rerun')?.addEventListener('click', () => renderDetector(root, ctx));

  // 并发探测出口 IP、Cloudflare Trace 与 WebRTC
  (async () => {
    let exitIp = '';
    let exitCountry = '';
    let exitTz = '';
    try {
      const r = await fetch('https://ipwho.is/', { signal: ctx.signal });
      const d = await r.json();
      if (ctx.signal.aborted) return;
      exitIp = d.ip || '';
      exitCountry = d.country_code || '';
      exitTz = d.timezone?.id || '';
      const pill = root.querySelector('#det-ip-pill');
      const kv = root.querySelector('#det-ip-kv');
      if (pill && kv && exitIp) {
        pill.className = 'det-pill det-good';
        pill.textContent = exitCountry || '已识别';
        kv.innerHTML = `
          <dt>公网出口</dt><dd><a href="#/?q=${encodeURIComponent(exitIp)}">${esc(exitIp)}</a>（点击查质量）</dd>
          <dt>地理位置</dt><dd>${esc([d.country, d.region, d.city].filter(Boolean).join(' · '))}</dd>
          <dt>ASN / ISP</dt><dd>AS${esc(String(d.connection?.asn || '—'))} · ${esc(d.connection?.org || '—')}</dd>`;
      }
      const tzVerdict = root.querySelector('#det-tz-verdict');
      const tzPill = root.querySelector('#det-tz-pill');
      if (tzVerdict && tzPill && exitTz) {
        const match = exitTz === tz;
        tzPill.className = `det-pill ${match ? 'det-good' : 'det-warn'}`;
        tzPill.textContent = match ? '一致' : '时区偏移';
        tzVerdict.textContent = match ? `浏览器时区与出口 IP (${exitTz}) 一致` : `本地 ${tz} ≠ 出口 ${exitTz}（可能暴露代理特征）`;
      }
    } catch {
      const pill = root.querySelector('#det-ip-pill');
      if (pill) { pill.className = 'det-pill det-warn'; pill.textContent = '离线/受限'; }
    }

    // WebRTC STUN 检测
    try {
      const ips = new Set();
      if (typeof RTCPeerConnection === 'function') {
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] });
        pc.createDataChannel('mw');
        pc.onicecandidate = (ev) => {
          const cand = ev.candidate?.candidate || '';
          const m = /([0-9]{1,3}(?:\.[0-9]{1,3}){3}|[a-f0-9:]{6,})/i.exec(cand);
          if (m) ips.add(m[1]);
        };
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await new Promise((res) => setTimeout(res, 1400));
        pc.close();
      }
      if (ctx.signal.aborted) return;
      const list = [...ips];
      const leaked = exitIp && list.some((ip) => ip !== exitIp && !/^(10\.|192\.168\.|127\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip));
      const pill = root.querySelector('#det-rtc-pill');
      const kv = root.querySelector('#det-rtc-kv');
      if (pill && kv) {
        pill.className = `det-pill ${leaked ? 'det-bad' : 'det-good'}`;
        pill.textContent = leaked ? '发现不同公网IP' : '安全';
        kv.innerHTML = `
          <dt>候选地址</dt><dd>${list.length ? esc(list.join(', ')) : '未暴露公网地址（mDNS 或已屏蔽）'}</dd>
          <dt>判定</dt><dd>${leaked ? 'WebRTC 暴露了与 HTTP 出口不同的 IP' : '未发现绕过代理的 WebRTC 公网泄漏'}</dd>`;
      }
    } catch {
      /* 忽略 */
    }

    // Cloudflare Trace
    try {
      const r = await fetch('https://1.1.1.1/cdn-cgi/trace', { signal: ctx.signal });
      const txt = await r.text();
      if (ctx.signal.aborted) return;
      const map = Object.fromEntries(txt.trim().split('\n').map((l) => l.split('=')));
      const pill = root.querySelector('#det-cf-pill');
      const kv = root.querySelector('#det-cf-kv');
      if (pill && kv) {
        pill.className = 'det-pill det-good';
        pill.textContent = map.colo || '已连接';
        kv.innerHTML = `
          <dt>CF 观察 IP</dt><dd>${esc(map.ip || '—')} (${esc(map.loc || '—')})</dd>
          <dt>协议 / TLS</dt><dd>${esc(map.http || '—')} · ${esc(map.tls || '—')} · SNI=${esc(map.sni || '—')}</dd>
          <dt>WARP 状态</dt><dd>${esc(map.warp || 'off')}</dd>`;
      }
    } catch {
      const pill = root.querySelector('#det-cf-pill');
      if (pill) { pill.className = 'det-pill det-warn'; pill.textContent = '不可达'; }
    }
  })();
}

async function renderPing(root, ctx) {
  root.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="page-head">
        <div>
          <h1>在线 Ping 与连接时延测试</h1>
          <p>通过当前浏览器直连国内外常见服务节点，测量真实 HTTPS 握手与往返时延（中位数）</p>
        </div>
        <button type="button" class="btn btn-primary" id="ping-start">重新测速</button>
      </div>
      <div class="ping-grid" id="ping-grid">
        ${PING_TARGETS.map((t, i) => `
          <div class="ping-tile" data-idx="${i}">
            <div>
              <div class="ping-name">${esc(t.name)}</div>
              <div class="ping-cat">${esc(t.cat)}</div>
            </div>
            <span class="ping-ms" id="ping-val-${i}">测量中…</span>
          </div>`).join('')}
      </div>
    </div>`;

  async function runAll() {
    await Promise.all(PING_TARGETS.map(async (t, i) => {
      const el = root.querySelector(`#ping-val-${i}`);
      if (el) el.textContent = '测量中…';
      await probeRtt(t.url, ctx.signal); // 预热连接
      const samples = [];
      for (let k = 0; k < 2; k += 1) {
        const ms = await probeRtt(t.url, ctx.signal);
        if (ms !== null) samples.push(ms);
      }
      if (ctx.signal.aborted || !el) return;
      if (!samples.length) {
        el.textContent = '超时';
        el.className = 'ping-ms det-bad det-pill';
        return;
      }
      samples.sort((a, b) => a - b);
      const med = samples[Math.floor(samples.length / 2)];
      el.textContent = `${med} ms`;
      el.className = `ping-ms det-pill ${med < 160 ? 'det-good' : med < 380 ? 'det-warn' : 'det-bad'}`;
    }));
  }

  root.querySelector('#ping-start')?.addEventListener('click', runAll);
  runAll();
}

function renderValueCalc(root) {
  const today = new Date();
  const future = new Date(today.getTime() + 180 * 86400_000);
  const fmt = (d) => d.toISOString().slice(0, 10);

  root.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="page-head">
        <div>
          <h1>VPS 剩余价值计算器</h1>
          <p>按续费金额、计费周期、到期日与转让价即时计算 VPS 净剩余价值与溢价金额</p>
        </div>
      </div>
      <div class="calc-grid">
        <div class="card card-pad">
          <div class="calc-fields">
            <div class="calc-field">
              <label for="vc-price">续费价格</label>
              <input type="number" id="vc-price" value="49.9" min="0" step="0.01">
            </div>
            <div class="calc-field">
              <label for="vc-currency">币种 / 参考汇率 (兑 CNY)</label>
              <select id="vc-currency">
                <option value="7.25" selected>USD 美元 (7.25)</option>
                <option value="7.85">EUR 欧元 (7.85)</option>
                <option value="1">CNY 人民币 (1.00)</option>
                <option value="0.93">HKD 港币 (0.93)</option>
              </select>
            </div>
            <div class="calc-field">
              <label for="vc-cycle">付款周期（天）</label>
              <select id="vc-cycle">
                <option value="30">月付 (30 天)</option>
                <option value="90">季付 (90 天)</option>
                <option value="180">半年付 (180 天)</option>
                <option value="365" selected>年付 (365 天)</option>
                <option value="1095">三年付 (1095 天)</option>
              </select>
            </div>
            <div class="calc-field">
              <label for="vc-expire">到期日期</label>
              <input type="date" id="vc-expire" value="${fmt(future)}">
            </div>
            <div class="calc-field">
              <label for="vc-ask">卖家出价（人民币 CNY）</label>
              <input type="number" id="vc-ask" value="200" min="0" step="1">
            </div>
          </div>
        </div>
        <div class="card card-pad" id="vc-result"></div>
      </div>
    </div>`;

  function recalc() {
    const price = Math.max(0, Number(root.querySelector('#vc-price')?.value) || 0);
    const rate = Number(root.querySelector('#vc-currency')?.value) || 1;
    const cycle = Math.max(1, Number(root.querySelector('#vc-cycle')?.value) || 365);
    const expStr = root.querySelector('#vc-expire')?.value;
    const ask = Math.max(0, Number(root.querySelector('#vc-ask')?.value) || 0);

    const nowMs = new Date(fmt(new Date())).getTime();
    const expMs = expStr ? new Date(expStr).getTime() : nowMs;
    const remDays = Math.max(0, Math.round((expMs - nowMs) / 86400_000));
    const totalCny = price * rate;
    const remainCny = (remDays / cycle) * totalCny;
    const diff = ask - remainCny;

    const out = root.querySelector('#vc-result');
    if (out) {
      out.innerHTML = `
        <div class="calc-stat">
          <div class="calc-stat-label">折合剩余价值（CNY）</div>
          <div class="calc-stat-val">¥ ${remainCny.toFixed(2)}</div>
        </div>
        <div class="calc-stat">
          <div class="calc-stat-label">剩余天数 / 周期占比</div>
          <div class="calc-stat-val">${remDays} 天 (${Math.min(999, Math.round((remDays / cycle) * 100))}%)</div>
        </div>
        <div class="calc-stat">
          <div class="calc-stat-label">溢价评估（出价 - 剩余价值）</div>
          <div class="calc-stat-val">${diff >= 0 ? `溢价 +¥ ${diff.toFixed(2)}` : `折价 -¥ ${Math.abs(diff).toFixed(2)}`}</div>
        </div>`;
    }
  }

  root.addEventListener('input', recalc);
  root.addEventListener('change', recalc);
  recalc();
}

function renderAbout(root) {
  root.innerHTML = `
    <div class="mw-tool-wrap">
      <div class="page-head">
        <div>
          <h1>数据来源说明与 VPS 行业黑话</h1>
          <p>MeowVPS 多源 IP 质量检测终端的数据源构成、自动打码机制与常见测评术语</p>
        </div>
        <a href="#/" class="btn btn-primary">去查 IP 质量</a>
      </div>
      <div class="card card-pad">
        <h3>11 个核心质量数据源（免 Key 即可运行，配置商业 Key 自动解锁完整风控列）</h3>
        <p>查询时后端并行拉取以下 11 个质量源 + 免费补充源（ipwho.is、ip-api.com、RIPE Stat）+ 4 个实时 DNSBL + 4 个静态黑名单：</p>
        <div class="glossary-grid">
          ${QUALITY_SOURCES.map((s) => `
            <div class="glossary-item">
              <b>${esc(s.name)} <span class="badge">${s.key === 'none' ? '免 Key' : s.key === 'optional' ? '可选 Key' : '商业 Key'}</span></b>
              <p>${esc(s.role)}</p>
            </div>`).join('')}
        </div>
      </div>
      <div class="page-head mt-24">
        <div>
          <h1>VPS 测评常见术语（行业黑话）</h1>
        </div>
      </div>
      <div class="glossary-grid">
        ${GLOSSARY.map(([term, desc]) => `
          <div class="glossary-item">
            <b>${esc(term)}</b>
            <p>${esc(desc)}</p>
          </div>`).join('')}
      </div>
    </div>`;
}

export default async function renderTools(root, ctx) {
  if (ctx.key === 'detector') return renderDetector(root, ctx);
  if (ctx.key === 'ping') return renderPing(root, ctx);
  if (ctx.key === 'value-calc') return renderValueCalc(root, ctx);
  return renderAbout(root, ctx);
}
