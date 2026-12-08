import Link from 'next/link';
import type { ConversationListItem, HistoryType } from '@/app/lib/history/api';
import { conversationHref, displayTitle } from './helpers';

export function NextSteps({ latest, loading, hasProfile }: { latest: { item: ConversationListItem; type: HistoryType } | null; loading: boolean; hasProfile: boolean }) {
  const entries = [
    { title: '继续上次解读', text: loading ? '正在找回上次的话题…' : latest ? displayTitle(latest.item, latest.type) : '从第一段对话开始，慢慢了解自己', href: latest ? conversationHref(latest.item, latest.type) : '/panel' },
    { title: '新开分析 · 八字', text: '看看自己的节奏与长期方向', href: hasProfile ? '/panel' : '/profile/create' },
    { title: '新开分析 · 六爻', text: '为眼前在意的一件事，理理思路', href: '/liuyao' },
  ];
  return <section className="mt-12 border-t border-[#DCC9B7]/50 pt-7" aria-labelledby="next-steps-title">
    <h2 id="next-steps-title" className="mb-4 text-sm text-[#8A7A6A]">接下来你可以</h2>
    <div className="grid gap-3 lg:grid-cols-3">{entries.map(entry => <Link key={entry.title} href={entry.href} className="group rounded-2xl border border-[#DCC9B7]/50 bg-[#FFFFFF] p-5 transition-colors hover:border-[#C17B5A] hover:bg-[#F6F1E9] active:bg-[#DCC9B7]/40">
      <h3 className="text-base">{entry.title}<span aria-hidden className="float-right text-[#C17B5A]">↗</span></h3>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#8A7A6A]">{entry.text}</p>
    </Link>)}</div>
    <div className="mt-5 flex gap-6 text-sm text-[#8A7A6A]"><Link href="/history" className="py-3 hover:text-[#C17B5A]">全部记录</Link><Link href="/report" className="py-3 hover:text-[#C17B5A]">我的报告</Link></div>
  </section>;
}
