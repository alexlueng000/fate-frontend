import type { ProductDetail } from '@/app/lib/api';
import styles from './commerce.module.css';

export function formatPrice(cents: number) {
  return '¥' + (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2);
}

export function PlanList({ products, currentId, payingCode, onBuy, topup = false }: {
  products: ProductDetail[];
  currentId?: number;
  payingCode: string | null;
  onBuy: (product: ProductDetail) => void;
  topup?: boolean;
}) {
  if (!products.length) return <p className={styles.notice}>暂无可购买的{topup ? '叠加包' : '套餐'}。</p>;
  return <div className={styles.grid}>
    {products.map(product => {
      const amount = (kind: 'chat' | 'liuyao_chat') =>
        (kind === 'chat' ? product.bazi_quota : product.liuyao_quota) ||
        product.grants.find(grant => grant.quota_type === kind)?.amount || 0;
      const current = !topup && currentId === product.id;
      const verb = current ? '续费' : currentId && !topup ? '切换为' : '购买';
      return <article key={product.code} className={styles.plan} data-current={current}>
        <header><h3>{product.name}</h3>{current && <span>当前套餐</span>}</header>
        <p className={styles.price}>{formatPrice(product.price_cents)}
          {!topup && <small> / {product.period === 'yearly' ? 365 : 30} 天</small>}
        </p>
        {product.description && <p className={styles.description}>{product.description}</p>}
        <dl className={styles.grants}>
          {(['chat', 'liuyao_chat'] as const).map(kind => {
            const count = amount(kind);
            return <div key={kind}><dt>{kind === 'chat' ? '八字对话' : '六爻解卦'}</dt>
              <dd>{count === -1 ? '不限次数' : count === 0 ? '不含' : count + ' 次'}</dd>
            </div>;
          })}
        </dl>
        <button type="button" disabled={payingCode !== null} onClick={() => onBuy(product)}>
          {payingCode === product.code ? '正在创建订单…' : verb + product.name}
        </button>
      </article>;
    })}
  </div>;
}
