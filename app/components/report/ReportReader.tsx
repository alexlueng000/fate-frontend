'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useMemo, useState } from 'react';
import Markdown from '@/app/components/Markdown';
import { splitReport, type ReportSection } from '@/app/lib/report/sections';

export default function ReportReader({ content, streaming, onAsk }: {
  content: string; streaming: boolean; onAsk: (section: ReportSection) => void;
}) {
  const report = useMemo(() => splitReport(streaming ? '' : content), [content, streaming]);
  const [full, setFull] = useState(false);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const render = (source: string) => <Markdown content={`${source}\n\n${report.definitions}`} />;
  const openSection = (id: string) => {
    setClosed(current => { const next = new Set(current); next.delete(id); return next; });
    requestAnimationFrame(() => {
      const element = document.getElementById(id);
      element?.scrollIntoView({ block: 'start' });
      element?.focus({ preventScroll: true });
    });
  };
  if (streaming) return <div><p role="status" className="mb-4 text-sm text-[var(--color-text-muted)]">{localizedText('ui_14cc4e5c5090f3')}</p><Markdown content={content} /></div>;
  if (!report.sections.length) return <div><p className="mb-4 text-sm text-[var(--color-text-muted)]">{localizedText('ui_935eeac1ad599e')}</p><Markdown content={content} /></div>;
  return (
    <div className="report-reader">
      <div className="report-directory mb-6 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg">{localizedText('ui_76882efca1fd7d')}</h2>
          <UiButton variant="plain" type="button" className="text-sm underline underline-offset-4" onClick={() => setFull(value => !value)}>{displayLabel(full ? localizedText('ui_92aae043757f6a') : localizedText('ui_664ef13ee2936b'))}</UiButton>
        </div>
        {!report.standard && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{localizedText('ui_0831752581c9ed')}</p>}
        {!full && <>
          <nav aria-label={localizedText('ui_ec78055e3fa9de')} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {report.sections.map((section, i) => <UiButton variant="plain" type="button" key={section.id} onClick={() => openSection(section.id)} className="min-h-11 rounded-2xl border border-[var(--color-border)] px-3 py-2 text-left text-sm hover:bg-[var(--color-bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]">{displayLabel(String(i + 1).padStart(2, '0'))} · {displayLabel(section.title || localizedText('ui_789acc7186a8c6'))}</UiButton>)}
          </nav>
          <div className="mt-4 flex gap-4 text-xs underline underline-offset-4">
            <UiButton variant="plain" type="button" onClick={() => setClosed(new Set())}>{localizedText('ui_19673b331b6410')}</UiButton>
            <UiButton variant="plain" type="button" onClick={() => setClosed(new Set(report.sections.map(section => section.id)))}>{localizedText('ui_0d42a1648f8d74')}</UiButton>
          </div>
        </>}
      </div>
      {full ? <Markdown content={content} /> : <>
        {report.preamble.trim() && <div className="mb-6">{render(report.preamble)}</div>}
        {report.sections.map((section, index) => <section key={section.id} className="report-chapter mb-5 overflow-hidden rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg-card)]">
          <h3>
            <UiButton variant="plain" id={section.id} type="button" aria-expanded={!closed.has(section.id)} aria-controls={`${section.id}-body`} onClick={() => setClosed(current => { const next = new Set(current); if (next.has(section.id)) next.delete(section.id); else next.add(section.id); return next; })} className="flex min-h-16 w-full scroll-mt-20 items-center justify-between gap-4 px-5 py-4 text-left font-serif text-lg focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]">
              <span className="flex items-center gap-3"><span className="report-chapter-number">{displayLabel(String(index + 1).padStart(2, '0'))}</span><span>{displayLabel(section.title || localizedText('ui_789acc7186a8c6'))}</span></span><span className="shrink-0 text-xs text-[var(--color-text-muted)]">{displayLabel(closed.has(section.id) ? localizedText('ui_00bd3960fea8ea') : localizedText('ui_afd4b783536b82'))}</span>
            </UiButton>
          </h3>
          <div id={`${section.id}-body`} hidden={closed.has(section.id)} className="report-chapter-body border-t border-[var(--color-border)] px-5 py-5 sm:px-7">
            {render(section.introduction)}
            {section.years.map((year, i) => <details key={i} open className="my-3 border-l-2 border-[var(--color-border)] pl-4"><summary className="cursor-pointer py-2 font-medium">{displayLabel(year.title || localizedText('ui_4575be126def61'))}</summary>{render(year.source)}</details>)}
            {section.title !== '免责声明' && <UiButton variant="plain" type="button" onClick={() => onAsk(section)} className="mt-4 min-h-11 rounded-2xl border border-[var(--color-border)] px-4 text-sm text-[var(--color-primary)] hover:bg-[var(--color-bg-hover)]">{localizedText('ui_e752e4da02d935')}</UiButton>}
          </div>
        </section>)}
      </>}
    </div>
  );
}
