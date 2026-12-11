import Link from 'next/link';
import { t } from '@/app/lib/i18n';

export default function NotFound() {
  return <section className="mx-auto max-w-xl px-6 py-20 text-center">
    <p className="mb-3 text-sm">404</p>
    <h1 className="mb-4 text-2xl font-semibold">{t('not_found_title')}</h1>
    <p className="mb-8">{t('not_found_body')}</p>
    <Link href="/" className="btn btn-primary">{t('back_home')}</Link>
  </section>;
}
