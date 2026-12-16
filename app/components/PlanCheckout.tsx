'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getOrder, type Order, type ProductDetail } from '@/app/lib/api';
import { useWeChatPaymentReturn, startWeChatCheckout, type WeChatCheckout } from '@/app/lib/wechat-payment';
import { getAuthToken } from '@/app/lib/auth';
import { trackEvent } from '@/app/lib/analytics/track';
import { useRouter } from 'next/navigation';
import PaymentDialog from './PaymentDialog';
import PaymentErrorDialog from './PaymentErrorDialog';

export function usePlanCheckout(page: '/pricing' | '/membership', products: ProductDetail[], refresh?: () => Promise<boolean>) {
  const router = useRouter();
  const [checkout, setCheckout] = useState<WeChatCheckout | null>(null);
  const [payingCode, setPayingCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  useWeChatPaymentReturn(setCheckout, setError);

  async function buy(product: ProductDetail) {
    if (lock.current || checkout) return;
    if (page === '/pricing') trackEvent('order_create_click', {
      payload: { product_id: product.id, product_code: product.code, amount_cents: product.price_cents },
    });
    if (!getAuthToken()) {
      router.push('/login?redirect=' + encodeURIComponent(page));
      return;
    }
    lock.current = true;
    setPayingCode(product.code);
    setError(null);
    try {
      setCheckout(await startWeChatCheckout(product.code));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '创建支付订单失败');
    } finally {
      lock.current = false;
      setPayingCode(null);
    }
  }

  const dialog = checkout ? <OrderDialog key={checkout.order.id} checkout={checkout}
    name={products.find(p => p.id === checkout.order.product_id)?.name ?? '套餐与额度'}
    refresh={refresh} close={() => setCheckout(null)}
    complete={() => { setCheckout(null); if (page === '/pricing') router.push('/membership'); }} />
    : error ? <PaymentErrorDialog message={error} onClose={() => setError(null)} /> : null;
  return { payingCode, buy, dialog };
}

const terminal: Record<string, string> = {
  CANCELED: '订单已取消', REFUNDING: '退款处理中', REFUNDED: '订单已退款', PARTIALLY_REFUNDED: '订单已部分退款',
};

function OrderDialog({ checkout, name, refresh, close, complete }: {
  checkout: WeChatCheckout;
  name: string;
  refresh?: () => Promise<boolean>;
  close: () => void;
  complete: () => void;
}) {
  const [order, setOrder] = useState(checkout.order);
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [qrAttempt, setQrAttempt] = useState(0);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const pending = order.status === 'CREATED';
  const inFlight = useRef(false);
  const confirmed = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    if (!pending || checkout.pay_params || !checkout.code_url) return;
    let cancelled = false;
    setQrError(false);
    const code = checkout.code_url;
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toDataURL(code, { width: 240, margin: 4 }))
      .then(url => { if (!cancelled) setQr(url); })
      .catch(() => { if (!cancelled) setQrError(true); });
    return () => { cancelled = true; };
  }, [checkout, pending, qrAttempt]);

  const check = useCallback(async () => {
    if (!pending || !active.current || inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    try {
      const latest: Order = await getOrder(order.id);
      if (!active.current) return;
      if (latest.id !== order.id) throw new Error('订单号不匹配，请重新查询');
      setOrder(latest);
      setError('');
    } catch {
      if (active.current) setError('暂时无法确认订单状态。若已扣款，请勿重复付款。');
    } finally {
      inFlight.current = false;
      if (active.current) setChecking(false);
    }
  }, [order.id, pending]);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(check, 2500);
    return () => window.clearInterval(timer);
  }, [pending, check]);

  useEffect(() => {
    if (order.status !== 'PAID' || confirmed.current) return;
    confirmed.current = true;
    if (refresh) void refresh();
    else trackEvent('payment_success', { payload: { order_id: order.id, product_id: order.product_id, amount_cents: order.amount_cents } });
  }, [order, refresh]);

  const noQr = !checkout.pay_params && (!checkout.code_url || qrError);
  return <PaymentDialog checkout={{ ...checkout, order }} productName={name} qrDataUrl={qr}
    error={error} onClose={close} onComplete={complete}
    closedMessage={!pending && order.status !== 'PAID' ? terminal[order.status] || '订单状态已更新，请查看套餐与额度' : undefined}
    qrError={noQr} retryQr={checkout.code_url ? () => setQrAttempt(n => n + 1) : undefined}
    onCheck={check} checking={checking}
    success={order.status === 'PAID' ? {
      title: '支付成功', description: '已收到「' + name + '」的付款，请查看最新额度。',
      actionLabel: '查看套餐与额度',
    } : undefined} />;
}
