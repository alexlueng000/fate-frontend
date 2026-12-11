'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import PaymentDialog from '@/app/components/PaymentDialog';
import PaymentErrorDialog from '@/app/components/PaymentErrorDialog';
import { startWeChatCheckout, useWeChatPaymentReturn, type WeChatCheckout } from '@/app/lib/wechat-payment';

import Link from 'next/link';
import { withPackageDisplay } from '@/app/lib/product-display';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  PackagePlus,
  RefreshCw,
} from 'lucide-react';
import {
  ProductDetail,
  getMembershipPlans,
  getMyMembership,
  getMyQuotas,
  getOrder,
  getTopupPackages,
  type MembershipMe,
  type MyQuotas,
} from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';

function formatPrice(cents: number) {
  return `¥${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function formatDate(value?: string) {
  if (!value) return localizedText('ui_12ec1e1ee02e5f');
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

function quotaText(quota?: { remaining: number; total: number; is_unlimited: boolean }) {
  if (!quota) return localizedText('ui_c9c37a1ebaf28f');
  if (quota.is_unlimited || quota.total === -1) return localizedText('ui_8651f50cc42532');
  return `${quota.remaining} / ${quota.total}`;
}

function productGrantText(product: ProductDetail) {
  const bazi = product.bazi_quota || product.grants.find((g) => g.quota_type === 'chat')?.amount || 0;
  const liuyao = product.liuyao_quota || product.grants.find((g) => g.quota_type === 'liuyao_chat')?.amount || 0;
  return { bazi, liuyao };
}

type PaymentResult = {
  productName: string;
  orderNo: string;
  amountCents: number;
  synced: boolean;
};

export default function MembershipPage() {
  const [membership, setMembership] = useState<MembershipMe | null>(null);
  const [quotas, setQuotas] = useState<MyQuotas | null>(null);
  const [plans, setPlans] = useState<ProductDetail[]>([]);
  const [topups, setTopups] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingCode, setPayingCode] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<WeChatCheckout | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  useWeChatPaymentReturn(setCheckout, setPaymentError);

  const [isAuthed, setIsAuthed] = useState(false);
  useEffect(() => { setIsAuthed(Boolean(getAuthToken())); }, []);
  const checkoutProduct = useMemo(() => {
    if (!checkout) return null;
    return [...plans, ...topups].find((product) => product.id === checkout.order.product_id) ?? null;
  }, [checkout, plans, topups]);
  const currentPlan = useMemo(
    () => plans.find((plan) => plan.id === membership?.membership?.product_id) ?? null,
    [membership, plans],
  );

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [planData, topupData] = await Promise.all([
        getMembershipPlans(),
        getTopupPackages(),
      ]);
      setPlans(planData.map(withPackageDisplay));
      setTopups(topupData);

      if (getAuthToken()) {
        const [membershipData, quotaData] = await Promise.all([
          getMyMembership(),
          getMyQuotas(),
        ]);
        setMembership(membershipData);
        setQuotas(quotaData);
      }
      return true;
    } catch (e) {
      setError((e as Error).message || localizedText('ui_d1d044826a45ef'));
      return false;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function renderQr() {
      if (!checkout?.code_url) {
        setQrDataUrl(null);
        return;
      }
      const url = await QRCode.toDataURL(checkout.code_url, {
        margin: 2,
        width: 240,
        color: {
          dark: '#2A2522',
          light: '#FFFFFF',
        },
      });
      if (!cancelled) setQrDataUrl(url);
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
          const synced = await refresh();
          setMessage(null);
          setPaymentResult({
            productName: checkoutProduct?.name ?? localizedText('ui_21d8fbf2bbd5bb'),
            orderNo: order.out_trade_no,
            amountCents: order.amount_cents,
            synced,
          });
        }
      } catch (e) {
        setError((e as Error).message || localizedText('ui_f1574be4082fcd'));
      }
    }, 2500);

    return () => window.clearInterval(timer);
  }, [checkout, checkoutProduct]);

  async function buy(productCode: string) {
    if (!getAuthToken()) {
      window.location.href = `/login?redirect=${encodeURIComponent('/membership')}`;
      return;
    }
    setPaymentError(null);
    setPayingCode(productCode);
    setCheckout(null);
    setQrDataUrl(null);
    setPaymentResult(null);
    setError(null);
    setMessage(null);
    try {
      const result = await startWeChatCheckout(productCode);
      setCheckout(result);
    } catch (e) {
      setPaymentError((e as Error).message || localizedText('ui_7902df663f83d2'));
    } finally {
      setPayingCode(null);
    }
  }



  function closeCheckout() {
    setCheckout(null);
    setQrDataUrl(null);
    setPaymentResult(null);
  }


  return (
    <main className="min-h-screen bg-[var(--color-bg)] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-5 border-b border-[var(--color-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-[13px] font-medium uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Packages
            </p>
            <h1 className="font-serif text-[1.75rem] font-medium leading-tight text-[var(--color-text-primary)]">
              {localizedText('ui_36322ef47c0524')}</h1>
            <p className="mt-3 max-w-[62ch] text-[16px] leading-7 text-[var(--color-text-secondary)]">
              {localizedText('ui_27907b6015a897')}</p>
          </div>
          <UiButton variant="plain"
            type="button"
            onClick={() => void refresh()}
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-[var(--color-border-strong)] px-4 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-hover)]"
            style={{ borderRadius: 'var(--radius-md)' }}
          >
            <RefreshCw size={16} />
            {localizedText('ui_aee88743413144')}</UiButton>
        </header>

        {error && (
          <p className="mb-5 border border-[rgba(181,68,52,0.24)] bg-[var(--color-bg-card)] px-4 py-3 text-[14px] leading-6 text-[var(--color-primary)]">
            {displayLabel(error)}
          </p>
        )}
        {message && (
          <p className="mb-5 border border-[var(--color-border)] bg-[var(--color-bg-card)] px-4 py-3 text-[14px] leading-6 text-[var(--color-text-primary)]">
            {displayLabel(message)}
          </p>
        )}

        <section className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4">
            <p className="mb-2 text-[13px] text-[var(--color-text-muted)]">{localizedText('ui_a20045960db191')}</p>
            <p className="font-serif text-xl text-[var(--color-text-primary)]">
              {displayLabel(membership?.active ? localizedFormat('ui_ad3e53803ca45d', { value0: currentPlan ? ` · ${currentPlan.name}` : '' }) : membership?.membership ? localizedText('ui_b9d8853e0ce7e6') : localizedText('ui_12ec1e1ee02e5f'))}
            </p>
            <p className="mt-2 text-[13px] text-[var(--color-text-secondary)]">
              {localizedText('ui_cd41276bc80fc7')}{displayLabel(formatDate(membership?.membership?.current_period_end))}
            </p>
          </div>
          <div className="border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4">
            <p className="mb-2 text-[13px] text-[var(--color-text-muted)]">{localizedText('ui_716420630031ff')}</p>
            <p className="font-serif text-xl text-[var(--color-text-primary)]">{displayLabel(quotaText(quotas?.chat))}</p>
            <p className="mt-2 text-[13px] text-[var(--color-text-secondary)]">{localizedText('ui_82a19372ffc01a')}</p>
          </div>
          <div className="border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4">
            <p className="mb-2 text-[13px] text-[var(--color-text-muted)]">{localizedText('ui_8a2545a6ddd91c')}</p>
            <p className="font-serif text-xl text-[var(--color-text-primary)]">{displayLabel(quotaText(quotas?.liuyao_chat))}</p>
            <p className="mt-2 text-[13px] text-[var(--color-text-secondary)]">{localizedText('ui_e1610587c55fe6')}</p>
          </div>
        </section>

        {!isAuthed && (
          <div className="mb-8 border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
            <p className="text-[15px] leading-7 text-[var(--color-text-body)]">
              {localizedText('ui_b7770e3a1e55e7')}</p>
            <Link
              href="/login?redirect=/membership"
              className="mt-4 inline-flex min-h-11 items-center bg-[var(--color-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)]"
              style={{ borderRadius: 'var(--radius-md)' }}
            >
              {localizedText('ui_1e2df9c3075ae9')}</Link>
          </div>
        )}

        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2">
            <Crown size={20} className="text-[var(--color-primary)]" />
            <h2 className="font-serif text-xl font-medium text-[var(--color-text-primary)]">{localizedText('ui_c1cfa1340c62d3')}</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {loading && <div className="h-44 animate-pulse bg-[var(--color-bg-card)]" />}
            {plans.map((plan) => {
              const grant = productGrantText(plan);
              return (
                <article key={plan.code} className="border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[var(--color-text-primary)]">{displayLabel(plan.name)}</h3>
                      <p className="mt-2 text-[14px] leading-6 text-[var(--color-text-secondary)]">{displayLabel(plan.description)}</p>
                    </div>
                    <p className="font-serif text-2xl text-[var(--color-text-primary)]">{displayLabel(formatPrice(plan.price_cents))}</p>
                  </div>
                  <ul className="mb-5 space-y-2 text-[14px] text-[var(--color-text-body)]">
                    <li className="flex gap-2"><Check size={16} className="mt-0.5 text-[var(--color-primary)]" />{grant.bazi} {localizedText('ui_c866ecde8e9c1e')}</li>
                    <li className="flex gap-2"><Check size={16} className="mt-0.5 text-[var(--color-primary)]" />{grant.liuyao} {localizedText('ui_19e35f86905bb1')}</li>
                    <li className="flex gap-2"><Check size={16} className="mt-0.5 text-[var(--color-primary)]" />{localizedText('ui_e4b4d663ae1d71')}</li>
                  </ul>
                  <UiButton variant="primary"
                    type="button"
                    onClick={() => void buy(plan.code)}
                    disabled={payingCode === plan.code}
                    className="inline-flex min-h-11 w-full items-center justify-center bg-[var(--color-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
                    style={{ borderRadius: 'var(--radius-md)' }}
                  >
                    {displayLabel(payingCode === plan.code
                      ? localizedText('ui_42694f5574c062')
                      : currentPlan?.id === plan.id
                        ? localizedFormat('ui_0a47415084f641', { value0: plan.name })
                        : membership?.active
                          ? localizedFormat('ui_f22e804d9f628b', { value0: plan.name })
                          : localizedFormat('ui_c483d3a63e11a6', { value0: plan.name }))}
                  </UiButton>
                </article>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center gap-2">
            <PackagePlus size={20} className="text-[var(--color-primary)]" />
            <h2 className="font-serif text-xl font-medium text-[var(--color-text-primary)]">{localizedText('ui_a4a2b0ea9a1f47')}</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {topups.map((product) => {
              const grant = productGrantText(product);
              return (
                <article key={product.code} className="border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[var(--color-text-primary)]">{displayLabel(product.name)}</h3>
                      <p className="mt-2 text-[14px] leading-6 text-[var(--color-text-secondary)]">{displayLabel(product.description)}</p>
                    </div>
                    <p className="font-serif text-xl text-[var(--color-text-primary)]">{displayLabel(formatPrice(product.price_cents))}</p>
                  </div>
                  <ul className="mb-5 space-y-2 text-[14px] text-[var(--color-text-body)]">
                    <li className="flex gap-2"><Check size={16} className="mt-0.5 text-[var(--color-primary)]" />{localizedText('ui_f1bd50907a3a5b')}{grant.bazi} {localizedText('ui_f81526efce1907')}</li>
                    <li className="flex gap-2"><Check size={16} className="mt-0.5 text-[var(--color-primary)]" />{localizedText('ui_fa759d9f470613')}{grant.liuyao} {localizedText('ui_f81526efce1907')}</li>
                  </ul>
                  <UiButton variant="plain"
                    type="button"
                    onClick={() => void buy(product.code)}
                    disabled={payingCode === product.code}
                    className="inline-flex min-h-11 w-full items-center justify-center border border-[var(--color-border-strong)] px-5 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-hover)] disabled:opacity-50"
                    style={{ borderRadius: 'var(--radius-md)' }}
                  >
                    {displayLabel(payingCode === product.code ? localizedText('ui_42694f5574c062') : localizedText('ui_db0b88ad874089'))}
                  </UiButton>
                </article>
              );
            })}
          </div>
        </section>

      </div>

      {paymentError && (
        <PaymentErrorDialog message={displayLabel(paymentError)} onClose={() => setPaymentError(null)} />
      )}

      {checkout && (
        <PaymentDialog checkout={checkout} productName={displayLabel(checkoutProduct?.name ?? localizedText('ui_abbb69e7045b96'))}
          qrDataUrl={qrDataUrl} error={error} onClose={closeCheckout} onComplete={closeCheckout}
          success={paymentResult ? {
            title: paymentResult.synced ? localizedText('ui_67d2ca9a19740d') : localizedText('ui_96b009d3e3cd9b'),
            description: paymentResult.synced
              ? localizedFormat('ui_7ac73dc84beb58', { value0: paymentResult.productName })
              : localizedText('ui_4ecf97129324a2'),
            actionLabel: localizedText('ui_c0b3fbff51ccc4'),
          } : undefined} />
      )}
    </main>
  );
}
