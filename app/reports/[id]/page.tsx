'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen } from 'lucide-react';
import Markdown from '@/app/components/Markdown';
import { historyApi, type ConversationReport } from '@/app/lib/history/api';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { chapterQuestion, splitReport } from '@/app/lib/report/sections';
import { parseSuggestedQuestions } from '@/app/lib/chat/parser';
import { ReviewNotes } from '@/app/components/consultation/ReviewNotes';
import styles from './report.module.css';

const FACT_LABELS: Record<string, string> = { currentSituation: localizedText('ui_f1b52cba8927ac'), options: localizedText('ui_4d79f452cce5f8'), timeframe: localizedText('ui_f93964bfe4087b') };

function Pillars({ chart }: { chart: Record<string, unknown> }) {
  const mingpan = (chart.mingpan ?? chart) as Record<string, unknown>;
  const pillars = mingpan.four_pillars as Record<string, unknown> | undefined;
  return <dl className={styles.pillars}>{['year', 'month', 'day', 'hour'].map((key, i) => {
    const value = pillars?.[key];
    const label = Array.isArray(value) ? value.join('') : typeof value === 'string' ? value : value && typeof value === 'object' ? `${(value as Record<string, unknown>).stem ?? ''}${(value as Record<string, unknown>).branch ?? ''}` : localizedText('ui_7450cc5b16e245');
    return <div key={key}><dt>{displayLabel([localizedText('ui_a414cdfcb7ca1b'), localizedText('ui_d52437338764c8'), localizedText('ui_c8b5087177c36f'), localizedText('ui_c46edd1dbd7f56')][i])}</dt><dd>{displayLabel(label)}</dd></div>;
  })}</dl>;
}

