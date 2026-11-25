'use client';
import { useTranslations } from 'next-intl';
export default function PaymentsUnavailable() {
  const t = useTranslations('Payment');
  return <p role="status" className="mx-auto max-w-xl p-8 text-center">{t('unavailable')}</p>;
}
