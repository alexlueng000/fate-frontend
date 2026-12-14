'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';


import { useState } from 'react';
import type { Paipan } from '@/app/lib/chat/types';
import { calculateDetailedPaipan } from '@/app/lib/bazi/calculator';
import { getShiShen } from '@/app/lib/bazi/shishen';
import { buildElementDistribution, type ElementEnrichment } from '@/app/lib/bazi/elementDistribution';
import { chartRelations, currentDayunIndex, yearPillar, type ChartRelation } from '@/app/lib/bazi/chartRelations';
import FiveElementDistribution from './FiveElementDistribution';
import TimeCorrectionNotice from '@/app/components/chat/TimeCorrectionNotice';
import { DetailedPaipanTable } from '@/app/components/chat/DetailedPaipanTable';
import styles from './PaipanResult.module.css';
import { getWuxing } from '@/app/components/WuXing';
import { useProfileAnalysis } from '@/app/lib/bazi/useProfileAnalysis';

export type ResultChart = Paipan & ElementEnrichment & { solar_date?: string };
export type BirthSummary = { gender: string; calendar: string; birthDate: string; birthTime: string; birthplace: string };
const POSITIONS = { year: localizedText('ui_a414cdfcb7ca1b'), month: localizedText('ui_d52437338764c8'), day: localizedText('ui_c8b5087177c36f'), hour: localizedText('ui_c46edd1dbd7f56') } as const;

// Color reinforces the written relationship category, never a good/bad judgment.
function relationTone(type: string) {
  return /合|会/.test(type) ? 'combine' : /冲/.test(type) ? 'clash' : 'complex';
}

function Ganzhi({ stem, branch }: { stem: string; branch: string }) {
  return <><span data-element={getWuxing(stem)}>{displayLabel(stem)}</span><span data-element={getWuxing(branch)}>{displayLabel(branch)}</span></>;
}

function Relations({ items }: { items: ChartRelation[] }) {
  return items.length ? <ul className={styles.relations}>{items.map((r, i) => <li key={i}><strong data-tone={relationTone(r.type)}>{displayLabel(r.type)}{displayLabel(!r.complete && '（两支出现，未齐）')}</strong><span>{displayLabel(r.members.join(' · '))}</span></li>)}</ul> : <p className={styles.muted}>{localizedText('ui_67a1a0f7c90d4e')}</p>;
}

