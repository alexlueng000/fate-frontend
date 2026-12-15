'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/app/lib/api';
import { locale, t } from '@/app/lib/i18n';

type City = { city_id: number; label: string; timezone: string };
export type BirthOptions = {
  city_id?: number;
  fold?: 0 | 1 | null;
  leap_month?: boolean;
  use_true_solar?: boolean;
  equation_of_time?: boolean;
};

export default function BirthCity({ value, change, options, update, compact = false }: {
  compact?: boolean;
  value: string;
  change: (value: string) => void;
  options: BirthOptions;
  update: (options: BirthOptions) => void;
}) {
  const picker = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<City[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [retry, setRetry] = useState(0);
  const [active, setActive] = useState(-1);
  const [selectedCity, setSelectedCity] = useState<City>();
  const query = options.city_id ? '' : value.trim();
  const mode = options.use_true_solar === false ? 'clock' : options.equation_of_time ? 'true' : 'mean';

  useEffect(() => {
    if (!open) return;
    // Collapsing on blur can move the submit button between press and
    // release, swallowing the click. Wait for the completed interaction.
    const closeOutside = (event: Event) => {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('click', closeOutside, true);
    document.addEventListener('keyup', closeOutside, true);
    return () => {
      document.removeEventListener('click', closeOutside, true);
      document.removeEventListener('keyup', closeOutside, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const request = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(api('/bazi/cities?' + new URLSearchParams({ q: query, language: locale })), {signal: request.signal});
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error();
        if (!request.signal.aborted) {
          setResults(rows);
          setStatus('ready');
        }
      } catch {
        if (!request.signal.aborted) setStatus('failed');
      }
    }, query ? 220 : 0);
    return () => { clearTimeout(timer); request.abort(); };
  }, [query, open, retry]);

  function edit(text: string) {
    change(text);
    update({...options, city_id: undefined, fold: null});
    setResults([]); setActive(-1); setStatus('loading'); setOpen(true);
    if (text.trim() === query) setRetry(n => n + 1);
  }

  function select(city: City) {
    setSelectedCity(city);
    change(city.label);
    update({...options, city_id: city.city_id, fold: null});
    setOpen(false); setActive(-1); setResults([]); setStatus('loading');
    input.current?.blur();
  }

  const field = 'block min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-base';
  const timeSettings = <div className="space-y-3">
    <p className="text-xs leading-5">{t('city_help')} <a className="underline" href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a></p>
    <label className="block">{t('city_mode')}
      <select className={field} value={mode} onChange={e => update({...options,
        use_true_solar: e.target.value !== 'clock', equation_of_time: e.target.value === 'true'})}>
        <option value="mean">{t('city_mean')}</option>
        <option value="clock">{t('city_clock')}</option>
        <option value="true">{t('city_true')}</option>
      </select>
    </label>
    {mode === 'true' && <p className="text-xs leading-5">{t('city_true_note')}</p>}
    <details open={options.fold != null}>
      <summary className="cursor-pointer py-2 text-xs">{t('city_repeat')}</summary>
      <select className={field} aria-label={t('city_repeat')} value={options.fold ?? ''}
        onChange={e => update({...options, fold: e.target.value === '' ? null : e.target.value === '0' ? 0 : 1})}>
        <option value="">{t('city_auto')}</option>
        <option value="0">{t('city_first')}</option>
        <option value="1">{t('city_second')}</option>
      </select>
    </details>
  </div>;
  return <div className="min-w-0 space-y-3 text-sm text-[var(--color-text-secondary)]">
    <div ref={picker}
      onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <div className="relative">
        <input ref={input} id="birth-location" className={field + ' pr-11'} value={value} autoComplete="off" maxLength={100}
          role="combobox" aria-expanded={open} aria-controls={open ? 'city-list' : undefined} aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? 'city-' + active : undefined}
          aria-label={t('city_search')} placeholder={t('city_search')}
          onFocus={() => { setActive(-1); setOpen(true); if (options.city_id) input.current?.select(); }}
          onClick={() => { if (options.city_id) input.current?.select(); setOpen(true); }} onChange={e => edit(e.target.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter' && open && results[active]) {
              e.preventDefault(); select(results[active]);
            } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
              e.preventDefault(); setOpen(true);
              const next = e.key === 'ArrowDown' ? (active + 1) % results.length : (active <= 0 ? results.length : active) - 1;
              setActive(next);
              list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
            }
          }} />
        {value && <button type="button" className="absolute inset-y-0 right-0 w-11 text-xl" aria-label={t('city_clear')}
          onMouseDown={e => e.preventDefault()} onClick={() => { edit(''); input.current?.focus(); }}>×</button>}
      </div>
      {open && <div className="mt-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
        <div role="status" className="px-3 py-2 text-xs">
          {status === 'loading' ? t('city_wait') : status === 'failed' ? t('city_failed') :
            !results.length ? t('city_empty') : query ? t('city_results') : t('city_popular')}
          {status === 'failed' && <button type="button" className="ml-2 underline" onMouseDown={e => e.preventDefault()}
            onClick={() => { input.current?.focus(); setStatus('loading'); setRetry(n => n + 1); }}>{t('city_retry')}</button>}
        </div>
        <div ref={list} id="city-list" role="listbox" aria-label={t('city_results')} className="max-h-56 overflow-y-auto overscroll-contain">
          {results.map((city, i) => <button type="button" role="option" aria-selected={active === i} id={'city-' + i}
            tabIndex={-1} key={city.city_id}
            className="block min-h-12 w-full border-t border-[var(--color-border)] px-3 py-2 text-left hover:bg-[var(--color-bg-alt)] aria-selected:bg-[var(--color-bg-alt)]"
            onMouseDown={e => e.preventDefault()} onClick={() => select(city)}>
            <span className="font-medium text-[var(--color-text-primary)]">{city.label}</span>
            <small className="block">{city.timezone.replaceAll('_', ' ')}</small>
          </button>)}
        </div>
      </div>}
    </div>
    {compact && selectedCity && selectedCity.city_id === options.city_id &&
      <p role="status">{t('city_zone')} · {selectedCity.timezone.replaceAll('_', ' ')}</p>}
    {compact ? <details open={options.fold != null}>
      <summary className="cursor-pointer py-2">{t('birth_mode')} · {t(mode === 'clock' ? 'city_clock' : mode === 'true' ? 'birth_true' : 'birth_mean')}</summary>
      {timeSettings}
    </details> : timeSettings}
  </div>;
}
