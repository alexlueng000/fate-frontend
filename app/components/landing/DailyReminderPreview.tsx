import Link from 'next/link';
import Image from 'next/image';
import styles from './Homepage.module.css';

const theme = '先理清楚，再慢慢决定';
const reminder = '今天适合把一件一直悬着的事，先理清楚再决定要不要推进。不必急着给自己答案。';

export default function DailyReminderPreview() {
  const context = new URLSearchParams({
    daily_theme: theme,
    daily_reminder: reminder,
    q: `今天的主题：${theme}。\n今日提醒：${reminder}\n想结合我的情况，聊聊这段提醒。`,
  });
  return <section className={styles.dailyPreview} aria-labelledby="daily-example-title">
    <Image src="/images/companion/watercolor.png" alt="" fill sizes="(max-width: 767px) 100vw, 1040px" className={styles.dailyArt} />
    <div>
      <h2 id="daily-example-title">今日提醒 · 示例</h2>
      <p>{reminder}</p>
    </div>
    <Link href={`/panel?${context}`}>和今天的提醒聊聊 <span aria-hidden="true">→</span></Link>
  </section>;
}