export default function PaipanResult({ chart, birth, onReport, compact = false, reportLabel = '生成完整命理解读', profileId }: { chart: ResultChart; birth: BirthSummary; onReport: () => void; compact?: boolean; reportLabel?: string; profileId?: number }) {
  const { analysis, error: analysisError, busy, generate, reload } = useProfileAnalysis(profileId);
  const interpretation = analysis?.result;
  const pending = analysis?.state === 'pending';
  const emptyLabel = pending ? '生成中' : analysis?.state === 'failed' ? '生成失败，可重试' : '尚未生成';
  const detailed = calculateDetailedPaipan(chart);
  const distribution = buildElementDistribution(chart);
  const pillars = (Object.keys(POSITIONS) as (keyof typeof POSITIONS)[]).map(key => ({ key, label: POSITIONS[key], stem: chart.four_pillars[key][0], branch: chart.four_pillars[key][1] }));
  const relations = chartRelations(pillars);
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date()));
  const current = currentDayunIndex(chart.dayun, year);
  const [selected, setSelected] = useState(current);
  const [compare, setCompare] = useState(false);
  const [exported, setExported] = useState(false);
  const selectedPeriod = chart.dayun[selected];
  const selectedPillar = selectedPeriod?.pillar.length === 2 ? { label: localizedText('ui_069d6ece5daa94'), stem: selectedPeriod.pillar[0], branch: selectedPeriod.pillar[1] } : null;
  const periodRelations = selectedPillar ? chartRelations([...pillars, selectedPillar]).filter(r => r.members.some(m => m.startsWith('所选大运'))) : [];
  const exportChart = () => {
    const payload = { exported_at: new Date().toISOString(), birth, chart, distribution, relations, interpretation: { strength: null, pattern: null, usefulGods: null, unfavorableGods: null }, annual_years: Array.from({ length: 5 }, (_, i) => yearPillar(year + i + 1)) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = '八字排盘.json'; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setExported(true);
  };
  return <div className={`${styles.result} ${compact ? styles.compact : ''}`}>
    <section className={styles.overview} aria-label={localizedText('ui_a71fd7d21f465b')}>
      <div><p>{localizedText('ui_17a88a76f1a061')}</p><h1>{displayLabel(distribution?.dayMaster ?? localizedText('ui_fe520ad4b6f767'))}<small>{localizedText('ui_fe520ad4b6f767')}</small></h1></div>
      <dl>{[
        ['日主强弱', interpretation ? (interpretation.strength.uncertain ? '无法确定' : interpretation.strength.label) : emptyLabel],
        ['格局', interpretation ? (interpretation.pattern.uncertain ? '无法确定' : interpretation.pattern.label) : emptyLabel],
        ['喜用神', interpretation ? (interpretation.useful.uncertain ? '无法确定' : interpretation.useful.elements.join('、') || '未指定') : emptyLabel],
        ['忌神', interpretation ? (interpretation.unfavorable.uncertain ? '无法确定' : interpretation.unfavorable.elements.join('、') || '未指定') : emptyLabel],
      ].map(([label, value]) => <div key={label}><dt>{displayLabel(label)}</dt><dd>{displayLabel(value)}</dd></div>)}</dl>
    </section>

    {profileId && <section className={`${styles.section} ${styles.analysis}`} aria-label={localizedText('ui_404950d84dd926')}>
      <h2>{localizedText('ui_f14ffe72601ee5')}</h2>
      <p className={styles.muted}>{localizedText('ui_723b97c229206a')}</p>
      {(!interpretation || analysisError) && <div className={styles.actions}>
        {!interpretation && <button type="button" disabled={busy || pending} onClick={generate}>{displayLabel(busy || pending ? localizedText('ui_d2dbfac83d197b') : analysis?.state === 'failed' ? localizedText('ui_a2419dc63937f2') : localizedText('ui_ac9e62e2dfa08d'))}</button>}
        {analysisError && <button type="button" onClick={reload}>{localizedText('ui_7bdd5ce1e298a9')}</button>}
      </div>}
      <p role="status" className={styles.analysisStatus}>{displayLabel(pending ? localizedText('ui_5caea55bdac534') : analysis?.state === 'failed' ? localizedText('ui_d7b45f9eefdade') : '')}</p>
      {analysisError && <p role="alert">{displayLabel(analysisError)}</p>}
      {interpretation && <><p className={styles.analysisSummary}>{displayLabel(interpretation.summary)}</p><details className={styles.period}><summary>{localizedText('ui_76b81cdeffe7c5')}</summary>
        {([['日主强弱', interpretation.strength], ['格局', interpretation.pattern], ['扶抑喜用', interpretation.useful], ['忌神', interpretation.unfavorable], ['调候', interpretation.climate]] as const).map(([label, item]) => <div key={label}><h3>{displayLabel(label)} · {displayLabel(item.uncertain ? localizedText('ui_7a6fbfa6a4e123') : 'label' in item ? item.label : item.elements.join('、') || localizedText('ui_7409a608060f58'))}</h3><ul>{item.basis.map((reason, i) => <li key={i}>{displayLabel(reason)}</li>)}</ul></div>)}
        <p className={styles.analysisReport}>{displayLabel(interpretation.report)}</p>
      </details></>}
    </section>}

    <section className={styles.section} aria-label={localizedText('ui_208651ca38dc36')}><h2>{localizedText('ui_e8df058725699a')}</h2>
      <p>{displayLabel(birth.gender)} · {displayLabel(birth.calendar === 'lunar' ? localizedText(chart.birth_context?.leap_month ? 'city_leap' : 'ui_f74db49d3d4652') : localizedText('ui_a2f0d7d9b4e3cd'))} {displayLabel(birth.birthDate)} {displayLabel(birth.birthTime)} · {displayLabel(birth.birthplace)}</p>
      <dl className={styles.facts}><div><dt>{localizedText('ui_bfc0fe0fc8cc37')}</dt><dd>{displayLabel(chart.time_correction_method === 'apparent_solar' ? localizedText('city_true') : chart.time_correction_method === 'longitude_only' ? localizedText('ui_356fb5d03d1a31') : chart.time_correction_method === 'none' ? localizedText('ui_d5cf5e73ac9126') : localizedText('ui_4e8034a7a004c3'))}</dd></div><div><dt>{localizedText('ui_7f69b282596b1a')}</dt><dd>{displayLabel(chart.solar_date || localizedText('ui_756762e293f2aa'))}</dd></div></dl>
      {compact ? <details className={styles.correction}><summary>{localizedText('ui_004f0f60ca18f6')}</summary><TimeCorrectionNotice info={chart} /><p className={styles.muted}>{displayLabel(!chart.time_correction_method && '旧命盘未提供校正方式，不能据此确认已做真太阳时校正。')}</p></details> : <TimeCorrectionNotice info={chart} />}
    </section>

    <section className={styles.section} aria-label={localizedText('ui_e96ea823dbd3ec')}><header className={styles.heading}><h2>{localizedText('ui_e96ea823dbd3ec')}</h2><p>{localizedText('ui_6cd33881d5a355')}</p></header>
      <div className={styles.pillars}>{pillars.map(p => <article key={p.key} className={p.key === 'day' ? styles.day : ''}>
        <header data-element={getWuxing(p.stem)}><h3>{displayLabel(p.label)}</h3><span>{displayLabel(p.key === 'day' ? localizedText('ui_fe520ad4b6f767') : detailed.shi_shen_gan[p.key])}</span></header>
        <div className={styles.characters}><Ganzhi stem={p.stem} branch={p.branch} /></div>
        <p className={styles.muted}>{localizedText('ui_9e4c9408cf7628')}{displayLabel(detailed.na_yin[p.key] || localizedText('ui_497c85690c4cc0'))}</p>
        <details className={styles.hidden} title={displayLabel(detailed.cang_gan[p.key].map(g => `${g} ${getShiShen(pillars[2].stem, g)}`).join('、'))}><summary>{localizedText('ui_e18185b05a6b53')}</summary><ul>{detailed.cang_gan[p.key].map(g => <li key={g}>{displayLabel(g)} · {displayLabel(getShiShen(pillars[2].stem, g))}</li>)}</ul></details>
        <details className={styles.hidden}><summary>{localizedText('ui_c5dad94ffbf223')}{displayLabel(analysis ? localizedFormat('ui_2bd730d71e22c4', { value0: new Set(analysis.facts.shensha.filter(s => s.position === p.key).map(s => s.name)).size }) : localizedText('ui_63c1fe8533a079'))}</summary>
          {analysis?.facts.shensha.filter(s => s.position === p.key).map((s, i) => <p key={i} className={styles.muted}><strong>{displayLabel(s.name)}</strong>：{displayLabel(s.basis)}</p>)}
          <p className={styles.muted}>{displayLabel(analysis?.facts.method || localizedText('ui_bcddfc32eb56b5'))}</p>
        </details>
        <div className={styles.tags}>{relations.filter(r => r.members.some(m => m.startsWith(p.label))).slice(0, 3).map((r, i) => <a key={i} data-tone={relationTone(r.type)} href="#chart-relations" title={displayLabel(r.members.join(' · '))}>{displayLabel(r.type)}{displayLabel(!r.complete && '（未齐）')}</a>)}</div>
      </article>)}</div>
      <details open className={styles.period}><summary>{localizedText('ui_cd9bc843377ea7')}</summary><DetailedPaipanTable paipan={chart} /></details>
    </section>

    <FiveElementDistribution data={distribution} interpretation={interpretation} />

    <section id="chart-relations" className={styles.section}><h2>{localizedText('ui_4be886135354d7')}</h2><p className={styles.muted}>{localizedText('ui_37805d34dc16b1')}</p><Relations items={relations} /></section>

    <section id="chart-timeline" className={styles.section} aria-label={localizedText('ui_18acb1910246c8')}><header className={styles.heading}><h2>{localizedText('ui_18acb1910246c8')}</h2><p>{localizedText('ui_fc8787c45ab375')}</p></header>
      {current < 0 && <p className={styles.muted}>{localizedText('ui_c4dd1824f7b0b5')}</p>}
      <div className={styles.timeline}>{chart.dayun.map((d, i) => d.pillar.length === 2 && <button type="button" key={i} aria-current={current === i ? 'date' : undefined} aria-pressed={selected === i} onClick={() => setSelected(i)}>
        <span>{d.start_year}–{(chart.dayun[i + 1]?.start_year ?? d.start_year + 10) - 1}</span><strong><Ganzhi stem={d.pillar[0]} branch={d.pillar[1]} /></strong><span>{d.age}{localizedText('ui_8b20f65bc707c1')}{current === i && <b className={styles.currentBadge}>{localizedText('ui_1fdfbd5f21904d')}</b>}</span>
      </button>)}</div>
      {selectedPillar && <details open={compare} onToggle={event => setCompare(event.currentTarget.open)} className={styles.period}><summary>{displayLabel(selectedPeriod.pillar.join(''))}{localizedText('ui_171d5b2cf8578c')}</summary><Relations items={periodRelations} /></details>}
      <h3>{localizedText('ui_3f6c2421b8fd10')}{year + 1}–{year + 5}</h3><p className={styles.muted}>{localizedText('ui_d915bede37ffb3')}</p>
      <div className={styles.years}>{Array.from({ length: 5 }, (_, i) => {
        const annual = yearPillar(year + i + 1);
        const idx = currentDayunIndex(chart.dayun, year + i + 1);
        const annualRelations = chartRelations([...pillars, annual]).filter(r => r.members.some(m => m.startsWith(annual.label)));
        return <details key={annual.label}><summary><strong>{displayLabel(annual.label)} · <Ganzhi stem={annual.stem} branch={annual.branch} /></strong><span>{localizedText('ui_bb5e481844d9d8')}{displayLabel(idx >= 0 ? chart.dayun[idx].pillar.join('') : localizedText('ui_497c85690c4cc0'))} · {annualRelations.length} {localizedText('ui_0643a4001169ca')}</span><span>{displayLabel(annualRelations.slice(0, 2).map(r => `${r.type}${r.complete ? '' : '（未齐）'}：${r.members.join('、')}`).join('；') || localizedText('ui_879888c922c153'))}</span></summary><Relations items={annualRelations} /></details>;
      })}</div>
    </section>
    <footer className={styles.actions}><button type="button" onClick={onReport}>{displayLabel(reportLabel)}</button><button type="button" onClick={() => { setCompare(true); document.getElementById('chart-timeline')?.scrollIntoView({ behavior: 'instant' }); }}>{localizedText('ui_bb93c69d6cab8f')}</button><button type="button" onClick={exportChart}>{localizedText('ui_ee1a338a229ce9')}</button><span role="status">{displayLabel(exported ? localizedText('ui_a2954c7d313897') : '')}</span></footer>
  </div>;
}
