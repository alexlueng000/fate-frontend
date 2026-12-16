'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Footer from '@/app/components/Footer';
import { PlanList } from '@/app/components/PlanList';
import { usePlanCheckout } from '@/app/components/PlanCheckout';
import styles from '@/app/components/commerce.module.css';
import { getMembershipPlans, type ProductDetail } from '@/app/lib/api';
import { withPackageDisplay } from '@/app/lib/product-display';
import { trackEvent } from '@/app/lib/analytics/track';

export default function PricingPage() {
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { buy, payingCode, dialog } = usePlanCheckout('/pricing', products);

  useEffect(() => { trackEvent('pricing_view', { payload: { entry: 'pricing' } }); }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getMembershipPlans()
      .then(data => { if (active) setProducts(data.map(withPackageDisplay)); })
      .catch(() => { if (active) setError('套餐加载失败，请稍后重试。'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  return <>
    <div className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.cover}>
          <div><h1>选择解读套餐</h1><p>八字对话与六爻解卦分别计次。</p></div>
          <Link href="/membership">我的套餐与额度 →</Link>
        </header>
        <h2>套餐对比</h2>
        {loading ? <p role="status">正在读取套餐…</p> : error ?
          <div className={styles.notice} role="alert">{error} <button onClick={() => setAttempt(n => n + 1)}>重新加载</button></div>
          : <PlanList products={products} onBuy={buy} payingCode={payingCode} />}
        <p className={styles.notice}>只需要补充次数？ <Link href="/membership#topups">查看叠加包 →</Link></p>
        <section className={styles.faq}>
          <h2>常见问题</h2>
          <details><summary>购买后在哪里查看额度？</summary><p>支付成功后，进入<Link href="/membership">套餐与额度</Link>查看剩余次数和到期日。</p></details>
          <details><summary>续费或切换套餐后，有效期如何计算？</summary><p>当前套餐仍有效时，购买时长从原到期日顺延。切换套餐会更新当前档位。</p></details>
          <details><summary>微信已扣款，页面还在等待怎么办？</summary><p>请在支付窗口查询订单状态，也可以刷新套餐与额度页面。请勿重复付款。</p></details>
        </section>
      </div>
      {dialog}
    </div>
    <Footer />
  </>;
}
