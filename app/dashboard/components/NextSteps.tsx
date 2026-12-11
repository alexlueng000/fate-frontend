import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import Link from 'next/link';
import type { ConversationListItem, HistoryType } from '@/app/lib/history/api';
import { conversationHref, displayTitle } from './helpers';

export function NextSteps({ latest, loading, hasProfile }: { latest: { item: ConversationListItem; type: HistoryType } | null; loading: boolean; hasProfile: boolean }) {
  const entries = [
    { title: localizedText('ui_cf3c0d41eadaae'), text: loading ? localizedText('ui_a8f430e8fcd758') : latest ? displayTitle(latest.item, latest.type) : localizedText('ui_75edb780c2cef8'), href: latest ? conversationHref(latest.item, latest.type) : '/panel' },
    { title: localizedText('ui_1a086afdce5304'), text: localizedText('ui_d7c7fa2ced385e'), href: hasProfile ? '/panel' : '/profile/create' },
    { title: localizedText('ui_d3b72490542ee6'), text: localizedText('ui_3ca14dc6fad14e'), href: '/liuyao' },
  ];
  return <section className="mt-12 border-t border-[var(--color-border)]/50 pt-7" aria-labelledby="next-steps-title">
    <h2 id="next-steps-title" className="mb-4 text-sm text-[var(--color-text-secondary)]">{localizedText('ui_a07ffc9d6c822b')}</h2>
    <div className="grid gap-3 lg:grid-cols-3">{entries.map(entry => <Link key={entry.title} href={entry.href} className="group rounded-2xl border border-[var(--color-border)]/50 bg-[var(--color-bg-elevated)] p-5 transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-bg-alt)] active:bg-[var(--color-border)]/40">
      <h3 className="text-base">{displayLabel(entry.title)}<span aria-hidden className="float-right text-[var(--color-primary)]">↗</span></h3>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(entry.text)}</p>
    </Link>)}</div>
    <div className="mt-5 flex gap-6 text-sm text-[var(--color-text-secondary)]"><Link href="/history" className="py-3 hover:text-[var(--color-primary)]">{localizedText('ui_e4257920848098')}</Link><Link href="/report" className="py-3 hover:text-[var(--color-primary)]">{localizedText('ui_33c34127555535')}</Link></div>
  </section>;
}
