'use client';

import { ServiceEntry } from './ServiceEntry';
import { useAdminTrials } from './useAdminTrials';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BookOpen, MessagesSquare } from 'lucide-react';
import { Tiers, FAQ } from '../components/yifan/Public';
import { questions } from '../components/yifan/questions';
import { api, authHeaders, postJSON } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import {
  RETIRED_QUICK,
  type ReadingOffer,
  paymentHint,
  paymentRoute,
  readingPrice,
  useReadingOffer,
} from '@/app/lib/reading-offer';

export default function PricingPage() {
  const offer = useReadingOffer();
  const trials = useAdminTrials();
  const [retired, setRetired] = useState(false);
  useEffect(() => {
    setRetired(
      new URLSearchParams(window.location.search).get('service') ===
        RETIRED_QUICK,
    );
    const source =
      new URLSearchParams(window.location.search).get('source') || '';
    const entry = ['first_reading', 'conversation'].includes(source)
      ? source
      : 'pricing';
    trackEvent('pricing_view', { pagePath: '/pricing', payload: { entry } });
  }, []);
  return (
    <>
      <div className="yf site">
        <div className="pagehead">
          <div className="frame">
            <h1>服务与价格</h1>
            <p>可以先免费聊，想深入了解时再选择。</p>
          </div>
        </div>
        <div className="frame">
          <section className="band">
            <h2>选择适合你的解读方式</h2>
            <Tiers offer={offer} pricing />
          </section>
        </div>
      </div>
      <div className="yf-services">
        <div className="mb-9" id="services">
          <h2 className="font-serif text-2xl">深度解读</h2>
          <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
            初次八字分析免费。日常对话次数可在我的权益查看，专业解读单独计次。展开卡片可看虚构样例。已有问答请到
            <Link className="mx-1 underline underline-offset-4" href="/history">
              解读记录
            </Link>
            选择原对话，点击「继续本题解读」或「查看可用服务」。已购报告、课程和剩余次数可在
            <Link
              className="mx-1 underline underline-offset-4"
              href="/membership"
            >
              我的权益
            </Link>
            查看。
          </p>
          {retired && (
            <p role="status" className="mt-3">
              一事一问已停止新购，已购权益仍可使用。
              <Link href="/history" className="underline">
                查看解读记录
              </Link>
            </p>
          )}
        </div>
        {trials && (
          <aside
            id="admin-trials"
            className="scroll-mt-24 mb-7 space-y-3 rounded-2xl border border-[var(--color-primary)] bg-[var(--color-bg-card)] p-5"
          >
            <h2 className="font-serif text-xl">Stage · 管理员免费体验</h2>
            <p className="text-sm leading-6">
              使用真实
              AI，可能产生模型费用。体验不收款、不扣普通额度。直接填写问题或确认出生信息即可开始，也可以选用历史记录。
            </p>
            {trials.deep_error && (
              <div className="space-y-2">
                <p role="alert">{trials.deep_error}</p>
                <button
                  className="btn btn-secondary"
                  disabled={!!trials.busy}
                  onClick={() => void trials.run()}
                >
                  {trials.busy === 'repair'
                    ? '正在修复…'
                    : '补齐深度解读商品及配置'}
                </button>
                <p className="text-xs">
                  补充缺失数据，恢复 24 小时、6 次回复，保留已有价格。
                </p>
              </div>
            )}
            {trials.error && <p role="alert">{trials.error}</p>}
          </aside>
        )}
        {offer?.offers
          ?.filter((item) => item.kind !== 'report')
          .map((item) => (
            <OfferCard trials={trials} key={item.code} offer={item} />
          ))}
        <h2 id="reportsList" className="font-serif text-2xl my-7">
          专项报告
        </h2>
        {offer ? (
          offer.offers
            ?.filter((item) => item.kind === 'report')
            .map((item) => (
              <OfferCard trials={trials} key={item.code} offer={item} />
            ))
        ) : (
          <p role="status">
            {offer === undefined
              ? '正在查询服务状态…'
              : '暂时无法确认服务状态，购买已暂停。请稍后刷新。'}
          </p>
        )}
        <details className="mt-7 rounded-xl border border-[var(--color-border)] p-5 leading-7">
          <summary className="cursor-pointer font-medium">
            查看示例 · 留在原岗位，还是接受新机会？
          </summary>
          <div className="mt-4 space-y-3 text-sm text-[var(--color-text-secondary)]">
            <p>
              假设你想多做产品决策，但新岗位只承诺“有发展空间”。可以先对照两边的实际决策权、试用期目标和团队支持。
            </p>
            <p>
              如果你在意自主性，可以把命盘中对独立倾向的传统解读作为反思线索。具体岗位是否适合，仍要向新主管核实哪些决定能由你独立做出。
            </p>
            <p>
              可以继续问：“如果新团队暂时没有明确分工，我该在入职前确认什么？”
            </p>
          </div>
        </details>
        <p className="mt-6 text-sm leading-7 text-[var(--color-text-muted)]">
          以上为示例。AI
          解读仅供传统文化交流和自我反思，不保证预测结果。旧月套餐和叠加包已停止新购。
          <Link className="ml-2 underline" href="/terms">
            使用条款
          </Link>
        </p>
      </div>
      <div className="yf site">
        <div className="frame">
          <div className="band split">
            <h2>购买前常见问题</h2>
            <FAQ items={questions.slice(4)} />
          </div>
        </div>
      </div>
    </>
  );
}

