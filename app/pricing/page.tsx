'use client';

import { ContextDrawer } from '@/app/components/consultation/primitives';
import { useAdminTrials } from './useAdminTrials';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, MessagesSquare } from 'lucide-react';
import Footer from '@/app/components/Footer';
import { api, authHeaders, postJSON } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { type ReadingOffer, paymentHint, paymentRoute, readingPrice, useReadingOffer } from '@/app/lib/reading-offer';

export default function PricingPage() {
  const offer = useReadingOffer();
  const trials = useAdminTrials();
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
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">初次八字分析免费。展开卡片可看虚构样例。已有问答请到<Link className="mx-1 underline underline-offset-4" href="/history">解读记录</Link>选择原对话，点击「解读、报告与权益」。已购报告、课程和剩余次数可在
          <Link className="mx-1 underline underline-offset-4" href="/membership">我的权益</Link>查看。</p>
      </header>
      {trials && <aside id="admin-trials" className="scroll-mt-24 mb-7 space-y-3 rounded-2xl border border-[var(--color-primary)] bg-[var(--color-bg-card)] p-5">
        <h2 className="font-serif text-xl">Stage · 管理员免费体验</h2>
        <p className="text-sm leading-6">使用真实 AI，可能产生模型费用。体验不收款、不扣普通额度。问答会写入所选对话，建议使用测试记录。</p>
        {trials.deep_error && <div className="space-y-2">
          <p role="alert">{trials.deep_error}</p>
          <button className="btn btn-secondary" disabled={!!trials.busy} onClick={() => void trials.run()}>
            {trials.busy === 'repair' ? '正在修复…' : '补齐深度解读商品及配置'}</button>
          <p className="text-xs">补充缺失数据，恢复 24 小时、6 次回复，保留已有价格。</p>
        </div>}
        <label className="block text-sm">选择体验记录
          <select value={trials.cid} disabled={!!trials.busy} onChange={e => trials.select(Number(e.target.value))}
            className="mt-2 block min-h-11 w-full rounded-lg border bg-transparent px-3">
            <option value={0}>请选择本账号的八字或六爻记录</option>
            {trials.records.map(row => <option key={row.id} value={row.id}>{row.bazi ? '八字' : '六爻'} · #{row.id} {row.title}</option>)}
          </select>
        </label>
        <Link href="/analysis/start?from=trials" className="inline-block text-sm underline">新增八字分析</Link>
        {trials.error && <p role="alert">{trials.error}</p>}
      </aside>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <section className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6 sm:p-8">
          <BookOpen aria-hidden className="mb-6 text-[var(--color-primary)]" />
          <h2 className="font-serif text-2xl">首次八字分析</h2>
          <p className="my-4 text-2xl">免费</p>
          <p className="leading-7">填写出生信息，查看个人命盘、性格特点、事业与关系等方向的简要解读。</p>
          <p className="mb-7 mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">无需先购买。登录后可保存分析，普通对话按账户剩余次数使用。</p>
          <Link className="btn btn-secondary mt-auto" href="/analysis/start">开始免费分析 <ArrowRight aria-hidden size={16} /></Link>
        </section>
        {offer ? (offer.offers ?? [offer]).map(item => <OfferCard trials={trials} key={item.code} offer={item} />)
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

const samples = new Map([
  ['READING_QUICK_V1', '问「这周适合主动沟通调岗吗？」答「你想确认的是机会是否存在。先约主管聊十分钟，问清岗位空缺和申请时间，再决定是否正式提出。」'],
  ['READING_24H_V1', '问「留在原团队还是转岗？」答「你最在意的是决策权。留任有既定资源，转岗能接触新方向，但分工还不清楚。」追问「怎么确认？」答「请新主管用一个最近的项目说明，哪些决定由岗位本人做。」'],
  ['REPORT_CAREER_V1', '职业方向 · 假设命盘里食神较突出，可以把表达和整理经验当成观察线索。先试着主持一次团队复盘，比较自己在讲解和独立研究时的投入程度。'],
  ['REPORT_LOVE_V1', '沟通习惯 · 你可能习惯先找办法，对方却更需要被理解。下一次听到抱怨，先问一句「想让我听一听，还是一起想办法？」'],
  ['REPORT_PAIR_V1', '相处节奏 · 甲习惯提前定计划，乙喜欢临时调整。安排周末时可以先约定一个共同活动，另留半天各自决定，周日再聊聊这种安排是否舒服。'],
  ['REPORT_YEAR_2027', '2027 年节选 · 春季以梳理方向为主。3 月先列出两个想尝试的项目，4 月各做一次小规模验证，5 月根据实际反馈决定保留哪一个。'],
  ['REPORT_BOOK_V1', '四柱与大运节选 · 假设日主为甲木，传统意象常用树木生长来描述积累。对照上一阶段的经历，哪些长期投入带来了新机会？今年可以选一项积累，整理成别人能看到的作品。'],
]);

function OfferCard({ offer, trials }: { offer: ReadingOffer; trials: ReturnType<typeof useAdminTrials> }) {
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
            {samples.has(offer.code) && <details className="mt-3 border-t border-[var(--color-border)] text-sm leading-6">
              <summary className="cursor-pointer py-3 font-medium text-[var(--color-primary)]">查看{offer.name}样例</summary>
              <p>{samples.get(offer.code)}</p>
              <p className="mt-2 text-xs">虚构节选，未使用你的个人资料。</p>
              <Link className="inline-block py-3 underline" href={report ? '/membership' : '/history'}>
                {report ? '查看已购报告' : '返回原对话使用问答权益'}
              </Link>
            </details>}
            {trials ? <TrialAction trials={trials} offer={offer} /> : <>
            <p className="my-4 text-sm leading-6 text-[var(--color-primary)]">{paymentHint(offer)}</p>
            {open ? <Link className="btn btn-primary mt-auto" href="/history">{report ? '选择八字记录' : '选择要解读的问题'}</Link> :
              <div className="mt-auto">
                <button className="btn btn-secondary w-full" disabled={interest === 'sending' || interest === 'saved'} onClick={recordInterest}>
                  {interest === 'saved' ? '已记录意向' : interest === 'sending' ? '正在提交…' : '我对这项服务感兴趣'}
                </button>
                <p role="status" className="mt-2 text-center text-xs leading-5">{interest === 'error' ? '提交失败，请稍后重试。' : '仅作需求调研，不下单、不扣费。'}</p>
              </div>}</>}
        </section>
  );
}

function TrialAction({ offer, trials }: { offer: ReadingOffer; trials: NonNullable<ReturnType<typeof useAdminTrials>> }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(0);
  const records = trials.eligible(offer);
  const needsPartner = offer.requires_partner && records.length < 2;
  const selected = records.find(row => row.id === trials.cid);
  const missing = needsPartner ? '双人合盘需要两份八字记录，请先获得对方授权并保存两份记录。'
    : offer.code === 'REPORT_BOOK_V1' ? '还没有含大运的八字记录，请先完成八字分析。'
    : offer.kind === 'report' ? '还没有可用的八字记录，请先完成八字分析。'
    : '还没有可用的八字或六爻记录，请先保存一份分析。';
  const ready = records.length > 0 && !needsPartner;
  const label = trials.busy === offer.code ? '正在打开…' : '管理员免费体验';
  return <div className="mt-auto pt-5">
    {ready && selected ? <>
      <button className="btn btn-primary w-full" disabled={!!trials.busy}
        onClick={() => void trials.run(offer)}>{label}</button>
      <p className="mt-2 break-words text-center text-xs leading-5">使用记录 #{selected.id} {selected.title}</p>
    </> : <>
      <ContextDrawer title={offer.name || '管理员免费体验'} open={open}
        onOpenChange={value => { setOpen(value); setChoice(0); }}
        description={ready ? '选择本次体验使用的记录。体验不扣普通额度，调用真实 AI 可能产生模型费用。' : missing}
        trigger={<button className="btn btn-primary w-full" disabled={!!trials.busy}>{label}</button>}>
        {ready && <>
          <label className="block">选择体验记录
            <select className="mt-2 block min-h-11 w-full rounded-lg border bg-transparent px-3"
              value={choice} onChange={event => setChoice(Number(event.target.value))}>
              <option value={0}>请选择记录</option>
              {records.map(row => <option key={row.id} value={row.id}>{row.bazi ? '八字' : '六爻'} · #{row.id} {row.title}</option>)}
            </select>
          </label>
          <p className="my-4 text-sm leading-6">{offer.requires_partner ? '先选择本人命盘，生成前再选择对方命盘并确认授权。'
            : offer.kind === 'report' ? '进入后点击生成报告，可重复回看。' : '体验问答将保存到所选对话中。'}</p>
          <button className="btn btn-primary w-full" disabled={!choice || !!trials.busy}
            onClick={() => { setOpen(false); void trials.run(offer, choice); }}>确认并开始体验</button>
        </>}
        <Link href="/analysis/start?from=trials" className="mt-4 inline-block min-h-11 underline">新增八字分析</Link>
      </ContextDrawer>
      <p className="mt-2 text-center text-xs leading-5">{ready ? '点击选择体验记录' : '点击查看所需记录及新增方式'}</p>
    </>}
  </div>;
}
