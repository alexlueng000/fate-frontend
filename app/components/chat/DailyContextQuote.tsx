'use client';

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
      <span className="companion-context-label">接着今天的提醒</span>
      <span className="companion-context-theme">{context.theme}</span>
      <span className="companion-context-toggle" aria-hidden="true">展开 / 收起</span>
    </summary>
    <p>{context.reminder || '可以从这个主题说起，也可以聊聊你现在更在意的事。'}</p>
  </details>;
}
