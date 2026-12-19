'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, MessagesSquare } from 'lucide-react';
import Footer from '@/app/components/Footer';
import { api, authHeaders, postJSON } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { type ReadingOffer, paymentHint, paymentRoute, readingPrice, useReadingOffer } from '@/app/lib/reading-offer';

export default function PricingPage() {
  const offer = useReadingOffer();
  useEffect(() => {
    const source = new URLSearchParams(window.location.search).get('source') || '';
    const entry = ['first_reading', 'conversation', 'liuyao_paywall'].includes(source) ? source : 'pricing';
    trackEvent('pricing_view', { pagePath: '/pricing', payload: { entry } });
  }, []);
  return <>
    <main className="mx-auto max-w-5xl px-5 py-12 text-[var(--color-text-primary)] sm:py-20">
      <header className="mb-9">
        <p className="mb-3 text-sm tracking-widest text-[var(--color-primary)]">易凡文化 · 服务与价格</p>
        <h1 className="font-serif text-3xl leading-snug sm:text-4xl">想问一件事，还是读一份完整报告？</h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">初次分析可以免费体验。已有套餐、课程和剩余次数可在
          <Link className="mx-1 underline underline-offset-4" href="/membership">我的权益</Link>查看。</p>
      </header>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <section className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6 sm:p-8">
          <BookOpen aria-hidden className="mb-6 text-[var(--color-primary)]" />
          <h2 className="font-serif text-2xl">首次八字分析</h2>
          <p className="my-4 text-2xl">免费</p>
          <p className="leading-7">填写出生信息，查看个人命盘、性格特点、事业与关系等方向的简要解读。</p>
          <p className="mb-7 mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">无需先购买。登录后可保存分析，普通对话按账户剩余次数使用。</p>
          <Link className="btn btn-secondary mt-auto" href="/analysis/start">开始免费分析 <ArrowRight aria-hidden size={16} /></Link>
        </section>
        {offer ? (offer.offers ?? [offer]).map(item => <OfferCard key={item.code} offer={item} />)
          : <p role="status" className="mt-5">{offer === undefined ? '正在查询服务状态…' : '暂时无法确认服务状态，购买已暂停。请稍后刷新。'}</p>}
      </div>
      <details className="mt-7 rounded-xl border border-[var(--color-border)] p-5 leading-7">
        <summary className="cursor-pointer font-medium">查看示例 · 留在原岗位，还是接受新机会？</summary>
        <div className="mt-4 space-y-3 text-sm text-[var(--color-text-secondary)]">
          <p>假设你想多做产品决策，但新岗位只承诺“有发展空间”。可以先对照两边的实际决策权、试用期目标和团队支持。</p>
          <p>如果你在意自主性，可以把命盘中对独立倾向的传统解读作为反思线索。具体岗位是否适合，仍要向新主管核实哪些决定能由你独立做出。</p>
          <p>可以继续问：“如果新团队暂时没有明确分工，我该在入职前确认什么？”</p>
        </div>
      </details>
      <p className="mt-6 text-sm leading-7 text-[var(--color-text-muted)]">以上为示例。AI 解读仅供传统文化交流和自我反思，不保证预测结果。旧月套餐和叠加包已停止新购。
        <Link className="ml-2 underline" href="/terms">使用条款</Link></p>
    </main>
    <Footer />
  </>;
}

function OfferCard({ offer }: { offer: ReadingOffer }) {
  const report = offer.kind === 'report';
  const Icon = report ? BookOpen : MessagesSquare;
  const [interest, setInterest] = useState<'idle' | 'sending' | 'saved' | 'error'>('idle');
  const route = offer && paymentRoute(offer);
  const open = route === 'native' || route === 'jsapi';

  useEffect(() => {
    if (offer) trackEvent('reading_offer_view', { pagePath: '/pricing', payload: { code: offer.code, route } });
  }, [offer, route]);

  async function recordInterest() {
    if (!offer || interest === 'sending' || interest === 'saved') return;
    setInterest('sending');
    try {
      await postJSON(api('/events/track'), {
        event_name: 'reading_offer_interest', event_source: 'web', page_path: '/pricing',
        payload: { product_code: offer.code, price_cents: offer.price_cents, route },
      }, { headers: authHeaders() });
      setInterest('saved');
    } catch { setInterest('error'); }
  }

  return (
        <section className="flex flex-col rounded-2xl border border-[var(--color-primary)] bg-[var(--color-bg-card)] p-6 sm:p-8">
          <Icon aria-hidden className="mb-6 text-[var(--color-primary)]" />
          <h2 className="font-serif text-2xl">{offer.name || '单问题深度解读'}</h2>

            <p className="my-4 text-2xl">{readingPrice(offer)} <span className="text-sm">{route === 'closed' ? '拟定价 · ' : ''}{report ? '每份' : '每个问题'}</span></p>
            <p className="leading-7">{report ? offer.description : offer.reply_limit === 3 ? '一个具体问题，给出简明解读与下一步建议。' : '结合问题背景，深入比较不同选择的条件和风险。'}</p>
            {report ? <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">按当前八字记录生成一份 AI 报告，可在我的权益回看。生成失败可免费重试，不含追问。</p> :
            <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">八字或六爻，首次回复 + {offer.reply_limit - 1} 次追问。支付成功起 {offer.duration_hours} 小时内使用，仅限所选对话。失败不计次，不扣普通额度，不自动续费。到期后可回看未删除的记录。</p>}
            <p className="my-4 text-sm leading-6 text-[var(--color-primary)]">{paymentHint(offer)}</p>
            {open ? <Link className="btn btn-primary mt-auto" href="/history">{report ? '选择八字记录' : '选择要解读的问题'}</Link> :
              <div className="mt-auto">
                <button className="btn btn-secondary w-full" disabled={interest === 'sending' || interest === 'saved'} onClick={recordInterest}>
                  {interest === 'saved' ? '已记录意向' : interest === 'sending' ? '正在提交…' : '我对这项服务感兴趣'}
                </button>
                <p role="status" className="mt-2 text-center text-xs leading-5">{interest === 'error' ? '提交失败，请稍后重试。' : '仅作需求调研，不下单、不扣费。'}</p>
              </div>}
        </section>
  );
}
