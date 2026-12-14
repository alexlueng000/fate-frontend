import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import type { TimeCorrectionInfo } from '@/app/lib/chat/types';

function duration(seconds: number) {
  const n = Math.abs(seconds);
  const pad = (x: number) => String(x).padStart(2, '0');
  return (seconds < 0 ? '−' : '+') + pad(Math.floor(n / 3600)) + ':' +
    pad(Math.floor(n / 60) % 60) + (n % 60 ? ':' + pad(n % 60) : '');
}

/** Only show metadata from the actual chart; do not infer settings for old records. */
export default function TimeCorrectionNotice({ info }: { info?: TimeCorrectionInfo | null }) {
  if (!info) return null;
  const warnings = Array.isArray(info.warnings)
    ? [...new Set(info.warnings.filter((text): text is string => typeof text === 'string' && Boolean(text.trim())))]
    : [];
  const ctx = info.birth_context;
  if (ctx) return <aside className="my-3 break-words text-sm leading-6">
    {warnings.map(text => <p key={text} role="status">{displayLabel(text)}</p>)}
    <details>
      <summary className="cursor-pointer">{localizedText('city_details')}</summary>
      <p>{ctx.label} · {localizedText('city_lng')} {ctx.longitude}°</p>
      <p>{localizedText('city_zone')} {ctx.timezone} (UTC{duration(ctx.offset_seconds)})</p>
      <p>{localizedText('city_dst')} {duration(ctx.dst_seconds)}</p>
      <p>{localizedText('city_clock')} {ctx.local_time}</p>
      {typeof ctx.equation_seconds === 'number' && <p>{localizedText('city_eot')} {duration(ctx.equation_seconds)}</p>}
      <p>{localizedText('city_delta')} {duration(ctx.correction_seconds)}</p>
      <p>{localizedText(info.time_correction_method === 'none' ? 'city_clock' : info.time_correction_method === 'apparent_solar' ? 'city_true' : 'city_mean')} {info.solar_date}</p>
    </details>
  </aside>;
  if (!warnings.length && info.time_correction_method === 'longitude_only') {
    warnings.push('仅应用经度修正，未计入均时差。');
  }
  if (!warnings.length) return null;
  return (
    <aside aria-label={localizedText('ui_7d13f35e0c34c4')} className="my-3 border border-[var(--color-border)] bg-[var(--color-bg-alt)] px-4 py-3 text-sm leading-6 text-[var(--color-text-secondary)]">
      <p className="font-medium text-[var(--color-text-primary)]">{localizedText('ui_7d13f35e0c34c4')}</p>
      {warnings.map(text => <p key={text}>{displayLabel(text)}</p>)}
    </aside>
  );
}
