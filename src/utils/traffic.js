/**
 * 月流量告警共用工具
 * - 规范化：limit(GB) 与阈值百分比，读写两侧唯一入口，避免 "1000"/"1000.0"/1000 之类
 *   字符串/浮点格式差异导致相等判定失真。
 * - getTrafficUsageBytes：与前端 useServerCardData.getTrafficUsageBytes 算法逐一对齐
 *   （total/ul/dl/max，GB = 1024³）。
 */

export const GB = 1024 * 1024 * 1024;
export const GB_DECIMAL = 1000 * 1000 * 1000;

// 规范化逐台流量计量单位：'gb' = 十进制 GB(1000³，与按 GB 计费的商家口径一致)；
// 其余（含未设置）一律 'gib' = 二进制 GiB(1024³，历史默认行为不变)。
export function normalizeTrafficUnit(value) {
  return String(value ?? '').trim().toLowerCase() === 'gb' ? 'gb' : 'gib';
}

// 单位 → 每单位字节数（限额换算与展示口径共用）
export function trafficUnitBytes(unit) {
  return normalizeTrafficUnit(unit) === 'gb' ? GB_DECIMAL : GB;
}

// 规范化 traffic_limit（单位 GB）：有限正数否则 0
export function normalizeTrafficLimitGb(value) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// 规范化阈值百分比：整数并夹取到 0..100
export function normalizePct(value) {
  const n = typeof value === 'number' ? value : parseInt(value, 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

// 逐台月流量告警阈值三态规范化：
// - null / undefined / ''（未设置）→ null：跟随全局阈值
// - 其余（含显式 0）→ 夹取到 0..100 的整数：0 = 该服务器显式关闭告警
export function normalizePctOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : parseInt(value, 10);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, n));
}

// 按计算类型取当月已用字节
export function getTrafficUsageBytes(rxMonthly, txMonthly, calcType) {
  const rx = parseFloat(rxMonthly) || 0;
  const tx = parseFloat(txMonthly) || 0;
  switch (calcType) {
    case 'dl': return rx;
    case 'ul': return tx;
    case 'max': return Math.max(rx, tx);
    default: return rx + tx; // total
  }
}
