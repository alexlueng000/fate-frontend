'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput, Modal as UiModal, Select as UiSelect, Textarea as UiTextarea } from '@/app/components/ui';


import Link from 'next/link';
import { packageText } from '@/app/lib/product-display';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  AdminOrderItem,
  createAdminRefund,
  getAdminOrders,
  syncAdminRefund,
} from '@/app/lib/api';

const ORDER_STATUS: Record<string, { label: string; className: string }> = {
  CREATED: { label: localizedText('ui_25f4ba580022ca'), className: 'bg-slate-100 text-slate-700' },
  PAID: { label: localizedText('ui_0a52f8af1bdaf4'), className: 'bg-emerald-50 text-emerald-700' },
  REFUNDING: { label: localizedText('ui_682c865a659620'), className: 'bg-amber-50 text-amber-700' },
  REFUNDED: { label: localizedText('ui_9696e9a6176b58'), className: 'bg-blue-50 text-blue-700' },
  CANCELED: { label: localizedText('ui_a37778f17c5f3e'), className: 'bg-slate-100 text-slate-500' },
};

const REFUND_STATUS: Record<string, { label: string; className: string }> = {
  CREATED: { label: localizedText('ui_bb6b135bd5c1fe'), className: 'text-slate-600' },
  PROCESSING: { label: localizedText('ui_4cb1646c9ce737'), className: 'text-amber-700' },
  SUCCESS: { label: localizedText('ui_1e58b0b7106132'), className: 'text-emerald-700' },
  CLOSED: { label: localizedText('ui_f33ab5478b70fa'), className: 'text-slate-600' },
  ABNORMAL: { label: localizedText('ui_dc97819e45b9f9'), className: 'text-red-700' },
  FAILED: { label: localizedText('ui_1440c7e23865d3'), className: 'text-red-700' },
};

