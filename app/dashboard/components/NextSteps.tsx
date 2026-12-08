import Link from 'next/link';
import type { ConversationListItem, HistoryType } from '@/app/lib/history/api';
import { conversationHref, displayTitle } from './helpers';

export function NextSteps({ latest, loading, hasProfile }: { latest: { item: ConversationListItem; type: HistoryType } | null; loading: boolean; hasProfile: boolean }) {
  const entries = [
    { title: '继续上次解读', text: loading ? '正在找回上次的话题…' : latest ? displayTitle(latest.item, latest.type) : '从第一段对话开始，慢慢了解自己', href: latest ? conversationHref(latest.item, latest.type) : '/panel' },
    { title: '新开分析 · 八字', text: '看看自己的节奏与长期方向', href: hasProfile ? '/panel' : '/profile/create' },
    { title: '新开分析 · 六爻', text: '为眼前在意的一件事，理理思路', href: '/liuyao' },
  ];
  return <section className="mt-12 border-t border-[var(--color-border)]/50 pt-7" aria-labelledby="next-steps-title">
    <h2 id="next-steps-title" className="mb-4 text-sm text-[var(--color-text-secondary)]">接下来你可以</h2>
    <div className="grid gap-3 lg:grid-cols-3">{entries.map(entry => <Link key={entry.title} href={entry.href} className="group rounded-2xl border border-[var(--color-border)]/50 bg-[var(--color-bg-elevated)] p-5 transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-bg-alt)] active:bg-[var(--color-border)]/40">
      <h3 className="text-base">{entry.title}<span aria-hidden className="float-right text-[var(--color-primary)]">↗</span></h3>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--color-text-secondary)]">{entry.text}</p>
    </Link>)}</div>
    <div className="mt-5 flex gap-6 text-sm text-[var(--color-text-secondary)]"><Link href="/history" className="py-3 hover:text-[var(--color-primary)]">全部记录</Link><Link href="/report" className="py-3 hover:text-[var(--color-primary)]">我的报告</Link></div>
  </section>;
}