const samples = new Map([
  [
    'READING_24H_V1',
    '问「留在原团队还是转岗？」答「你最在意的是决策权。留任有既定资源，转岗能接触新方向，但分工还不清楚。」追问「怎么确认？」答「请新主管用一个最近的项目说明，哪些决定由岗位本人做。」',
  ],
  [
    'REPORT_CAREER_V1',
    '职业方向 · 假设命盘里食神较突出，可以把表达和整理经验当成观察线索。先试着主持一次团队复盘，比较自己在讲解和独立研究时的投入程度。',
  ],
  [
    'REPORT_LOVE_V1',
    '沟通习惯 · 你可能习惯先找办法，对方却更需要被理解。下一次听到抱怨，先问一句「想让我听一听，还是一起想办法？」',
  ],
  [
    'REPORT_PAIR_V1',
    '相处节奏 · 甲习惯提前定计划，乙喜欢临时调整。安排周末时可以先约定一个共同活动，另留半天各自决定，周日再聊聊这种安排是否舒服。',
  ],
  [
    'REPORT_YEAR_2027',
    '2027 年节选 · 春季以梳理方向为主。3 月先列出两个想尝试的项目，4 月各做一次小规模验证，5 月根据实际反馈决定保留哪一个。',
  ],
  [
    'REPORT_BOOK_V1',
    '四柱与大运节选 · 假设日主为甲木，传统意象常用树木生长来描述积累。对照上一阶段的经历，哪些长期投入带来了新机会？今年可以选一项积累，整理成别人能看到的作品。',
  ],
]);

function OfferCard({
  offer,
  trials,
}: {
  offer: ReadingOffer;
  trials: ReturnType<typeof useAdminTrials>;
}) {
  const report = offer.kind === 'report';
  const Icon = report ? BookOpen : MessagesSquare;
  const [interest, setInterest] = useState<
    'idle' | 'sending' | 'saved' | 'error'
  >('idle');
  const route = offer && paymentRoute(offer);
  const open = route === 'native' || route === 'jsapi';

  useEffect(() => {
    if (offer)
      trackEvent('reading_offer_view', {
        pagePath: '/pricing',
        payload: { code: offer.code, route },
      });
  }, [offer, route]);

  async function recordInterest() {
    if (!offer || interest === 'sending' || interest === 'saved') return;
    setInterest('sending');
    try {
      await postJSON(
        api('/events/track'),
        {
          event_name: 'reading_offer_interest',
          event_source: 'web',
          page_path: '/pricing',
          payload: {
            product_code: offer.code,
            price_cents: offer.price_cents,
            route,
          },
        },
        { headers: authHeaders() },
      );
      setInterest('saved');
    } catch {
      setInterest('error');
    }
  }

  return (
    <section className="yf-product">
      <div className="flex items-center gap-3">
        <Icon aria-hidden className="text-[var(--color-primary)]" />
        <h2 className="font-serif text-2xl">
          {offer.name || '单问题深度解读'}
        </h2>
        <p className="ml-auto text-xl">
          {readingPrice(offer)}{' '}
          <span className="text-sm">
            {route === 'closed' ? '拟定价 · ' : ''}
            {report ? '每份' : '每个问题'}
          </span>
        </p>
      </div>
      <p className="leading-7">
        {report
          ? offer.requires_partner
            ? '填写双方出生信息或选用历史命盘，经对方授权后分析互动与相处。'
            : offer.description
          : '结合问题背景，深入比较不同选择的条件和风险。'}
      </p>
      {report ? (
        <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">
          确认资料后生成一份 AI
          报告，可在我的权益回看。生成失败可免费重试，不含追问。
        </p>
      ) : (
        <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">
          八字或六爻，首次回复 + {offer.reply_limit - 1} 次追问。支付成功起{' '}
          {offer.duration_hours}{' '}
          小时内使用，仅限所选对话。失败不计次，不扣普通额度，不自动续费。到期后可回看未删除的记录。
        </p>
      )}
      {samples.has(offer.code) && (
        <details className="mt-3 border-t border-[var(--color-border)] text-sm leading-6">
          <summary className="cursor-pointer py-3 font-medium text-[var(--color-primary)]">
            查看{offer.name}样例
          </summary>
          <p>{samples.get(offer.code)}</p>
          <p className="mt-2 text-xs">虚构节选，未使用你的个人资料。</p>
          <Link
            className="inline-block py-3 underline"
            href={report ? '/membership' : '/history'}
          >
            {report ? '查看已购报告' : '返回原对话使用问答权益'}
          </Link>
        </details>
      )}
      <div className="mt-auto pt-4">
        {!trials && (
          <p className="mb-3 text-sm leading-6 text-[var(--color-primary)]">
            {paymentHint(offer)}
          </p>
        )}
        <ServiceEntry offer={offer} trial={!!trials} />
        {!trials && !open && (
          <div className="mt-3">
            <button
              className="btn btn-secondary w-full"
              disabled={interest === 'sending' || interest === 'saved'}
              onClick={recordInterest}
            >
              {interest === 'saved'
                ? '已记录意向'
                : interest === 'sending'
                  ? '正在提交…'
                  : '我对这项服务感兴趣'}
            </button>
            <p role="status" className="mt-2 text-center text-xs leading-5">
              {interest === 'error'
                ? '提交失败，请稍后重试。'
                : '仅作需求调研，不下单、不扣费。'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