function formatMoney(cents: number) {
  return `¥${(cents / 100).toFixed(2)}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [refundStatus, setRefundStatus] = useState('');
  const [refundOrder, setRefundOrder] = useState<AdminOrderItem | null>(null);
  const [reason, setReason] = useState('用户申请退款');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('me');
      const me = raw ? JSON.parse(raw) : null;
      if (!me?.is_admin) router.push('/login?redirect=/admin/orders');
    } catch {
      router.push('/login?redirect=/admin/orders');
    }
  }, [router]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminOrders({
        page,
        pageSize,
        orderStatus,
        refundStatus,
        search,
      });
      setOrders(data.items);
      setTotal(data.total);
    } catch (err) {
      setError((err as Error).message || localizedText('ui_441e6c06dda570'));
    } finally {
      setLoading(false);
    }
  }, [page, orderStatus, refundStatus, search]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  async function submitRefund() {
    if (!refundOrder || !reason.trim()) return;
    setActionId(refundOrder.id);
    setError(null);
    setMessage(null);
    try {
      const refund = await createAdminRefund(refundOrder.id, reason.trim());
      setMessage(localizedFormat('ui_c6ad0c31c06bbb', { value0: refund.out_refund_no, value1: refund.status }));
      setRefundOrder(null);
      await loadOrders();
    } catch (err) {
      setError((err as Error).message || localizedText('ui_899321f6728508'));
    } finally {
      setActionId(null);
    }
  }

  async function syncRefund(order: AdminOrderItem) {
    if (!order.refund) return;
    setActionId(order.id);
    setError(null);
    setMessage(null);
    try {
      const refund = await syncAdminRefund(order.refund.id);
      setMessage(localizedFormat('ui_2edd4835b3273f', { value0: refund.status }));
      await loadOrders();
    } catch (err) {
      setError((err as Error).message || localizedText('ui_233b70fbfef782'));
    } finally {
      setActionId(null);
    }
  }

  return (
    <main className="min-h-screen px-4 pb-12 pt-20">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          {localizedText('ui_cc11b6991e2855')}</Link>

        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{localizedText('ui_4e24b71b043d15')}</h1>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">{localizedText('ui_2428420e407fe2')}{total} {localizedText('ui_46d2f2c5033e34')}</p>
          </div>
          <UiButton variant="plain"
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {localizedText('ui_aee88743413144')}</UiButton>
        </div>

        {(error || message) && (
          <div className={`mb-5 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {displayLabel(error || message)}
          </div>
        )}

        <section className="card mb-6 p-4">
          <div className="grid gap-3 md:grid-cols-[minmax(240px,1fr)_180px_180px_auto]">
            <form
              className="relative"
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setSearch(searchInput.trim());
              }}
            >
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <UiInput
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={localizedText('ui_a7c856335860ef')}
                className="min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] pl-10 pr-3 text-sm outline-none focus:border-[var(--color-primary)]"
              />
            </form>
            <UiSelect
              value={orderStatus}
              onChange={(event) => { setOrderStatus(event.target.value); setPage(1); }}
              className="min-h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 text-sm"
            >
              <option value="">{localizedText('ui_a283d9166be0e3')}</option>
              {Object.entries(ORDER_STATUS).map(([value, item]) => <option key={value} value={value}>{displayLabel(item.label)}</option>)}
            </UiSelect>
            <UiSelect
              value={refundStatus}
              onChange={(event) => { setRefundStatus(event.target.value); setPage(1); }}
              className="min-h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 text-sm"
            >
              <option value="">{localizedText('ui_1fe8d683e2068b')}</option>
              {Object.entries(REFUND_STATUS).map(([value, item]) => <option key={value} value={value}>{displayLabel(item.label)}</option>)}
            </UiSelect>
            <UiButton variant="plain"
              type="button"
              onClick={() => { setSearchInput(''); setSearch(''); setOrderStatus(''); setRefundStatus(''); setPage(1); }}
              className="min-h-11 rounded-lg border border-[var(--color-border)] px-4 text-sm"
            >
              {localizedText('ui_cb5d682bac3d1a')}</UiButton>
          </div>
        </section>

        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-[var(--color-bg-elevated)] text-xs text-[var(--color-text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_3d5436ea23d2e9')}</th>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_0d0e1a86b3aa78')}</th>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_3823eddc5447a2')}</th>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_6320b4a8722a85')}</th>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_f1c91e1d205cda')}</th>
                  <th className="px-4 py-3 font-medium">{localizedText('ui_736202087640f7')}</th>
                  <th className="px-4 py-3 text-right font-medium">{localizedText('ui_ed31fbb483ee1b')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {orders.map((order) => {
                  const orderState = ORDER_STATUS[order.status] ?? { label: order.status, className: 'bg-slate-100 text-slate-700' };
                  const refundState = order.refund ? REFUND_STATUS[order.refund.status] : null;
                  return (
                    <tr key={order.id} className="align-top hover:bg-[var(--color-bg-hover)]">
                      <td className="px-4 py-4">
                        <p className="font-medium text-[var(--color-text-primary)]">#{order.id}</p>
                        <p className="mt-1 max-w-48 break-all text-xs text-[var(--color-text-muted)]">{displayLabel(order.out_trade_no)}</p>
                        <p className="mt-1 text-xs text-[var(--color-text-hint)]">{displayLabel(formatDate(order.created_at))}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p>{order.user_nickname || order.user_email || localizedFormat('ui_6851dbd7618931', { value0: order.user_id })}</p>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{order.user_email || order.user_phone || '—'}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p>{displayLabel(order.product_kind === 'subscription' ? packageText(order.product_name) : order.product_name)}</p>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{displayLabel(order.product_code)}</p>
                        <p className="mt-2 font-semibold">{displayLabel(formatMoney(order.amount_cents))}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${orderState.className}`}>{displayLabel(orderState.label)}</span>
                        <p className="mt-2 text-xs text-[var(--color-text-muted)]">{displayLabel(order.payment_channel || '—')}</p>
                      </td>
                      <td className="px-4 py-4">
                        {order.refund && refundState ? (
                          <>
                            <p className={`font-medium ${refundState.className}`}>{displayLabel(refundState.label)}</p>
                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{displayLabel(order.refund.out_refund_no)}</p>
                            {order.refund.failure_message && <p className="mt-2 max-w-56 text-xs text-red-600">{displayLabel(order.refund.failure_message)}</p>}
                          </>
                        ) : <span className="text-[var(--color-text-hint)]">—</span>}
                      </td>
                      <td className="px-4 py-4">
                        {order.entitlement_trace === 'READY' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><CheckCircle2 className="h-4 w-4" />{localizedText('ui_8159ac176148bf')}</span>
                        ) : order.entitlement_trace === 'MISSING' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-red-700"><AlertTriangle className="h-4 w-4" />{localizedText('ui_0f97ef850d5b12')}</span>
                        ) : <span className="text-xs text-[var(--color-text-muted)]">{localizedText('ui_19bec1a273415a')}</span>}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {order.status === 'PAID' && !order.refund && (
                            <UiButton variant="plain"
                              type="button"
                              onClick={() => { setRefundOrder(order); setReason('用户申请退款'); }}
                              disabled={actionId === order.id}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-200 px-3 text-xs text-red-700 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />{localizedText('ui_3a72664b94dd8b')}</UiButton>
                          )}
                          {order.refund && !['SUCCESS', 'CLOSED'].includes(order.refund.status) && (
                            <UiButton variant="plain"
                              type="button"
                              onClick={() => void syncRefund(order)}
                              disabled={actionId === order.id}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 text-xs disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${actionId === order.id ? 'animate-spin' : ''}`} />{localizedText('ui_dcfe516d1114e1')}</UiButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!loading && orders.length === 0 && (
            <div className="py-16 text-center text-sm text-[var(--color-text-muted)]">{localizedText('ui_08e454ba19baca')}</div>
          )}
          {loading && orders.length === 0 && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--color-text-muted)]"><RefreshCw className="h-4 w-4 animate-spin" />{localizedText('ui_d04fcbda737fc0')}</div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-[var(--color-text-muted)]">{localizedText('ui_9552fe3bd366b2')}{page} / {totalPages} {localizedText('ui_85ca81cf6abd88')}</span>
          <div className="flex gap-2">
            <UiButton variant="plain" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-[var(--color-border)] px-4 py-2 disabled:opacity-40">{localizedText('ui_c9b9ae7a61444a')}</UiButton>
            <UiButton variant="plain" type="button" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-[var(--color-border)] px-4 py-2 disabled:opacity-40">{localizedText('ui_8a8542f6964852')}</UiButton>
          </div>
        </div>
      </div>

      {refundOrder && (
        <UiModal open bare onClose={() => setRefundOrder(null)} title={localizedText('ui_fd8e1455a653ef')} size="lg" dismissible={actionId !== refundOrder.id} aria-labelledby="refund-title">
          <div className="w-full max-w-lg rounded-xl bg-[var(--color-bg-card)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="refund-title" className="text-xl font-bold">{localizedText('ui_fd8e1455a653ef')}</h2>
                <p className="mt-2 text-sm text-[var(--color-text-muted)]">{localizedText('ui_81f0767decab8b')}{refundOrder.id}{localizedText('ui_de687a4e857a12')}{displayLabel(formatMoney(refundOrder.amount_cents))}</p>
              </div>
              <UiButton variant="icon" type="button" onClick={() => setRefundOrder(null)} className="rounded-lg p-2 hover:bg-[var(--color-bg-hover)]" aria-label={localizedText('ui_3fd47edce45b36')}><X className="h-5 w-5" /></UiButton>
            </div>
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {localizedText('ui_6258a9f321ffa4')}</div>
            {refundOrder.entitlement_trace === 'MISSING' && (
              <div className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{localizedText('ui_f1fd8d6734f646')}</div>
            )}
            <label className="mt-5 block text-sm font-medium" htmlFor="refund-reason">{localizedText('ui_0ae01e9c7ed540')}</label>
            <UiTextarea id="refund-reason" value={reason} maxLength={256} onChange={(event) => setReason(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-sm outline-none focus:border-[var(--color-primary)]" />
            <div className="mt-6 flex justify-end gap-3">
              <UiButton variant="plain" type="button" onClick={() => setRefundOrder(null)} className="min-h-10 rounded-lg border border-[var(--color-border)] px-4 text-sm">{localizedText('ui_2cd0f3be8738a8')}</UiButton>
              <UiButton variant="primary" type="button" onClick={() => void submitRefund()} disabled={!reason.trim() || actionId === refundOrder.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white disabled:opacity-50">
                {actionId === refundOrder.id ? <Clock3 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}{localizedText('ui_0aadb8d0447fce')}</UiButton>
            </div>
          </div>
        </UiModal>
      )}
    </main>
  );
}
