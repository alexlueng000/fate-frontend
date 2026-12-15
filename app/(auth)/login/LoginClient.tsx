'use client';

import Link from 'next/link';
import styles from '@/app/components/auth/auth.module.css';
import WebAuth from '@/app/components/auth/WebAuth';
import { useSearchParams } from 'next/navigation';
import AuthShell from '@/app/components/auth/AuthShell';
import PhoneLoginForm from '@/app/components/PhoneLoginForm';
import { t } from '@/app/lib/i18n';

export default function LoginClient() {
  const params = useSearchParams();
  if (params.get('method') === 'phone') {
    const redirect = params.get('redirect');
    return <AuthShell title={t('ui_e5533fd28356f3')} description={t('ui_9e95e19e0b011a')}>
      <PhoneLoginForm />
      <div className={styles.footer}>
        <Link className={styles.link} href={{ pathname: '/login', query: redirect ? { redirect } : {} }}>
          {t('ui_788b131a9a0ab0')}</Link>
      </div>
    </AuthShell>;
  }
  return <WebAuth />;
}
