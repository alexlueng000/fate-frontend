'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getMembershipPlans, getTopupPackages, getMyMembership, getMyQuotas,
  type ProductDetail, type MembershipMe, type MyQuotas } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import { useHydrated } from '@/app/lib/useHydrated';
import { withPackageDisplay } from '@/app/lib/product-display';
import { PlanList } from '@/app/components/PlanList';
import { usePlanCheckout } from '@/app/components/PlanCheckout';
import styles from '@/app/components/commerce.module.css';

function expiry(value: string) {
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return date.toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' });
}

function quotaText(quota?: MyQuotas['chat']) {
  if (!quota) return '暂未获取';
  if (quota.is_unlimited || quota.total === -1) return '不限次数';
  return quota.remaining + ' / ' + quota.total + ' 次';
}

export default function MembershipPage() {
  const [membership, setMembership] = useState<MembershipMe | null>(null);
  const [quotas, setQuotas] = useState<MyQuotas | null>(null);
  const [plans, setPlans] = useState<ProductDetail[]>([]);
  const [topups, setTopups] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const signedIn = useHydrated() && Boolean(getAuthToken());
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++revision.current;
    setLoading(true);
    setError('');
    const authenticated = Boolean(getAuthToken());
    const [plans, packs, member, usage] = await Promise.allSettled([
      getMembershipPlans(), getTopupPackages(),
      authenticated ? getMyMembership() : Promise.resolve(null),
      authenticated ? getMyQuotas() : Promise.resolve(null),
    ]);
    if (request !== revision.current) return false;
    setPlans(plans.status === 'fulfilled' ? plans.value.map(withPackageDisplay) : []);
    setTopups(packs.status === 'fulfilled' ? packs.value : []);
    setMembership(member.status === 'fulfilled' ? member.value : null);
    setQuotas(usage.status === 'fulfilled' ? usage.value : null);
    setLoading(false);
    const ok = [plans, packs, member, usage].every(result => result.status === 'fulfilled');
    if (!ok) setError('部分套餐或额度暂时无法读取，请刷新重试。');
    return ok;
  }, []);
  useEffect(() => {
    void refresh();
    return () => { revision.current++; };
  }, [refresh]);

  const { buy, payingCode, dialog } = usePlanCheckout('/membership', [...plans, ...topups], refresh);
  const currentId = membership?.active ? membership.membership?.product_id : undefined;
  const current = plans.find(plan => plan.id === currentId);
  const end = membership?.membership?.current_period_end;

  return <div className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.cover}>
        <div><h1>套餐与额度</h1><p>查看可用次数、续费或单独补充额度。</p></div>
        <button type="button" onClick={refresh} disabled={loading}><RefreshCw size={16} aria-hidden />{loading ? '刷新中…' : '刷新额度'}</button>
      </header>
      {error && <p role="alert" className={styles.notice}>{error}</p>}
      {signedIn ? <dl className={styles.balances} aria-live="polite">
        <div><dt>当前套餐</dt>
          <dd>{!membership ? loading ? '读取中…' : '暂未获取' : membership.active ? current?.name || '已生效' : membership.membership ? '已到期' : '未购买'}</dd>
          {end && <small>到期日 {expiry(end)}</small>}
        </div>
        <div><dt>八字对话剩余</dt><dd>{quotaText(quotas?.chat)}</dd></div>
        <div><dt>六爻解卦剩余</dt><dd>{quotaText(quotas?.liuyao_chat)}</dd></div>
      </dl> : <p className={styles.notice}><Link href="/login?redirect=/membership">登录后查看个人额度 →</Link></p>}
      <section>
        <h2>解读套餐</h2>
        {loading ? <p role="status">正在读取套餐…</p> :
          <PlanList products={plans} currentId={currentId} onBuy={buy} payingCode={payingCode} />}
        {membership?.active && <p className={styles.notice}>续费从原到期日顺延。切换套餐会更新当前档位，并顺延有效期。</p>}
      </section>
      <section id="topups" className="scroll-mt-20">
        <h2>次数叠加包</h2>
        {loading ? <p>正在读取叠加包…</p> : <PlanList products={topups} onBuy={buy} payingCode={payingCode} topup />}
      </section>
    </div>
    {dialog}
  </div>;
}
