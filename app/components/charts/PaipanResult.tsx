'use client';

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
const POSITIONS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' } as const;

// Color reinforces the written relationship category, never a good/bad judgment.
function relationTone(type: string) {
  return /合|会/.test(type) ? 'combine' : /冲/.test(type) ? 'clash' : 'complex';
}

function Ganzhi({ stem, branch }: { stem: string; branch: string }) {
  return <><span data-element={getWuxing(stem)}>{stem}</span><span data-element={getWuxing(branch)}>{branch}</span></>;
}

function Relations({ items }: { items: ChartRelation[] }) {
  return items.length ? <ul className={styles.relations}>{items.map((r, i) => <li key={i}><strong data-tone={relationTone(r.type)}>{r.type}{!r.complete && '（两支出现，未齐）'}</strong><span>{r.members.join(' · ')}</span></li>)}</ul> : <p className={styles.muted}>未检出本模块支持的结构关系。</p>;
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
  const selectedPillar = selectedPeriod?.pillar.length === 2 ? { label: '所选大运', stem: selectedPeriod.pillar[0], branch: selectedPeriod.pillar[1] } : null;
  const periodRelations = selectedPillar ? chartRelations([...pillars, selectedPillar]).filter(r => r.members.some(m => m.startsWith('所选大运'))) : [];
  const exportChart = () => {
    const payload = { exported_at: new Date().toISOString(), birth, chart, distribution, relations, interpretation: { strength: null, pattern: null, usefulGods: null, unfavorableGods: null }, annual_years: Array.from({ length: 5 }, (_, i) => yearPillar(year + i + 1)) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = '八字排盘.json'; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setExported(true);
  };
  return <div className={`${styles.result} ${compact ? styles.compact : ''}`}>
    <section className={styles.overview} aria-label="命盘核心结论">
      <div><p>命盘概览</p><h1>{distribution?.dayMaster ?? '日主'}<small>日主</small></h1></div>
      <dl>{[
        ['日主强弱', interpretation ? (interpretation.strength.uncertain ? '无法确定' : interpretation.strength.label) : emptyLabel],
        ['格局', interpretation ? (interpretation.pattern.uncertain ? '无法确定' : interpretation.pattern.label) : emptyLabel],
        ['喜用神', interpretation ? (interpretation.useful.uncertain ? '无法确定' : interpretation.useful.elements.join('、') || '未指定') : emptyLabel],
        ['忌神', interpretation ? (interpretation.unfavorable.uncertain ? '无法确定' : interpretation.unfavorable.elements.join('、') || '未指定') : emptyLabel],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>

    {profileId && <section className={`${styles.section} ${styles.analysis}`} aria-label="命盘分析">
      <h2>AI 辅助命盘分析</h2>
      <p className={styles.muted}>基于已保存的四柱分析强弱、格局、扶抑与调候。结论供参考，神煞不单独判定吉凶。</p>
      {(!interpretation || analysisError) && <div className={styles.actions}>
        {!interpretation && <button type="button" disabled={busy || pending} onClick={generate}>{busy || pending ? '分析生成中…' : analysis?.state === 'failed' ? '重试命盘分析' : '生成命盘分析'}</button>}
        {analysisError && <button type="button" onClick={reload}>重新加载</button>}
      </div>}
      <p role="status" className={styles.analysisStatus}>{pending ? '生成后自动保存，重新打开页面可继续查看。' : analysis?.state === 'failed' ? '生成未完成或结果校验失败，请稍后重试。' : ''}</p>
      {analysisError && <p role="alert">{analysisError}</p>}
      {interpretation && <><p className={styles.analysisSummary}>{interpretation.summary}</p><details className={styles.period}><summary>查看结论依据与分析正文</summary>
        {([['日主强弱', interpretation.strength], ['格局', interpretation.pattern], ['扶抑喜用', interpretation.useful], ['忌神', interpretation.unfavorable], ['调候', interpretation.climate]] as const).map(([label, item]) => <div key={label}><h3>{label} · {item.uncertain ? '无法确定' : 'label' in item ? item.label : item.elements.join('、') || '未指定'}</h3><ul>{item.basis.map((reason, i) => <li key={i}>{reason}</li>)}</ul></div>)}
        <p className={styles.analysisReport}>{interpretation.report}</p>
      </details></>}
    </section>}

    <section className={styles.section} aria-label="出生与校正信息"><h2>基本信息</h2>
      <p>{birth.gender} · {birth.calendar === 'lunar' ? '农历' : '公历'} {birth.birthDate} {birth.birthTime} · {birth.birthplace}</p>
      <dl className={styles.facts}><div><dt>时间校正</dt><dd>{chart.time_correction_method === 'longitude_only' ? '已做经度修正，未计入均时差' : chart.time_correction_method === 'none' ? '未做时间校正' : '未提供校正方式'}</dd></div><div><dt>计算所用公历时间</dt><dd>{chart.solar_date || '未提供'}</dd></div></dl>
      {compact ? <details className={styles.correction}><summary>时间校正说明</summary><TimeCorrectionNotice info={chart} /><p className={styles.muted}>{!chart.time_correction_method && '旧命盘未提供校正方式，不能据此确认已做真太阳时校正。'}</p></details> : <TimeCorrectionNotice info={chart} />}
    </section>

    <section className={styles.section} aria-label="四柱命盘"><header className={styles.heading}><h2>四柱命盘</h2><p>藏干可展开查看</p></header>
      <div className={styles.pillars}>{pillars.map(p => <article key={p.key} className={p.key === 'day' ? styles.day : ''}>
        <header data-element={getWuxing(p.stem)}><h3>{p.label}</h3><span>{p.key === 'day' ? '日主' : detailed.shi_shen_gan[p.key]}</span></header>
        <div className={styles.characters}><Ganzhi stem={p.stem} branch={p.branch} /></div>
        <p className={styles.muted}>纳音 · {detailed.na_yin[p.key] || '暂无数据'}</p>
        <details className={styles.hidden} title={detailed.cang_gan[p.key].map(g => `${g} ${getShiShen(pillars[2].stem, g)}`).join('、')}><summary>藏干与十神</summary><ul>{detailed.cang_gan[p.key].map(g => <li key={g}>{g} · {getShiShen(pillars[2].stem, g)}</li>)}</ul></details>
        <details className={styles.hidden}><summary>神煞 · {analysis ? `${new Set(analysis.facts.shensha.filter(s => s.position === p.key).map(s => s.name)).size} 项` : '尚未加载'}</summary>
          {analysis?.facts.shensha.filter(s => s.position === p.key).map((s, i) => <p key={i} className={styles.muted}><strong>{s.name}</strong>：{s.basis}</p>)}
          <p className={styles.muted}>{analysis?.facts.method || '请在个人档案中加载神煞规则结果。'}</p>
        </details>
        <div className={styles.tags}>{relations.filter(r => r.members.some(m => m.startsWith(p.label))).slice(0, 3).map((r, i) => <a key={i} data-tone={relationTone(r.type)} href="#chart-relations" title={r.members.join(' · ')}>{r.type}{!r.complete && '（未齐）'}</a>)}</div>
      </article>)}</div>
      <details open className={styles.period}><summary>完整排盘表（十二长生、纳音、空亡）</summary><DetailedPaipanTable paipan={chart} /></details>
    </section>

    <FiveElementDistribution data={distribution} interpretation={interpretation} />

    <section id="chart-relations" className={styles.section}><h2>干支关系分析</h2><p className={styles.muted}>展示干支的结构关系。组合齐全不等于合化成立，也不直接代表吉凶。</p><Relations items={relations} /></section>

    <section id="chart-timeline" className={styles.section} aria-label="大运与流年"><header className={styles.heading}><h2>大运与流年</h2><p>按年份定位，不精确到交运日</p></header>
      {current < 0 && <p className={styles.muted}>当前年份不在已提供的大运区间内。</p>}
      {current >= 0 && selected !== current && <button type="button" className={styles.returnToday} onClick={event => {
        setSelected(current);
        event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('button[aria-current=date]')?.focus();
      }}>回到当前大运 · {chart.dayun[current].pillar.join('')}</button>}
      <div className={styles.timeline} role="group" aria-label="选择大运">{chart.dayun.map((d, i) => d.pillar.length === 2 && <button type="button" key={i} aria-current={current === i ? 'date' : undefined} aria-pressed={selected === i} onClick={() => { setSelected(i); setCompare(true); }}>
        <span>{d.start_year}–{(chart.dayun[i + 1]?.start_year ?? d.start_year + 10) - 1}</span><strong><Ganzhi stem={d.pillar[0]} branch={d.pillar[1]} /></strong><span>{d.age}岁起 {current === i && <b className={styles.currentBadge}>当前大运</b>}</span>
      </button>)}</div>
      {selectedPillar && <details open={compare} onToggle={event => setCompare(event.currentTarget.open)} className={styles.period}><summary>{selectedPeriod.pillar.join('')}大运与命局的关系</summary><Relations items={periodRelations} /></details>}
      <h3>未来五年 · {year + 1}–{year + 5}</h3><p className={styles.muted}>以各年份立春后的干支年名展示；立春前仍属上一干支年。每年分别匹配对应大运。</p>
      <div className={styles.years}>{Array.from({ length: 5 }, (_, i) => {
        const annual = yearPillar(year + i + 1);
        const idx = currentDayunIndex(chart.dayun, year + i + 1);
        const annualRelations = chartRelations([...pillars, annual]).filter(r => r.members.some(m => m.startsWith(annual.label)));
        return <details key={annual.label}><summary><strong>{annual.label} · <Ganzhi stem={annual.stem} branch={annual.branch} /></strong><span>大运 {idx >= 0 ? chart.dayun[idx].pillar.join('') : '暂无数据'} · {annualRelations.length} 项关系</span><span>{annualRelations.slice(0, 2).map(r => `${r.type}${r.complete ? '' : '（未齐）'}：${r.members.join('、')}`).join('；') || '未检出所支持的关系'}</span></summary><Relations items={annualRelations} /></details>;
      })}</div>
    </section>
    <footer className={styles.actions}><button type="button" onClick={onReport}>{reportLabel}</button><button type="button" onClick={() => { setCompare(true); document.getElementById('chart-timeline')?.scrollIntoView({ behavior: 'instant' }); }}>对比大运流年</button><button type="button" onClick={exportChart}>导出排盘 JSON</button><span role="status">{exported ? '排盘数据已导出' : ''}</span></footer>
  </div>;
}
