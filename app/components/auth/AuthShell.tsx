import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import type { ReactNode } from 'react';
import styles from './auth.module.css';

export default function AuthShell({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.page + ' ink-auth'} aria-labelledby="auth-title">
      <div className={styles.panel}>
        <header className={styles.heading}>
          <p className={styles.brand}>{localizedText('ui_da69aa1b1d500e')}</p>
          <h1 id="auth-title">{displayLabel(title)}</h1>
          <p className={styles.description}>{displayLabel(description)}</p>
        </header>
        {children}
      </div>
    </section>
  );
}
