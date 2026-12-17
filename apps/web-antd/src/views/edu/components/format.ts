/**
 * 时间戳（毫秒）/日期字符串 → 标准日期时间显示（YYYY-MM-DD HH:mm:ss）
 */
export function formatDateTime(v?: null | number | string): string {
  if (v === null || v === undefined || v === '') {
    return '-';
  }
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) {
    return String(v);
  }
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** 仅日期（YYYY-MM-DD） */
export function formatDate(v?: null | number | string): string {
  return formatDateTime(v).slice(0, 10);
}
