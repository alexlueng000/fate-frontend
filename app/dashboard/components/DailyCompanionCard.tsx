import type { TodayReminder } from './TodayReminderCard';

export const DEFAULT_REMINDER: TodayReminder = {
  lunar_display: '', theme: '给重要的事留一点空间', title: '事业节奏与能量分配',
  reminder: '先选出今天最想完成的一件事，给它一段不被打扰的时间。\n暂时没有答案的事，可以记下来，不必急着做决定。',
  closing_sentence: '忙到午后时，记得停下来喝杯水。留一点余力，也是认真生活。',
  suitable_actions: ['抓重点，少铺摊子', '给自己留些余力'], caution_actions: [],
};

export function DailyCompanionCard({ reminder, loading }: { reminder: TodayReminder | null; loading: boolean }) {
  const data = reminder ?? DEFAULT_REMINDER;
  return <section aria-labelledby="daily-title" aria-busy={loading} className="rounded-3xl bg-[var(--color-bg-alt)] p-6 shadow-[0_12px_40px_#3D34290A] sm:p-10">
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--color-text-secondary)]">
      <span>{loading ? '正在准备今天的提醒…' : reminder ? data.lunar_display || '今日陪伴' : '给每一天的温柔提醒'}</span>
      <span>慢慢来，也很好</span>
    </div>
    <h2 id="daily-title" className="mt-7 font-serif text-2xl sm:text-3xl">今天想对你说</h2>
    <p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">关于{data.title}的小提醒</p>
    <div className="my-7 max-w-[65ch] whitespace-pre-line text-base leading-9 sm:text-lg">
      <p>{data.reminder}</p><p className="mt-2">{data.closing_sentence}</p>
    </div>
    <div className="flex flex-wrap gap-2">{data.suitable_actions.slice(0, 3).map(tag => <span key={tag} className="rounded-full bg-[var(--color-bg-elevated)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">{tag}</span>)}</div>
  </section>;
}
