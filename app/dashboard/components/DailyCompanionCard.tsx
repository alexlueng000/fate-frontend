import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import type { TodayReminder } from './TodayReminderCard';

export const DEFAULT_REMINDER: TodayReminder = {
  lunar_display: '', theme: '给重要的事留一点空间', title: localizedText('ui_205f80f4248bf2'),
  reminder: '先选出今天最想完成的一件事，给它一段不被打扰的时间。\n暂时没有答案的事，可以记下来，不必急着做决定。',
  closing_sentence: '忙到午后时，记得停下来喝杯水。留一点余力，也是认真生活。',
  suitable_actions: ['抓重点，少铺摊子', '给自己留些余力'], caution_actions: [],
};

export function DailyCompanionCard({ reminder, loading }: { reminder: TodayReminder | null; loading: boolean }) {
  const data = reminder ?? DEFAULT_REMINDER;
  return <section aria-labelledby="daily-title" aria-busy={loading} className="rounded-3xl bg-[var(--color-bg-alt)] p-6 shadow-[0_12px_40px_#3D34290A] sm:p-10">
    <header>
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--color-text-secondary)]">
      <span>{displayLabel(loading ? localizedText('ui_6da73aeee38307') : reminder ? data.lunar_display || localizedText('ui_d2d43078a1d241') : localizedText('ui_3d0dd3940efc31'))}</span>
      <span>{localizedText('ui_1698b3a9701038')}</span>
    </div>
    <h2 id="daily-title" className="mt-7 font-serif text-2xl sm:text-3xl">{localizedText('ui_7016a102cceb5b')}</h2>
    </header>
    <p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_52d25a9e30ba94')}{displayLabel(data.title)}{localizedText('ui_c31e94700f264c')}</p>
    <div className="my-7 max-w-[65ch] whitespace-pre-line text-base leading-9 sm:text-lg">
      <p>{displayLabel(data.reminder)}</p><p className="mt-2">{displayLabel(data.closing_sentence)}</p>
    </div>
    <div className="flex flex-wrap gap-2">{data.suitable_actions.slice(0, 3).map(tag => <span key={tag} className="rounded-full bg-[var(--color-bg-elevated)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">{displayLabel(tag)}</span>)}</div>
  </section>;
}
