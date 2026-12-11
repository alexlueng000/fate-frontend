'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { useMemo, type ComponentType } from 'react';
import { consultationSections } from '@/app/lib/consultation/sections';
import { EvidencePanel } from './primitives';

export function ReadingBody({ content, streaming, Markdown }: {
  content: string; streaming?: boolean; Markdown: ComponentType<{ content: string }>;
}) {
  const parsed = useMemo(() => streaming ? null : consultationSections(content), [content, streaming]);
  if (!parsed) return <div className="msg-md consult-prose"><Markdown content={content} /></div>;
  return <div className="consult-reading">
    {parsed.preamble.trim() && <Markdown content={parsed.preamble + '\n' + parsed.definitions} />}
    {parsed.sections.map((section, i) => i === 1
      ? <EvidencePanel key={section.id} title={localizedText('ui_2153841995eead')}><div className="msg-md consult-prose"><Markdown content={section.body + '\n' + parsed.definitions} /></div></EvidencePanel>
      : <section key={section.id} className="consult-reading-section">
          <p className="consult-eyebrow">{displayLabel(i === 0 ? localizedText('ui_a4c82efcdb19d3') : localizedText('ui_e686136c670fee'))}</p>
          <div className="msg-md consult-prose"><Markdown content={section.body + '\n' + parsed.definitions} /></div>
        </section>)}
  </div>;
}
