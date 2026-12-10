'use client';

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
    <header><div><h2 id="dayun-heading">大运</h2><p className={styles.caption}>{ordered.length ? `${ordered[0].age} 岁起运 · ${ordered[0].start_year} 年起，按年份查看人生阶段` : '这份档案暂未保存大运信息。'}</p></div>
      {ordered.length > 0 && <div className={styles.scrollActions}><button type="button" aria-label="查看前面的大运" onClick={() => scroll.current?.scrollBy({ left: -300 })}>←</button><button type="button" aria-label="查看后面的大运" onClick={() => scroll.current?.scrollBy({ left: 300 })}>→</button></div>}
    </header>
    {ordered.length > 0 && <><p className={styles.caption}>从左到右依次排列，可左右滑动 · 当前阶段按年份标记</p><div ref={scroll} className={styles.dayunScroll} tabIndex={0} role="region" aria-label="大运横向时间轴，可左右滚动">
      <ol className={styles.timeline}>{ordered.map((item, index) => {
        const end = (ordered[index + 1]?.start_year ?? item.start_year + 10) - 1;
        return <li key={`${item.start_year}-${index}`} aria-current={index === current ? 'step' : undefined}>
          <span className={styles.phase}>{index === current ? '当前大运' : `第${index + 1}步`}</span>
          <span className={styles.dot} aria-hidden="true" />
          <strong className={styles.dayunPillar}>{item.pillar?.map((char, i) => <span key={i} style={{ color: wuxingColor(getWuxing(char)) }}>{char}</span>)}</strong>
          <span>{dayGan && item.pillar?.[0] ? getShiShen(dayGan, item.pillar[0]) : '—'}</span>
          <span className={styles.years}>{item.start_year}–{end}</span>
          <small>{item.age}–{item.age + end - item.start_year} 岁</small>
        </li>;
      })}</ol>
    </div></>}
  </section>;
}
