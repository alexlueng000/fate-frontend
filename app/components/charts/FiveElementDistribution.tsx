'use client';

import { useId, useState, type CSSProperties } from 'react';
import type { ElementDistributionData } from '@/app/lib/bazi/elementDistribution';
import styles from './FiveElementDistribution.module.css';
import type { Interpretation } from '@/app/lib/bazi/useProfileAnalysis';

const COLORS = { 木: '#3B8F5B', 火: '#E05A3C', 土: '#C4A35A', 金: '#B8B8B8', 水: '#2E5A88' };

/** JSON-driven distribution view. Interpretation is intentionally not inferred from counts. */
export default function FiveElementDistribution({ data, interpretation }: { data: ElementDistributionData | null; interpretation?: Interpretation | null }) {
  const id = useId();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<string | null>(null);
  return (
    <section className={styles.module} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <div><h2 id={`${id}-title`}>五行分布</h2><p>明干与地支本气 · 数量占比</p></div>
        <span className={styles.method}>未加权统计</span>
      </header>
      {!data ? <p className={styles.empty}>命盘信息不完整，暂无法展示五行分布。</p> : (
        <div className={styles.layout}>
          <div className={styles.chart}>
            <p className={styles.hint}>点击五行，查看干支来源与统计说明</p>
            {data.elements.map(row => {
              const isDayMaster = row.name === data.dayMasterElement;
              const open = expanded === row.name;
              const sources = row.sources.length ? row.sources.join('、') : '明干与地支本气中未出现；不代表藏干中没有。';
              return (
                <div key={row.name} className={styles.item} style={{ '--element': COLORS[row.name] } as CSSProperties}
                  onMouseEnter={() => setTooltip(row.name)} onMouseLeave={() => setTooltip(null)}>
                  <button type="button" className={`${styles.row} ${isDayMaster ? styles.dayMaster : ''}`}
                    aria-expanded={open} aria-controls={`${id}-${row.name}-details`}
                    aria-describedby={tooltip === row.name && !open ? `${id}-${row.name}-tip` : undefined}
                    onFocus={() => setTooltip(row.name)} onBlur={() => setTooltip(null)}
                    onKeyDown={event => { if (event.key === 'Escape') setTooltip(null); }}
                    onClick={() => { setExpanded(open ? null : row.name); setTooltip(null); }}>
                    <span className={styles.name}><i aria-hidden="true" />{row.name}</span>
                    <span className={styles.value}>{row.value}%</span>
                    <span className={styles.tags}>{isDayMaster && <span>日主</span>}{interpretation?.useful.elements.includes(row.name) && <span className={styles.useful}>喜</span>}{interpretation?.unfavorable.elements.includes(row.name) && <span className={styles.unfavorable}>忌</span>}</span>
                    <span className={styles.action}>{open ? '收起' : '详情'} <span aria-hidden="true">{open ? '−' : '+'}</span></span>
                    <span className={styles.track} aria-hidden="true"><span style={{ width: `${row.value}%` }} /></span>
                  </button>
                  {tooltip === row.name && !open && <div id={`${id}-${row.name}-tip`} role="tooltip" className={styles.tooltip}>{sources}</div>}
                  <div id={`${id}-${row.name}-details`} hidden={!open} className={styles.detail}>
                    <h3>{row.name}的统计来源</h3>
                    <p>{sources}</p>
                    <p className={styles.formula}>{row.count} ÷ 8 × 100% = {row.value}%</p>
                    {row.hiddenSources.length > 0 && <p>藏干另计：{row.hiddenSources.join('、')}。不重复计入上方占比。</p>}
                    <p>此处每个天干、地支本气各计一次。通根、透干与得令尚未作力量评估，不据此判断强弱或喜忌。</p>
                  </div>
                </div>
              );
            })}
            <p className={styles.note}>共 8 个计数位置。百分比表示数量分布，不代表五行力量。</p>
          </div>
          <aside className={styles.conclusion} aria-label="日主强弱评估状态">
            <p className={styles.eyebrow}>日主强弱</p>
            <h3>{data.dayMaster}<span>{interpretation ? interpretation.strength.uncertain ? '无法确定' : interpretation.strength.label : '尚未生成分析'}</span></h3>
            <p>日主是出生日的天干。判断强弱，还需要结合月令、通根及生克关系。</p>
            {interpretation && <ul>{interpretation.strength.basis.map((reason, i) => <li key={i}>{reason}</li>)}</ul>}
            <dl><div><dt>扶抑喜用</dt><dd>{interpretation ? interpretation.useful.uncertain ? '无法确定' : interpretation.useful.elements.join('、') || '未指定' : '尚未生成'}</dd></div><div><dt>忌神</dt><dd>{interpretation ? interpretation.unfavorable.uncertain ? '无法确定' : interpretation.unfavorable.elements.join('、') || '未指定' : '尚未生成'}</dd></div></dl>
            <p className={styles.note}>五行数量多，不等于身强；数量少，也不等于身弱。</p>
          </aside>
        </div>
      )}
    </section>
  );
}
