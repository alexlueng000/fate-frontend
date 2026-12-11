'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


export type DailyChatContext = { theme: string; reminder: string };

/** Accept explicit homepage context and older links containing only a question. */
export function readDailyContext(params: URLSearchParams): DailyChatContext | null {
  const question = params.get('q') || '';
  const theme = params.get('daily_theme')?.trim()
    || question.match(/^今天的主题：([^\n]+)/)?.[1]?.replace(/。$/, '');
  if (!theme) return null;
  const reminder = params.get('daily_reminder')?.trim()
    || question.match(/(?:^|\n)今日提醒：([^\n]+)/)?.[1] || '';
  return { theme: theme.slice(0, 200), reminder: reminder.slice(0, 2000) };
}

export function DailyContextQuote({ context }: { context: DailyChatContext }) {
  return <details className="companion-context">
    <summary>
      <span className="companion-context-label">{localizedText('ui_b073476ec27e06')}</span>
      <span className="companion-context-theme">{displayLabel(context.theme)}</span>
      <span className="companion-context-toggle" aria-hidden="true">{localizedText('ui_266b6e66004c11')}</span>
    </summary>
    <p>{displayLabel(context.reminder || localizedText('ui_5fee6a33f5bfbe'))}</p>
  </details>;
}
