'use client';

import { readingHref } from '@/app/components/consultation/ReadingLink';
import type { Pass } from '@/app/components/consultation/ReadingComposer';
import { ReportArchive } from '@/app/components/ReportArchive';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { dailyLabels, type DailyBucket, api, authHeaders, getJSON, getMyMembership, getMyQuotas, type MembershipMe, type MyQuotas, type Order } from '@/app/lib/api';
import { useUser } from '@/app/lib/auth';
import { useRouteGuard } from '@/app/lib/useRouteGuard';

const statuses: Record<string, string> = {
  CREATED: '未确认付款', PAID: '已支付', REFUNDING: '退款中', REFUNDED: '已退款',
  PARTIALLY_REFUNDED: '部分退款', CANCELED: '已取消',
};

export default function MembershipPage() {
  const loading = useRouteGuard(true, false);
  const { user } = useUser();
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<{ membership: MembershipMe; quotas: MyQuotas; orders: Order[] | null }>();
  const [passes, setPasses] = useState<Pass[]>([]);
  useEffect(() => {
    let alive = true;
    setPasses([]);
    if (!loading && user?.id) {
      getJSON<Pass[]>(api('/consultations/passes/my'), {headers:authHeaders()})
        .then(rows => { if (alive && Array.isArray(rows)) setPasses(rows); }).catch(() => {});
    }
    return () => { alive = false; };
  }, [loading, user?.id, revision]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (loading) return;
    let alive = true;
    setData(undefined);
    setError(false);
    Promise.all([getMyMembership(), getMyQuotas(), getJSON<Order[]>(api('/orders/my'), { headers: authHeaders() }).catch(() => null)])
      .then(([membership, quotas, orders]) => { if (alive) setData({ membership, quotas, orders }); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [loading, revision, user?.id]);

  useEffect(() => {
    if (!data?.quotas.resets_at) return;
    const wait = Date.parse(data.quotas.resets_at) - Date.now();
    if (!(wait > 0)) return;
    const timer = setTimeout(() => setRevision(n => n + 1), wait + 500);
    return () => clearTimeout(timer);
  }, [data?.quotas.resets_at]);

  return <main className="yf-benefits mx-auto max-w-4xl px-5 py-8">
    <header className="mb-6 flex items-center justify-between">
      <div><p className="text-sm text-[var(--color-primary)]">易凡 · 服务与订单</p><h1 className="font-serif text-3xl">我的权益</h1></div>
      <button className="inline-flex min-h-11 items-center gap-2" onClick={() => setRevision(n => n + 1)}><RefreshCw size={16} />刷新</button>
    </header>
    <p className="mb-6 leading-7">旧套餐和叠加包已停止新购。原有额度、会员有效期与课程权限保持不变。</p>
    <div className="mb-8 flex flex-wrap gap-4">
      <Link className="btn btn-primary" href="/history">回到解读记录，查看单问题权益</Link>
      <Link className="btn btn-secondary" href="/pricing">查看服务与价格</Link>
    </div>
    {!!passes.length && <section className="mb-8 space-y-3">
      <h2 className="font-serif text-xl">可继续的专业解读</h2>
      {passes.map(p => <article key={p.id} className="rounded-xl border border-[var(--color-border)] p-4">
        <p>{p.name} · 剩余 {p.remaining} 次 {p.expires_at && ' · 截止 ' + new Date(p.expires_at).toLocaleString('zh-CN', {hour12:false})}</p>
        {p.question && <p className="my-2 line-clamp-2">{p.question_source === 'title' ? '原会话标题' : '本题'} · {p.question}</p>}
        <Link className="underline" href={p.conversation_id ? readingHref(p.type || 'bazi',p.conversation_id,p.id) : '/history'}>{p.conversation_id ? '继续本题解读' : '选择原记录绑定权益'}</Link>
      </article>)}
    </section>}
    {!loading && user && <ReportArchive key={user.id} revision={revision} />}
    {error ? <p role="alert">暂时无法读取账户权益，请刷新重试。</p> : !data ? <p role="status">正在查询账户…</p> : <>
      {data.quotas.daily && <section className="mb-8">
        <h2 className="font-serif text-xl">今日免费次数</h2>
        <p className="my-3 text-sm leading-6">每天北京时间 0 点恢复，未用次数不累积。成功保存回复才计次。个人首次画像、排盘和回看记录不计次。</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {(Object.keys(dailyLabels) as DailyBucket[]).map(bucket => {
            const q = data.quotas.daily?.[bucket];
            return q && <div key={bucket} className="rounded-xl border border-[var(--color-border)] p-5">
              <h3>{dailyLabels[bucket]}</h3>
              <p className="mt-3 font-serif text-xl">{q.source === 'unlimited' ? '不限次数' : '剩余 ' + q.remaining + ' / ' + q.total + ' 次'}</p>
              {!!q.reserved && <p className="text-sm">正在生成 {q.reserved} 次</p>}
            </div>;
          })}
        </div>
        <h2 className="mt-8 font-serif text-xl">原有权益</h2>
        <p className="mt-3 text-sm leading-6">优先使用不限次权益，再用每日免费次数。用完后，经你确认才会使用原有余额。六爻原有余额可用于首次解读和追问。</p>
      </section>}
      <section className="grid gap-4 sm:grid-cols-3">
        {(['chat', 'liuyao_chat'] as const).map(type => {
          const q = data.quotas.legacy?.[type] ?? data.quotas[type];
          return <div key={type} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
            <h2>{type === 'chat' ? '八字对话' : '六爻问事'}</h2>
            <p className="mt-3 font-serif text-xl">{!q ? '暂未获取' : q.is_unlimited || q.total === -1 ? '不限次数' : `剩余 ${q.remaining} / ${q.total} 次`}</p>
            {data.quotas.legacy?.[type].period === 'monthly' && <p>按原月周期恢复</p>}
            {data.quotas.legacy?.[type].period === 'daily' && <p>按原日周期恢复</p>}
          </div>;
        })}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
          <h2>原会员权益</h2>
          <p className="mt-3">{data.membership.active ? '有效至 ' + data.membership.membership?.current_period_end?.slice(0, 10) : '暂无有效会员'}</p>
          {data.membership.video_access && <Link href="/videos" className="underline">观看会员课程</Link>}
        </div>
      </section>
      <h2 className="mb-3 mt-9 font-serif text-xl">近期订单</h2>
      <p className="mb-4 text-sm leading-6">已扣款但状态未更新时，请稍后刷新，勿重复付款。需要帮助或申请退款时请提供订单号，<Link className="underline" href="/contact">联系我们</Link>。</p>
      {data.orders === null ? <p>订单暂时无法加载，请刷新重试。</p> : !data.orders.length ? <p>还没有订单。</p> :
        data.orders.map(order => <div key={order.id} className="flex flex-wrap justify-between gap-2 border-t border-[var(--color-border)] py-4 text-sm">
          <span>{order.created_at.slice(0, 10)} · {order.out_trade_no}</span>
          <span>¥{(order.amount_cents / 100).toFixed(2)} · {statuses[order.status] || '确认中'}</span>
        </div>)}
    </>}
  </main>;
}
