'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, Textarea as UiTextarea } from '@/app/components/ui';


import { useState } from 'react';
import Link from 'next/link';
import Markdown from '@/app/components/Markdown';
import { TurnRecovery } from '@/app/components/chat/TurnRecovery';
import { useUser } from '@/app/lib/auth';
import { useSavedBaziTurn } from '@/app/lib/chat/useSavedBaziTurn';
import type { Msg } from '@/app/lib/chat/types';
import { chapterQuestion, type ReportSection } from '@/app/lib/report/sections';

export default function SectionQuestion({ section, conversationId, onClose }: {
  section: ReportSection; conversationId: string | null; onClose: () => void;
}) {
  const { user } = useUser();
  const suggestedInput = chapterQuestion(section.title, section.source);
  const [draft, setDraft] = useState(suggestedInput);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [answer, setAnswer] = useState('');
  const [sendError, setSendError] = useState('');
  const turn = useSavedBaziTurn({ owner: user?.id, cid: conversationId, input: draft, setInput: setDraft,
    setMessages, taskContext: null, onRestored: () => {}, onAnswer: content => { setAnswer(content); setSendError(''); }, suggestedInput });
  const streamed = [...messages].reverse().find(message => message.role === 'assistant' && message.streaming)?.content;
  async function send() {
    setSendError('');
    try { if (await turn.run(draft.trim())) setDraft(''); }
    catch (failure) { setSendError(failure instanceof Error ? failure.message : localizedText('ui_e130574c78876a')); }
  }
  return <section aria-label={localizedText('ui_543e7442438549')} className="my-6 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
    <div className="flex items-center justify-between gap-3"><h3 className="font-serif text-lg">{displayLabel(turn.hasDraft ? localizedText('ui_b564102ffced94') : localizedFormat('ui_5675e2ccda0f3e', { value0: section.title }))}</h3><UiButton variant="plain" type="button" onClick={onClose} className="min-h-11 px-3 text-sm">{localizedText('ui_3fd47edce45b36')}</UiButton></div>
    <label htmlFor="section-question" className="mt-3 block text-sm">{localizedText('ui_9db15674a347c3')}</label>
    <UiTextarea autoFocus id="section-question" value={draft} onChange={event => turn.onInputChange(event.target.value)} disabled={turn.busy} placeholder={localizedText('ui_944b31453d6067')} rows={8} className="mt-2 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm leading-6" />
    {!conversationId && <p className="my-3 text-sm text-[var(--color-text-secondary)]">{localizedText('ui_82ecf51bdf501e')}</p>}
    <UiButton variant="primary" type="button" disabled={!user || !conversationId || turn.busy || turn.blocked || !draft.trim()} onClick={send} className="btn btn-primary mt-3 disabled:opacity-50">{displayLabel(turn.busy ? localizedText('ui_77c6f32c25ebec') : localizedText('ui_2689e9cb44a89c'))}</UiButton>
    {turn.busy && <UiButton variant="plain" type="button" onClick={turn.stop} className="ml-4 min-h-11 text-sm">{localizedText('ui_ca4d973c0b006b')}</UiButton>}
    {conversationId && <Link href={`/chat?conv_id=${conversationId.replace(/^(bazi_conv_|conv_)/, '')}`} className="ml-4 inline-flex min-h-11 items-center text-sm text-[var(--color-primary)]">{localizedText('ui_18aede7e854486')}</Link>}
    {sendError && <p className="mt-3 text-sm text-[var(--color-primary)]">{displayLabel(sendError)}</p>}
    <div className="mt-3"><TurnRecovery {...turn} /></div>
    {streamed && <div aria-live="polite" className="mt-5 border-t border-[var(--color-border)] pt-4"><p className="mb-3 text-xs text-[var(--color-text-muted)]">{localizedText('ui_5feb6dce10ca4b')}</p><Markdown content={streamed} /></div>}
    {answer && !streamed && <div className="mt-5 border-t border-[var(--color-border)] pt-4"><p className="mb-3 text-xs text-[var(--color-text-muted)]">{localizedText('ui_29f098e5c95d9c')}</p><Markdown content={answer} /></div>}
  </section>;
}
