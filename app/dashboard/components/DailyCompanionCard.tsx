import type { TodayReminder } from './TodayReminderCard';
import styles from '../Dashboard.module.css';

export const DEFAULT_REMINDER: TodayReminder = {
  lunar_display: '', theme: '给重要的事留一点空间', title: '事业节奏与能量分配',
  reminder: '先选出今天最想完成的一件事，给它一段不被打扰的时间。暂时没有答案的事，可以记下来，不必急着做决定。',
  closing_sentence: '忙到午后时，记得停下来喝杯水。留一点余力，也是认真生活。',
  suitable_actions: ['抓重点，少铺摊子', '给自己留些余力'], caution_actions: [],
};

export function DailyCompanionCard({ reminder, loading }: { reminder: TodayReminder | null; loading: boolean }) {
  const data = reminder ?? DEFAULT_REMINDER;
  const calendar = [data.lunar_display, data.day_ganzhi && !data.lunar_display?.includes(data.day_ganzhi) && data.day_ganzhi + '日'].filter(Boolean).join(' · ');
  return <section aria-labelledby="daily-title" aria-busy={loading} className={styles.daily}>
    <header>
      <p>{loading ? '今日陪伴' : reminder ? calendar || data.title : '通用提醒 · 暂未获取个人解读'}</p>
      <h2 id="daily-title">{loading ? '正在准备今天的提醒…' : data.theme || data.title}</h2>
    </header>
    {!loading && <div className={styles.body}>
      <p>{data.reminder}</p>
      {data.closing_sentence && <p>{data.closing_sentence}</p>}
      <dl>
        {[['宜', data.suitable_actions], ['留意', data.caution_actions]].map(([name, items]) =>
          Array.isArray(items) && items.length > 0 && <div key={String(name)}>
            <dt>{name}</dt><dd>{items.join('、')}</dd>
          </div>)}
      </dl>
      {data.basis && <details><summary>提醒依据</summary>{data.basis}</details>}
    </div>}
  </section>;
}
