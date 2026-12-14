'use client';

import { useEffect, useState } from 'react';
import { api } from '@/app/lib/api';
import { t } from '@/app/lib/i18n';

type City = { city_id: number; label: string; timezone: string };
export type BirthOptions = {
  city_id?: number;
  fold?: 0 | 1 | null;
  leap_month?: boolean;
  use_true_solar?: boolean;
};

export default function BirthCity({ value, change, options, update, lunar }: {
  value: string;
  change: (value: string) => void;
  options: BirthOptions;
  update: (options: BirthOptions) => void;
  lunar: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<City[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!open) return;
    const request = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(api('/bazi/cities?q=' + encodeURIComponent(value.trim())), {signal: request.signal});
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error();
        if (!request.signal.aborted) {
          setResults(rows);
          setStatus(rows.length ? '' : t('city_empty'));
        }
      } catch {
        if (!request.signal.aborted) setStatus(t('city_failed'));
      }
    }, 220);
    return () => { clearTimeout(timer); request.abort(); };
  }, [value, open]);

  const field = 'block w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-base';
  return <div className="space-y-2 text-sm text-[var(--color-text-secondary)]">
    <div onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <input id="birth-location" className={field} value={value} autoComplete="off" maxLength={100}
        aria-label={t('city_search')} placeholder={t('city_search')} onFocus={() => setOpen(true)}
        onChange={e => {
          change(e.target.value);
          update({...options, city_id: undefined, fold: null});
          setResults([]); setStatus(''); setOpen(true);
        }} />
      {open && <div className="max-h-52 overflow-y-auto" aria-live="polite">
        {status}
        {results.map(city => <button type="button" key={city.city_id}
          className="block w-full border-b border-[var(--color-border)] px-3 py-2 text-left hover:bg-[var(--color-bg-alt)]"
          onMouseDown={e => e.preventDefault()}
          onClick={() => {
            change(city.label);
            update({...options, city_id: city.city_id, fold: null});
            setOpen(false); setResults([]);
          }}>
          {city.label} <small className="block">{city.timezone} · #{city.city_id}</small>
        </button>)}
      </div>}
    </div>
    <p className="text-xs">{t('city_help')} <a className="underline" href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a></p>
    {lunar && <label className="block"><input type="checkbox" checked={!!options.leap_month}
      onChange={e => update({...options, leap_month: e.target.checked})} /> {t('city_leap')}</label>}
    <label className="block">{t('city_mode')}
      <select className={field} value={options.use_true_solar === false ? 'clock' : 'mean'}
        onChange={e => update({...options, use_true_solar: e.target.value === 'mean'})}>
        <option value="mean">{t('city_mean')}</option>
        <option value="clock">{t('city_clock')}</option>
        <option disabled value="true">{t('city_true')}</option>
      </select>
    </label>
    <details open={options.fold != null}>
      <summary className="cursor-pointer text-xs">{t('city_repeat')}</summary>
      <select className={field} aria-label={t('city_repeat')} value={options.fold ?? ''}
        onChange={e => update({...options, fold: e.target.value === '' ? null : e.target.value === '0' ? 0 : 1})}>
        <option value="">{t('city_auto')}</option>
        <option value="0">{t('city_first')}</option>
        <option value="1">{t('city_second')}</option>
      </select>
    </details>
  </div>;
}
