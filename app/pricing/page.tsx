'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import PaymentDialog from '@/app/components/PaymentDialog';
import PaymentErrorDialog from '@/app/components/PaymentErrorDialog';
import { startWeChatCheckout, useWeChatPaymentReturn, type WeChatCheckout } from '@/app/lib/wechat-payment';

import { withPackageDisplay } from '@/app/lib/product-display';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import styles from './Plans.module.css';
import Footer from '@/app/components/Footer';
import {
  getMembershipPlans,
  getOrder,
  type ProductDetail,
} from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import { trackEvent } from '@/app/lib/analytics/track';

function formatPrice(cents: number) {
  return `¥${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function productGrant(product: ProductDetail, quotaType: 'chat' | 'liuyao_chat') {
  if (quotaType === 'chat' && product.bazi_quota) return product.bazi_quota;
  if (quotaType === 'liuyao_chat' && product.liuyao_quota) return product.liuyao_quota;
  return product.grants.find((grant) => grant.quota_type === quotaType)?.amount ?? 0;
}

export default function PricingPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingCode, setPayingCode] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<WeChatCheckout | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  useWeChatPaymentReturn(setCheckout, setPaymentError);

  const checkoutProduct = useMemo(
    () => products.find((product) => product.id === checkout?.order.product_id) ?? null,
    [checkout, products],
  );

  useEffect(() => {
    trackEvent('pricing_view', {
      payload: { entry: 'pricing' },
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    getMembershipPlans()
      .then((data) => {
        if (!cancelled) setProducts(data.slice(0, 2).map(withPackageDisplay));
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError((reason as Error).message || localizedText('ui_3238f4b90419aa'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function renderQr() {
      if (!checkout?.code_url) {
        setQrDataUrl(null);
        return;
      }
      const dataUrl = await QRCode.toDataURL(checkout.code_url, {
        margin: 2,
        width: 240,
        color: { dark: '#2A2522', light: '#FFFFFF' },
      });
      if (!cancelled) setQrDataUrl(dataUrl);
    }
    void renderQr();
    return () => {
      cancelled = true;
    };
  }, [checkout]);

  useEffect(() => {
    if (!checkout || checkout.order.status === 'PAID') return undefined;
    const timer = window.setInterval(async () => {
      try {
        const order = await getOrder(checkout.order.id);
        if (order.status === 'PAID') {
          window.clearInterval(timer);
          setPaymentComplete(true);
          trackEvent('payment_success', {
            payload: { order_id: order.id, product_id: order.product_id, amount_cents: order.amount_cents },
          });
        }
      } catch (reason: unknown) {
        setError((reason as Error).message || localizedText('ui_f1574be4082fcd'));
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [checkout]);

  async function buy(product: ProductDetail) {
    trackEvent('order_create_click', {
      payload: { product_id: product.id, product_code: product.code, amount_cents: product.price_cents },
    });
    if (!getAuthToken()) {
      router.push(`/login?redirect=${encodeURIComponent('/pricing')}`);
      return;
    }
    setPaymentError(null);
    setPayingCode(product.code);
    setError(null);
    setPaymentComplete(false);
    try {
      const result = await startWeChatCheckout(product.code);
      setCheckout(result);
    } catch (reason: unknown) {
      setPaymentError((reason as Error).message || localizedText('ui_7902df663f83d2'));
    } finally {
      setPayingCode(null);
    }
  }

  function closeCheckout() {
    setCheckout(null);
    setQrDataUrl(null);
    setPaymentComplete(false);
  }




  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <header className={styles.hero}>
          <h1>{localizedText('plans_title')}</h1>
          <p>{localizedText('plans_hint')}</p>
        </header>
        {error && <p role="alert" className={styles.error}>{displayLabel(error)}</p>}
        {loading ? <p role="status">{localizedText('ui_54c6051ecc5107')}</p> :
          !error && !products.length && <p role="status">{localizedText('plans_empty')}</p>}
        <div className={styles.options}>
          {products.map(product => (
            <article key={product.code} className={styles.plan}>
              <h2>{displayLabel(product.name)}</h2>
              <p className={styles.price}>{formatPrice(product.price_cents)}
                <small>{product.period === 'yearly' ? localizedText('plans_year') : localizedText('ui_9d3815c744eb1a')}</small>
              </p>
              <dl>
                {(['chat','liuyao_chat'] as const).map(type =>
                  <div key={type}>
                    <dt>{localizedText(type === 'chat' ? 'plans_bazi' : 'plans_liuyao')}</dt>
                    <dd>{productGrant(product, type)} {localizedText('ui_172fb7e67b9b09')}</dd>
                  </div>)}
              </dl>
              {product.description && <p className={styles.description}>{displayLabel(product.description)}</p>}
              <UiButton variant="plain" type="button" onClick={() => void buy(product)}
                disabled={!!payingCode} aria-label={localizedFormat('ui_c483d3a63e11a6',{value0:product.name})}>
                {localizedText(payingCode === product.code ? 'ui_c4f6315badfc83' : 'ui_3adfd6d5788892')}
              </UiButton>
            </article>
          ))}
        </div>
        <section className={styles.faq}>
          <h2>{localizedText('ui_45a6d115fdfb29')}</h2>
          <dl className="grid gap-10 md:grid-cols-2 md:gap-x-12 md:gap-y-12">
            <div>
              <dt className="mb-3 font-serif text-[17px] font-medium text-[var(--color-text-primary)]">
                {localizedText('ui_fef04b8fa6c1d4')}</dt>
              <dd className="font-serif text-[15px] leading-[1.75] text-[var(--color-text-body)]">
                {localizedText('ui_ad6bff7acc89ff')}</dd>
            </div>
            <div>
              <dt className="mb-3 font-serif text-[17px] font-medium text-[var(--color-text-primary)]">
                {localizedText('ui_43eacc566ab02f')}</dt>
              <dd className="font-serif text-[15px] leading-[1.75] text-[var(--color-text-body)]">
                {localizedText('ui_aadbe722fc3d7a')}</dd>
            </div>
          </dl>
        </section>
      </div>

      {paymentError && (
        <PaymentErrorDialog message={displayLabel(paymentError)} onClose={() => setPaymentError(null)} />
      )}

      {checkout && (
        <PaymentDialog checkout={checkout} productName={displayLabel(checkoutProduct?.name ?? localizedText('ui_c1cfa1340c62d3'))}
          qrDataUrl={qrDataUrl} error={error} onClose={closeCheckout}
          onComplete={() => router.push('/dashboard')}
          success={paymentComplete ? {
            title: localizedText('ui_98595100f7f8ad'),
            description: localizedFormat('ui_5fdb8ffb4eec73', { value0: checkoutProduct?.name ?? localizedText('ui_c1cfa1340c62d3') }),
            actionLabel: localizedText('ui_715ee9dc842f34'),
          } : undefined} />
      )}
      <Footer />
    </div>
  );
}
