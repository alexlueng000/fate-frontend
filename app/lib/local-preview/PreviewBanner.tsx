'use client';
import { t as localizedText } from '@/app/lib/i18n';


import Link from 'next/link';

export default function PreviewBanner() {
  return (
    <aside aria-label={localizedText('ui_cb7fcf07acca26')} className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p><strong>{localizedText('ui_b939b8a67e226b')}</strong>　{localizedText('ui_16151f1005316e')}</p>
      <nav aria-label={localizedText('ui_b6736cdc3420fd')} className="mt-2 flex flex-wrap gap-x-5 gap-y-2 underline underline-offset-4">
        <Link href="/">{localizedText('ui_fff49c1e182c26')}</Link>
        <Link href="/dashboard">{localizedText('ui_e3f18a532ce4ea')}</Link>
        <Link href="/report">{localizedText('ui_64cdf5c4d5907a')}</Link>
        <Link href="/chat?conv_id=9001">{localizedText('ui_60636ba247a001')}</Link>
        <Link href="/panel">{localizedText('ui_54fc1618db9a88')}</Link>
        <Link href="/history">{localizedText('ui_5467922dce50a3')}</Link>
        <Link href="/admin/dashboard">{localizedText('ui_d0d5fde44d88d0')}</Link>
      </nav>
      <p className="mt-1 text-xs">{localizedText('ui_21350e42cde9f5')}</p>
    </aside>
  );
}
