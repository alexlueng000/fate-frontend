'use client';

import WebAuth from '@/app/components/auth/WebAuth';
import { useSearchParams } from 'next/navigation';
import AuthShell from '@/app/components/auth/AuthShell';
import PhoneLoginForm from '@/app/components/PhoneLoginForm';
import { t } from '@/app/lib/i18n';

export default function LoginClient() {
  const params = useSearchParams();
  if (params.get('method') === 'phone') {
    return <AuthShell title={t('ui_e5533fd28356f3')} description={t('ui_9e95e19e0b011a')}>
      <PhoneLoginForm />
    </AuthShell>;
  }
  return <WebAuth />;
}
