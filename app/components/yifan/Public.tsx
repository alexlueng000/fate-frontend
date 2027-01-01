'use client';
import Link from 'next/link';
import { useState } from 'react';
import {
  useReadingOffer,
  readingPrice,
  type ReadingOffer,
} from '@/app/lib/reading-offer';
import { questions } from './questions';
export function FAQ({ items = questions.slice(0, 4) }: { items?: string[][] }) {
  return (
    <div className="qa">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
export function Example() {
  const [gu, toggle] = useState(false);
  return (
    <section className="band split">
      <div>
        <div className="introlabel">解读样例</div>
        <h2>听听易凡怎么说</h2>
        <div className="exampletabs">
          {['八字对话', '六爻问事'].map((label, i) => (
            <button
              key={label}
              className={gu === !!i ? 'chosen' : ''}
              aria-pressed={gu === !!i}
              onClick={() => toggle(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="sampletext">
        <div className="me">
          {gu
            ? '这周适合主动提出转岗吗？'
            : '我更适合在团队工作，还是自己接单？'}
        </div>
        <div className="by">易凡 · {gu ? '六爻' : '八字'}</div>
        <h3>
          {gu ? '风山渐，先把第一步走稳' : '你需要的是一段能自己安排的时间'}
        </h3>
        <p>
          {gu
            ? '「渐」有循序推进的意思。可以先约目标团队聊一聊，问清岗位最需要的经验和交接时间。等这两个问题有了答案，再决定什么时候正式提出申请。'
            : '这份示例命盘里，食神和正印同时出现。用日常的话说，你可能既喜欢自己琢磨问题，也需要一段不被打扰的时间，把想法做成作品。'}
        </p>
        <p>
          {gu
            ? '如果这周只能做一件事，你最想先确认什么？'
            : '先在团队里争取一项能独立完成的任务。做完后再看，你喜欢的是独立做事，还是从找客户到交付的全过程？'}
        </p>
        <Link className="accent" href={gu ? '/liuyao' : '#question'}>
          {gu ? '我也想问一件事' : '问问我的情况'}
        </Link>
      </div>
    </section>
  );
}
export function HomeTiers() {
  const offer = useReadingOffer();
  return <Tiers offer={offer} />;
}
export function Tiers({
  offer,
  pricing = false,
}: {
  offer?: ReadingOffer | null;
  pricing?: boolean;
}) {
  const items = offer?.offers ?? [];
  const deep = items.find((i) => i.code === 'READING_24H_V1');
  const report = items
    .filter((i) => i.kind === 'report')
    .sort((a, b) => a.price_cents - b.price_cents)[0];
  const fallback = offer === undefined ? '查询中' : '暂无报价';
  return (
    <>
      <div className="pricegrid">
        <div className="tier">
          <h3>日常对话</h3>
          <strong>
            免费<small>体验</small>
          </strong>
          <p>
            了解自己，聊聊近况
            <br />
            首次八字分析免费
            <br />
            每日次数可在我的权益查看
          </p>
          <Link
            className="outline"
            href={pricing ? '/analysis/start' : '#question'}
          >
            {pricing ? '开始免费分析' : '免费提问'}
          </Link>
        </div>
        <div className="tier">
          <h3>深度解读</h3>
          <strong>
            {deep ? readingPrice(deep) : fallback}
            <small>每题</small>
          </strong>
          <p>
            延续已有问题，深入比较选择
            <br />
            {deep && (
              <>
                1 次解读和 {deep.reply_limit - 1} 次追问
                <br />
                {deep.duration_hours} 小时有效，不扣日常次数
              </>
            )}
          </p>
          <Link
            className="primary"
            href={pricing ? '#services' : '/pricing#services'}
          >
            选择问题
          </Link>
        </div>
        <div className="tier">
          <h3>专项报告</h3>
          <strong>
            {report ? readingPrice(report) : fallback}
            <small>起 / 份</small>
          </strong>
          <p>
            围绕单个主题，系统梳理
            <br />
            支持回看
            <br />
            独立交付，不含追问
          </p>
          <Link
            className="outline"
            href={pricing ? '#reportsList' : '/pricing#reportsList'}
          >
            挑选报告
          </Link>
        </div>
      </div>
      <p className="muted">按次购买，不自动续费。实际可用服务以结算页为准。</p>
    </>
  );
}
