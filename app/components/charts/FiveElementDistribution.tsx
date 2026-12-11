'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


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
        <div><h2 id={`${id}-title`}>{localizedText('ui_3de59c6f63889b')}</h2><p>{localizedText('ui_df28ab5856efc2')}</p></div>
        <span className={styles.method}>{localizedText('ui_037da048da1c74')}</span>
      </header>
      {!data ? <p className={styles.empty}>{localizedText('ui_22ef67d5262268')}</p> : (
        <div className={styles.layout}>
          <div className={styles.chart}>
            <p className={styles.hint}>{localizedText('ui_01638e8923a9e0')}</p>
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
                    <span className={styles.name}><i aria-hidden="true" />{displayLabel(row.name)}</span>
                    <span className={styles.value}>{row.value}%</span>
                    <span className={styles.tags}>{isDayMaster && <span>{localizedText('ui_fe520ad4b6f767')}</span>}{interpretation?.useful.elements.includes(row.name) && <span className={styles.useful}>{localizedText('ui_73b904e3bd7aea')}</span>}{interpretation?.unfavorable.elements.includes(row.name) && <span className={styles.unfavorable}>{localizedText('ui_ab4820d27873c4')}</span>}</span>
                    <span className={styles.action}>{displayLabel(open ? localizedText('ui_afd4b783536b82') : localizedText('ui_979a332955c855'))} <span aria-hidden="true">{displayLabel(open ? '−' : '+')}</span></span>
                    <span className={styles.track} aria-hidden="true"><span style={{ width: `${row.value}%` }} /></span>
                  </button>
                  {tooltip === row.name && !open && <div id={`${id}-${row.name}-tip`} role="tooltip" className={styles.tooltip}>{displayLabel(sources)}</div>}
                  <div id={`${id}-${row.name}-details`} hidden={!open} className={styles.detail}>
                    <h3>{displayLabel(row.name)}{localizedText('ui_710776f33c19a9')}</h3>
                    <p>{displayLabel(sources)}</p>
                    <p className={styles.formula}>{row.count} ÷ 8 × 100% = {row.value}%</p>
                    {row.hiddenSources.length > 0 && <p>{localizedText('ui_72ca474648223c')}{displayLabel(row.hiddenSources.join('、'))}{localizedText('ui_4c5abfbd66aad9')}</p>}
                    <p>{localizedText('ui_eb847c8b9959bd')}</p>
                  </div>
                </div>
              );
            })}
            <p className={styles.note}>{localizedText('ui_39b006e3e4ebca')}</p>
          </div>
          <aside className={styles.conclusion} aria-label={localizedText('ui_2743baf8ca108d')}>
            <p className={styles.eyebrow}>{localizedText('ui_c5c0c52152cb5e')}</p>
            <h3>{displayLabel(data.dayMaster)}<span>{displayLabel(interpretation ? interpretation.strength.uncertain ? localizedText('ui_7a6fbfa6a4e123') : interpretation.strength.label : localizedText('ui_3909d12f274e9a'))}</span></h3>
            <p>{localizedText('ui_a6e45ec42da7cb')}</p>
            {interpretation && <ul>{interpretation.strength.basis.map((reason, i) => <li key={i}>{displayLabel(reason)}</li>)}</ul>}
            <dl><div><dt>{localizedText('ui_e44ad525997bfb')}</dt><dd>{displayLabel(interpretation ? interpretation.useful.uncertain ? localizedText('ui_7a6fbfa6a4e123') : interpretation.useful.elements.join('、') || localizedText('ui_7409a608060f58') : localizedText('ui_d5638d161f8ffa'))}</dd></div><div><dt>{localizedText('ui_d3cbe166a7092f')}</dt><dd>{displayLabel(interpretation ? interpretation.unfavorable.uncertain ? localizedText('ui_7a6fbfa6a4e123') : interpretation.unfavorable.elements.join('、') || localizedText('ui_7409a608060f58') : localizedText('ui_d5638d161f8ffa'))}</dd></div></dl>
            <p className={styles.note}>{localizedText('ui_37257a20fa174b')}</p>
          </aside>
        </div>
      )}
    </section>
  );
}
