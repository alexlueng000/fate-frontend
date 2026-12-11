'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';


import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { TodayReminder } from './TodayReminderCard';
import { DEFAULT_REMINDER } from './DailyCompanionCard';

export function FeedbackBar({ reminder }: { reminder: TodayReminder | null }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState('');
  const [note, setNote] = useState('');
  const data = reminder ?? DEFAULT_REMINDER;
  return <section aria-label={localizedText('ui_8413dae299571c')} className="px-1 pb-3 pt-7 sm:px-3">
    <div className="flex flex-wrap items-center gap-3">
      <span className="mr-2 text-sm text-[var(--color-text-secondary)]">{localizedText('ui_ecaec6c799ffd1')}</span>
      {['很准', localizedText('ui_91e25f4ddc6f6c'), '不太像'].map(value => <button key={value} type="button" aria-pressed={feedback === value} onClick={() => setFeedback(value)} className={`min-h-11 rounded-full border px-5 text-sm transition-colors hover:border-[var(--color-primary)] active:bg-[var(--color-border)] ${feedback === value ? 'border-[var(--color-primary)] bg-[var(--color-bg-alt)] text-[var(--color-primary)]' : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)]'}`}>{displayLabel(value)}</button>)}
    </div>
    <p aria-live="polite" className="min-h-8 pt-2 text-xs text-[var(--color-text-secondary)]">{displayLabel(feedback ? localizedFormat('ui_97c43d747d000b', { value0: feedback }) : '')}</p>
    <form className="mt-2 flex flex-col gap-3 lg:flex-row" onSubmit={event => {
      event.preventDefault();
      const question = [`今天的主题：${data.theme}。`, `今日提醒：${data.reminder} ${data.closing_sentence}`, feedback && `我的感受：${feedback}。`, note.trim() ? `今天的情况：${note.trim()}` : '想结合我的情况，聊聊这段提醒。'].filter(Boolean).join('\n');
      router.push(`/panel?${new URLSearchParams({ q: question, daily_theme: data.theme, daily_reminder: [data.reminder, data.closing_sentence].join(' ') })}`);
    }}>
      <label className="sr-only" htmlFor="daily-note">{localizedText('ui_8b8ab072d17691')}</label>
      <input id="daily-note" value={note} maxLength={500} onChange={event => setNote(event.target.value)} placeholder={localizedText('ui_8b8ab072d17691')} className="min-h-12 min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 text-base placeholder:text-[var(--color-text-secondary)]" />
      <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-[var(--color-primary)] px-6 font-medium text-[var(--color-text-inverse)] transition-shadow hover:shadow-[0_5px_18px_#C17B5A40] active:translate-y-px">{localizedText('ui_f04eb1ce12331e')}</button>
    </form>
  </section>;
}
