'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';


import { useEffect, useRef } from 'react';
import type { DayunItem } from '@/app/lib/chat/types';
import { getShiShen } from '@/app/lib/bazi/shishen';
import { getWuxing, wuxingColor } from '@/app/components/WuXing';
import styles from './profile.module.css';

export function ProfileDayun({ items, dayGan }: { items: DayunItem[]; dayGan: string }) {
  const scroll = useRef<HTMLDivElement>(null);
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date()));
  const ordered = items.filter(item => Number.isFinite(item.start_year) && Number.isFinite(item.age)).slice().sort((a, b) => a.start_year - b.start_year);
  const current = ordered.findIndex((item, index) => year >= item.start_year && year < (ordered[index + 1]?.start_year ?? item.start_year + 10));

  useEffect(() => {
    const container = scroll.current;
    const active = container?.querySelector<HTMLElement>('[aria-current="step"]');
    if (container && active) container.scrollLeft = Math.max(0, active.offsetLeft - container.offsetLeft - (container.clientWidth - active.clientWidth) / 2);
  }, [current]);

  return <section className={styles.dayun} aria-labelledby="dayun-heading">
    <header><div><h2 id="dayun-heading">{localizedText('ui_b74aef61016972')}</h2><p className={styles.caption}>{displayLabel(ordered.length ? localizedFormat('ui_1efae8ef12c4f5', { value0: ordered[0].age, value1: ordered[0].start_year }) : localizedText('ui_a0c669cbd14301'))}</p></div>
      {ordered.length > 0 && <div className={styles.scrollActions}><button type="button" aria-label={localizedText('ui_0e50c461d9e7d4')} onClick={() => scroll.current?.scrollBy({ left: -300 })}>←</button><button type="button" aria-label={localizedText('ui_f62f82853f35fc')} onClick={() => scroll.current?.scrollBy({ left: 300 })}>→</button></div>}
    </header>
    {ordered.length > 0 && <><p className={styles.caption}>{localizedText('ui_94ae2a2978eb65')}</p><div ref={scroll} className={styles.dayunScroll} tabIndex={0} role="region" aria-label={localizedText('ui_5b946d5e16d398')}>
      <ol className={styles.timeline}>{ordered.map((item, index) => {
        const end = (ordered[index + 1]?.start_year ?? item.start_year + 10) - 1;
        return <li key={`${item.start_year}-${index}`} aria-current={index === current ? 'step' : undefined}>
          <span className={styles.phase}>{displayLabel(index === current ? localizedText('ui_1fdfbd5f21904d') : localizedFormat('ui_c1e906e69cb308', { value0: index + 1 }))}</span>
          <span className={styles.dot} aria-hidden="true" />
          <strong className={styles.dayunPillar}>{item.pillar?.map((char, i) => <span key={i} style={{ color: wuxingColor(getWuxing(char)) }}>{displayLabel(char)}</span>)}</strong>
          <span>{displayLabel(dayGan && item.pillar?.[0] ? getShiShen(dayGan, item.pillar[0]) : '—')}</span>
          <span className={styles.years}>{item.start_year}–{end}</span>
          <small>{item.age}–{item.age + end - item.start_year} {localizedText('ui_c0386dca8b1d2e')}</small>
        </li>;
      })}</ol>
    </div></>}
  </section>;
}
