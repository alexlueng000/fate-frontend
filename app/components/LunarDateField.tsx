'use client';

import { useEffect, useState } from 'react';
import { api } from '@/app/lib/api';
import { displayLabel } from '@/app/lib/i18n/display';

type Month = { month: number; days: number; first: string };
const pad = (n: number) => String(n).padStart(2, '0');

export default function LunarDateField({ value, leap, onChange }: {
  value: string;
  leap?: boolean;
  onChange: (date: string, leap: boolean) => void;
}) {
  const [initialYear, initialMonth, initialDay] = value.split('-');
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(Number(initialMonth || 0) * (leap ? -1 : 1));
  const [months, setMonths] = useState<Month[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const validYear = /^[1-9]\d{3}$/.test(year) && Number(year) <= new Date().getFullYear();

  useEffect(() => {
    if (!validYear) return;
    const request = new AbortController();
    fetch(api('/bazi/lunar-months?year=' + year), { signal: request.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (!Array.isArray(rows) || !rows.length) throw new Error();
        if (!request.signal.aborted) setMonths(rows);
      })
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [year, validYear, retry]);

  const selected = months.find(m => m.month === month);
  const day = Number(initialDay || 0);
  // Use UTC arithmetic on civil dates so a browser's DST never shifts the preview.
  const solar = selected && day && day <= selected.days
    ? new Date(Date.parse(selected.first + 'T00:00:00Z') + (day - 1) * 86400000).toISOString().slice(0, 10)
    : null;
  const field = 'min-h-11 min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-2 text-base';
  return <div className="space-y-2">
    <div className="grid grid-cols-3 gap-1">
      <input id="birth-date" aria-label={displayLabel('农历年')} inputMode="numeric" placeholder="YYYY"
        className={field} maxLength={4} value={year} onChange={e => {
          setYear(e.target.value.replace(/\D/g, '')); setMonths([]); setMonth(0); setFailed(false);
          onChange('', false);
        }} />
      <select aria-label={displayLabel('农历月')} className={field} disabled={!months.length} value={month}
        onChange={e => { setMonth(Number(e.target.value)); onChange('', Number(e.target.value) < 0); }}>
        <option value={0}>月</option>
        {months.map(m => <option key={m.month} value={m.month}>
          {m.month < 0 ? displayLabel('闰') : ''}{Math.abs(m.month)}月
        </option>)}
      </select>
      <select aria-label={displayLabel('农历日')} className={field} disabled={!selected} value={day}
        onChange={e => onChange(e.target.value === '0' ? '' :
          year + '-' + pad(Math.abs(month)) + '-' + pad(Number(e.target.value)), month < 0)}>
        <option value={0}>日</option>
        {Array.from({ length: selected?.days ?? 0 }, (_, i) => <option key={i} value={i + 1}>{i + 1}日</option>)}
      </select>
    </div>
    {year.length === 4 && !validYear && <p role="alert">{displayLabel('请核对出生年份')}</p>}
    {failed && <button className="underline" type="button" onClick={() => { setFailed(false); setRetry(n => n + 1); }}>
      {displayLabel('月份加载失败，点击重试')}</button>}
    {solar && <p role="status" className="text-sm">{displayLabel('对应公历')} {solar}</p>}
  </div>;
}
