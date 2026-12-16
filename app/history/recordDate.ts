const zone = 'Asia/Shanghai';
const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
const time = new Intl.DateTimeFormat('zh-CN', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function recordDate(value: string, now = Date.now()) {
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  if (Number.isNaN(date.getTime())) return { label: '其他记录', time: '' };
  const day = dayKey.format(date);
  const label = day === dayKey.format(now) ? '今天'
    : day === dayKey.format(now - 86400000) ? '昨天'
    : date.toLocaleDateString('zh-CN', { timeZone: zone, year: 'numeric', month: 'long', day: 'numeric' });
  return { label, time: time.format(date) };
}
