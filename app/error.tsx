'use client';

import Link from 'next/link';
import { t } from '@/app/lib/i18n';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section role="alert" className="mx-auto max-w-xl px-6 py-20 text-center">
    <h1 className="mb-4 text-2xl font-semibold">{t('error_title')}</h1>
    <p className="mb-8">{t('error_body')}</p>
    <div className="flex justify-center gap-4">
      <button type="button" className="btn btn-primary" onClick={reset}>{t('retry')}</button>
      <Link href="/" className="btn btn-ghost">{t('back_home')}</Link>
    </div>
  </section>;
}
