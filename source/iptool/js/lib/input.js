// 查询输入分类：与后端 parseTarget/parseProxy 的“像什么”判断保持一致，仅用于前端路由。
const MAX_QUERY_LENGTH = 320;

export function trimQuery(raw) {
  return String(raw ?? '').trim().slice(0, MAX_QUERY_LENGTH);
}

// http(s)/socks5 URL（必须带端口），或形如 user:pass@host:port / host:port 的代理串。
// 注意：https://example.com 这类普通 URL 不是代理，交由后端按非法输入处理。
export function looksLikeProxy(raw) {
  const s = trimQuery(raw);
  if (!s) return false;
  if (/^(?:https?|socks5):\/\/\S+:\d{1,5}\/?$/i.test(s)) return true;
  if (/^[^\s@]+@[^\s@]+:\d{1,5}$/.test(s)) return true;
  if (/^(?:\[[0-9a-f:.]+\]|[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?):\d{1,5}$/i.test(s)) return true;
  return false;
}

// ASN：AS13335 或纯数字（1-10 位）。纯数字不会与 IPv4/域名混淆。
export function looksLikeAsn(raw) {
  const s = trimQuery(raw);
  return /^(?:AS)?\d{1,10}$/i.test(s);
}

export function normalizeAsnQuery(raw) {
  const s = trimQuery(raw);
  return /^\d+$/.test(s) ? `AS${s}` : s.toUpperCase();
}
