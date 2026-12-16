'use client';
import { getWuxing, wuxingColor } from '@/app/components/WuXing';

interface FourPillars {
  year?: string[];
  month?: string[];
  day?: string[];
  hour?: string[];
}

interface MiniPillarsProps {
  fourPillars?: FourPillars | null;
  loading?: boolean;
}

const PILLARS = [
  { key: 'year',  label: '年柱' },
  { key: 'month', label: '月柱' },
  { key: 'day',   label: '日柱' },
  { key: 'hour',  label: '时柱' },
] as const;

export function MiniPillars({ fourPillars, loading }: MiniPillarsProps) {
  const data = [
    { gan: fourPillars?.year?.[0],  zhi: fourPillars?.year?.[1] },
    { gan: fourPillars?.month?.[0], zhi: fourPillars?.month?.[1] },
    { gan: fourPillars?.day?.[0],   zhi: fourPillars?.day?.[1] },
    { gan: fourPillars?.hour?.[0],  zhi: fourPillars?.hour?.[1] },
  ];

  return (
    <div
      className="grid grid-cols-4 divide-x divide-[var(--color-border)]"
      role="group"
      aria-label="四柱命盘"
    >
      {PILLARS.map(({ key, label }, i) => {
        const { gan, zhi } = data[i];
        const isDay = key === 'day';
        const showSkeleton = loading && !gan && !zhi;

        return (
          <div
            key={key}
            className={`flex flex-col items-center py-3 ${isDay ? 'bg-[#f8efda]' : 'bg-[#fffaf1]'}`}
            aria-label={`${label} ${gan ?? ''}${zhi ?? ''}`.trim()}
          >
            <span
              className="font-sans text-xs font-medium tracking-[0.14em] text-[#65584d] mb-2"
              aria-hidden
            >
              {label}
            </span>
            {showSkeleton ? (
              <div className="flex flex-col items-center gap-1 py-0.5">
                <div className="w-5 h-5 rounded-[var(--radius-sm)] bg-[var(--color-border)]/50 animate-pulse" />
                <div className="w-5 h-4 rounded-[var(--radius-sm)] bg-[var(--color-border)]/50 animate-pulse" />
              </div>
            ) : (
              <div className="flex flex-col items-center leading-[1.05] font-serif">
                <span
                  className="text-2xl font-medium"
                  style={{ color: wuxingColor(getWuxing(gan ?? '')) }}
                >
                  {gan || '—'}
                </span>
                <span className="mt-1 text-2xl" style={{ color: wuxingColor(getWuxing(zhi ?? '')) }}>
                  {zhi || '—'}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
