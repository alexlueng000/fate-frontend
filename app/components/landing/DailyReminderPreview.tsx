import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';
import Link from 'next/link';
import Image from 'next/image';
import styles from './Homepage.module.css';

const theme = localizedText('ui_a03763f33895eb');
const reminder = localizedText('ui_0938ed72ce9891');

export default function DailyReminderPreview() {
  const context = new URLSearchParams({
    daily_theme: theme,
    daily_reminder: reminder,
    q: localizedFormat('ui_6ba56f839735bf', { value0: theme, value1: reminder }),
  });
  return <section className={styles.dailyPreview} aria-labelledby="daily-example-title">
    <Image src="/images/companion/watercolor.png" alt="" fill sizes="(max-width: 767px) 100vw, 1040px" className={styles.dailyArt} />
    <div>
      <h2 id="daily-example-title">{localizedText('ui_07d21d5a7baa27')}</h2>
      <p>{displayLabel(reminder)}</p>
    </div>
    <Link href={`/panel?${context}`}>{localizedText('ui_e104c27e404567')}<span aria-hidden="true">→</span></Link>
  </section>;
}