export default function SavedReportPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = Number(rawId);
  const authLoading = useRouteGuard(true, false);
  const [report, setReport] = useState<ConversationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [full, setFull] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    setLoading(true); setError(''); setReport(null);
    if (!Number.isSafeInteger(id) || id < 1) {
      setError(localizedText('ui_9a6dffc45b27ff')); setLoading(false); return;
    }
    historyApi.report(id, controller.signal).then(setReport).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : localizedText('ui_8e6f822844342e'));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, authLoading, attempt]);
  const parsed = useMemo(() => splitReport(report?.content ?? ''), [report?.content]);
  const suggestions = useMemo(() => parseSuggestedQuestions(report?.content ?? '').questions, [report?.content]);
  const original = useMemo(() => parseSuggestedQuestions(report?.content ?? '').cleanedContent, [report?.content]);
  const chatPath = report?.type === 'liuyao' ? '/liuyao' : '/chat';
  const continueUrl = `${chatPath}?conv_id=${id}`;
  const openSection = useCallback((index: number) => {
    setFull(false);
    requestAnimationFrame(() => {
      const section = document.getElementById(`saved-section-${index}`);
      if (section instanceof HTMLDetailsElement) section.open = true;
      section?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      section?.focus({ preventScroll: true });
    });
  }, []);
  return <div className={styles.page}>
    <Link href="/history" className={styles.back}><ArrowLeft size={16} aria-hidden />{localizedText('ui_1e4a0acb5386a1')}</Link>
    {(authLoading || loading) ? <p role="status" className={styles.state}>{localizedText('ui_445c32068a35ed')}</p> : error ? <section className={styles.state}>
      <h1>{localizedText('ui_e5a481068d468d')}</h1><p role="alert">{displayLabel(error)}</p>
      <div className={styles.links}><UiButton variant="plain" onClick={() => setAttempt(value => value + 1)}>{localizedText('ui_7bdd5ce1e298a9')}</UiButton><Link href={continueUrl}>{localizedText('ui_18aede7e854486')}</Link></div>
    </section> : report && <>
      <header className={styles.header}>
        <p className={styles.eyebrow}><BookOpen size={16} aria-hidden />{displayLabel(report.type === 'bazi' ? localizedText('ui_912da9f3862679') : localizedText('ui_58199a8d6bb069'))} · {displayLabel(report.kind === 'personal' ? localizedText('ui_1faacdfe3daa1e') : localizedText('ui_9fd03560de092e'))}</p>
        <h1>{displayLabel(report.question || report.task_context?.title || report.title)}</h1>
        <p className={styles.caption}>{localizedText('ui_8b38d6f4af842d')}<time dateTime={report.generated_at}>{displayLabel(new Date(/Z$|[+-]\d\d:\d\d$/.test(report.generated_at) ? report.generated_at : `${report.generated_at}Z`).toLocaleString('zh-CN'))}</time> {localizedText('ui_712fff10e09743')}</p>
        <div className={styles.links}><Link href={continueUrl}>{localizedText('ui_ba1d75f30d2d7f')}<ArrowUpRight size={16} aria-hidden /></Link><UiButton variant="plain" aria-pressed={full} onClick={() => setFull(value => !value)}>{displayLabel(full ? localizedText('ui_92aae043757f6a') : localizedText('ui_664ef13ee2936b'))}</UiButton></div>
      </header>
      <details className={styles.context}>
        <summary>{localizedText('ui_ed0d66dba6b3ee')}{displayLabel(report.type === 'bazi' ? localizedText('ui_1c666929d380b9') : localizedText('ui_4a3d5bfdfa7c3b'))}</summary>
        {report.question && <><h2>{localizedText('ui_fe2150b967c4d0')}</h2><p>{displayLabel(report.question)}</p></>}
        <h2>{localizedText('ui_6f23826594b3d4')}</h2>
        {Object.keys(FACT_LABELS).some(key => report.facts[key]) ? <dl className={styles.facts}>{Object.entries(FACT_LABELS).map(([key, label]) => report.facts[key] && <div key={key}><dt>{displayLabel(label)}</dt><dd>{displayLabel(report.facts[key])}</dd></div>)}</dl> : <p>{localizedText('ui_57d2185a4093cb')}</p>}
        {report.profile?.bazi_chart && <><h2>{localizedText('ui_2c1532f512074a')}</h2><Pillars chart={report.profile.bazi_chart} /></>}
        {report.profile_changed && <p>{localizedText('ui_2624127e2db114')}</p>}
        {report.hexagram && <><h2>{localizedText('ui_02e0a2cbe1edae')}</h2><p>{displayLabel(report.hexagram.main_gua)} → {displayLabel(report.hexagram.change_gua || localizedText('ui_55c5d4f88e7812'))} · {displayLabel(report.hexagram.timestamp)}</p><p>{localizedText('ui_548d9219e5289e')}{report.hexagram.shi_yao ?? localizedText('ui_7450cc5b16e245')} {localizedText('ui_ff8f40f6056d48')}{report.hexagram.ying_yao ?? localizedText('ui_7450cc5b16e245')}</p><ul>{report.hexagram.lines?.lines.map(line => <li key={line.position}>{line.position} {localizedText('ui_144b9791e2196c')}{displayLabel(line.is_yang ? localizedText('ui_65e20c27a154df') : localizedText('ui_78df214e37ef16'))}{displayLabel(line.is_dong ? localizedText('ui_d981975394dd07') : '')}{displayLabel(line.dizhi ? ` · ${line.dizhi}` : '')}{displayLabel(line.liushou ? ` · ${line.liushou}` : '')}</li>)}</ul></>}
      </details>
      <nav className={styles.navigation} aria-label={localizedText('ui_ec78055e3fa9de')}>{report.sections.map((section, i) => <UiButton variant="plain" key={i} onClick={() => openSection(i)}>{displayLabel(String(i + 1).padStart(2, '0'))}<span>{displayLabel(section.title)}</span></UiButton>)}</nav>
      {full ? <article className={styles.section}><Markdown content={original} /></article> : <>
        {parsed.preamble.trim() && <div className={styles.preamble}><Markdown content={`${parsed.preamble}\n\n${parsed.definitions}`} /></div>}
        {report.sections.map((section, i) => <details className={`${styles.section} ${i === 0 ? styles.core : ''}`} key={i} id={`saved-section-${i}`} tabIndex={-1} open={section.title !== '分析依据'}>
          <summary><span className={styles.number}>{displayLabel(String(i + 1).padStart(2, '0'))}</span><h2>{displayLabel(section.title)}</h2><span className={styles.toggle} aria-hidden>{localizedText('ui_266b6e66004c11')}</span></summary>
          <div className={styles.body}><Markdown content={`${section.body}\n\n${parsed.definitions}`} />{section.title !== '免责声明' && <Link className={styles.ask} href={`${continueUrl}&question=${encodeURIComponent(chapterQuestion(section.title, `### ${section.title}\n\n${section.body}`, 350))}`}>{localizedText('ui_e752e4da02d935')}<ArrowUpRight size={15} aria-hidden /></Link>}</div>
        </details>)}
      </>}
      {suggestions.length > 0 && <section className={styles.followups}><p className={styles.eyebrow}>{localizedText('ui_6bb9d6f2414ced')}</p>{suggestions.map(question => <Link key={question} href={`${continueUrl}&question=${encodeURIComponent(question)}`}>{displayLabel(question)}<ArrowUpRight size={16} aria-hidden /></Link>)}</section>}
      {report.task_context?.taskType === 'career' && <div className={styles.review}><ReviewNotes conversationId={id} context={report.task_context} /></div>}
      <footer className={styles.footer}>{localizedText('ui_f047d6509f75bb')}</footer>
    </>}
  </div>;
}
