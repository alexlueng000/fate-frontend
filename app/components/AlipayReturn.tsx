'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, authHeaders, getJSON, getOrder } from '@/app/lib/api';

type Binding = { order_id: number; conversation_id: number };

// The return URL is only a hint. Verify both the owned order and its entitlement.
export default function AlipayReturn({ cid }: { cid: number }) {
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const orderId = Number(
      new URLSearchParams(window.location.search).get('ali_order'),
    );
    if (!Number.isSafeInteger(orderId) || orderId <= 0) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    setMessage('正在核对支付宝订单，请勿重复付款。');
    async function check() {
      try {
        const order = await getOrder(orderId);
        if (!active) return;
        if (order.status === 'PAID') {
          const data = await getJSON<{ passes: Binding[]; reports: Binding[] }>(
            api('/consultations/' + cid),
            { headers: authHeaders() },
          );
          if (!active) return;
          const matches = (item: Binding) =>
            item.order_id === orderId && item.conversation_id === cid;
          const report = data.reports?.some(matches);
          if (report || data.passes?.some(matches)) {
            window.location.replace(
              '/reading/' + cid + (report ? '?report=' + orderId : ''),
            );
            return;
          }
        } else if (order.status !== 'CREATED') {
          setMessage('订单已关闭或发生退款，请在我的权益查看状态。');
          return;
        }
      } catch {
        if (!active) return;
      }
      if (++attempts < 12) timer = setTimeout(check, 2500);
      else setMessage('暂时无法确认付款，请先核对订单，勿重复付款。');
    }
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cid, retry]);
  if (!message) return null;
  return (
    <div role="status" className="my-4 border p-4 text-sm leading-7">
      <p>{message}</p>
      <button
        className="underline min-h-11"
        onClick={() => setRetry((n) => n + 1)}
      >
        重新查单
      </button>
      <Link href="/membership" className="ml-5 underline">
        我的权益
      </Link>
    </div>
  );
}
