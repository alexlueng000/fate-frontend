'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getOrder, type Order } from '@/app/lib/api';
import type { WeChatCheckout } from '@/app/lib/wechat-payment';

const terminal: Record<string, string> = {
  CANCELED: '订单已取消', CANCELLED: '订单已取消', CLOSED: '订单已关闭',
  REFUNDING: '退款处理中', REFUNDED: '订单已退款', PARTIALLY_REFUNDED: '订单已部分退款',
};

export function useCheckoutStatus(checkout: WeChatCheckout, onOrderChange: (order: Order) => void) {
  const { order } = checkout;
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [qrAttempt, setQrAttempt] = useState(0);
  const [error, setError] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [checking, setChecking] = useState(false);
  const pending = order.status === 'CREATED';
  const inFlight = useRef(false);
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

  // Manual checks share the in-flight request guard and never create another order.
  const check = useCallback(async (manual = false) => {
    if (!pending || !active.current || inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    try {
      const latest = await getOrder(order.id);
      if (!active.current) return;
      if (latest.id !== order.id || !latest.status) throw new Error('订单状态无效');
      setError('');
      if (latest.status !== order.status) onOrderChange(latest);
      else if (manual) setAwaitingConfirmation(true);
    } catch {
      if (active.current) setError('暂时无法确认订单状态。若已扣款，请勿重复付款。');
    } finally {
      inFlight.current = false;
      if (active.current) setChecking(false);
    }
  }, [order.id, order.status, pending, onOrderChange]);

  useEffect(() => {
    if (!pending) return;
    let cancelled = false;
    let attempts = 0;
    let timer = window.setTimeout(poll, 1000);
    async function poll() {
      await check();
      if (cancelled) return;
      if (++attempts < 120) timer = window.setTimeout(poll, 2500);
      else setError('订单尚未确认，可手动查询支付结果或查看「我的权益」。请勿重复付款。');
    }
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [pending, check]);

  return {
    qrDataUrl: qr,
    qrError: !checkout.pay_params && (!checkout.code_url || qrError),
    retryQr: checkout.code_url ? () => setQrAttempt(n => n + 1) : undefined,
    onCheck: () => check(true),
    awaitingConfirmation,
    checking,
    error,
    closedMessage: !pending && order.status !== 'PAID'
      ? terminal[order.status] || '订单状态已更新，请查看「我的权益」' : undefined,
  };
}
