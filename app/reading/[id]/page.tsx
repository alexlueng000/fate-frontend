'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import QRCode from 'qrcode';
import { api, authHeaders, getJSON, postJSON, getOrder } from '@/app/lib/api';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { historyApi } from '@/app/lib/history/api';
import { useUser } from '@/app/lib/auth';
import { usePaidReadingTurn } from '@/app/lib/chat/usePaidReadingTurn';
import { TurnRecovery } from '@/app/components/chat/TurnRecovery';
import type { Msg } from '@/app/lib/chat/types';
import Markdown from '@/app/components/Markdown';
import { MessageList } from '@/app/components/chat/MessageList';
import { InputArea } from '@/app/components/chat/InputArea';
import { ContextDrawer } from '@/app/components/consultation/primitives';
import { ReviewNotes } from '@/app/components/consultation/ReviewNotes';
import type { CareerTaskContext } from '@/app/lib/tasks/career';
import PaymentDialog from '@/app/components/PaymentDialog';
import { startWeChatCheckout, useWeChatPaymentReturn, type WeChatCheckout } from '@/app/lib/wechat-payment';

type Pass = { id: number; order_id: number; conversation_id: number | null; available: boolean; remaining: number; expires_at: string | null; duration_hours: number; reply_limit: number; status: string };
type Product = { code: string; name: string; price_cents: number; duration_hours: number; reply_limit: number; description: string };
const price = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ReadingPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const authLoading = useRouteGuard(true, false);
  const { user } = useUser();
  const identity = `${user?.id}:${id}`;
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const [title, setTitle] = useState(localizedText('ui_e3b7629b64a9f9'));
  const [kind, setKind] = useState('bazi');
  const [taskContext, setTaskContext] = useState<CareerTaskContext | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [passes, setPasses] = useState<Pass[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState<WeChatCheckout | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [checkoutName, setCheckoutName] = useState(localizedText('ui_1da5cf108c697b'));
  const endRef = useRef<HTMLDivElement | null>(null);
  const pageRef = useRef<HTMLElement | null>(null);
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const followRef = useRef(true);
  const active = passes.find(p => p.id === selected && p.conversation_id === id && p.available);
  useWeChatPaymentReturn(setCheckout, setError);

  const refresh = useCallback(async () => {
    const response = await getJSON<{ passes: Pass[] }>(api(`/consultations/${id}`), { headers: authHeaders() });
    if (identityRef.current !== identity) return;
    setPasses(response.passes);
    setSelected(current => response.passes.some(p => p.id === current && p.available && p.conversation_id === id)
      ? current : response.passes.find(p => p.available && p.conversation_id === id)?.id ?? null);
  }, [id, identity]);
  const loadHistory = useCallback(async () => {
    const detail = await historyApi.detail(id);
    if (identityRef.current !== identity) return;
    setTitle(detail.task_context?.title || detail.title); setKind(detail.type);
    setTaskContext(detail.task_context?.taskType === 'career' ? detail.task_context : null);
    setMessages(detail.messages.filter(m => m.role === 'user' || m.role === 'assistant').map(m => ({ role: m.role as Msg['role'], content: m.content, meta: { messageId: m.id } })));
  }, [id, identity]);
  const turn = usePaidReadingTurn({ owner: authLoading ? undefined : user?.id, cid: id, input, setInput, setMessages, onSettled: refresh,
    onRestored: detail => { setTitle(detail.task_context?.title || detail.title); setKind(detail.type);
      setTaskContext(detail.task_context?.taskType === 'career' ? detail.task_context : null); } });
  const sending = turn.sending;

  useEffect(() => {
    if (authLoading) return;
    if (!Number.isSafeInteger(id) || id <= 0) { setError(localizedText('ui_86c79c5986b1d0')); setLoading(false); return; }
    let alive = true;
    setLoading(true); setError(''); setMessages([]); setPasses([]); setProducts([]); setTaskContext(null);
    Promise.all([refresh(), loadHistory(), getJSON<Product[]>(api('/consultations/catalog/products'), { headers: authHeaders() }).then(data => { if (alive) setProducts(data); })])
      .catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : localizedText('ui_2f30478e491852')); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [authLoading, id, refresh, loadHistory]);
  useEffect(() => {
    const container = pageRef.current?.closest('main');
    if (!container) return;
    const onScroll = () => {
      followRef.current = container.scrollTop + container.clientHeight >= container.scrollHeight - 220;
      setAwayFromBottom(!followRef.current);
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { if (sending && followRef.current) endRef.current?.scrollIntoView({ block: 'end' }); }, [messages, sending]);
  useEffect(() => {
    let alive = true;
    setQr(null); setPaid(checkout?.order.status === 'PAID');
    if (checkout?.code_url) QRCode.toDataURL(checkout.code_url, { width: 240, margin: 2 }).then(url => { if (alive) setQr(url); }).catch(() => setError(localizedText('ui_416e1925e98ea2')));
    return () => { alive = false; };
  }, [checkout]);
  useEffect(() => {
    if (!checkout || paid) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function poll() {
      try {
        const order = await getOrder(checkout!.order.id);
        if (!alive) return;
        if (order.status === 'PAID') { setPaid(true); await refresh(); return; }
        if (['REFUNDED', 'CLOSED', 'CANCELLED'].includes(order.status)) { setError(localizedText('ui_76adac17899146')); return; }
      } catch { if (alive) setError(localizedText('ui_bab76e64ccf063')); }
      if (alive && ++attempts < 120) timer = setTimeout(poll, 2500);
    }
    timer = setTimeout(poll, 1000);
    return () => { alive = false; clearTimeout(timer); };
  }, [checkout, paid, refresh]);

  async function bind(pass: Pass) {
    if (busy || turn.busy || turn.blocked) return;
    setBusy(true); setError('');
    try { await postJSON(api(`/consultations/${id}/bind`), { pass_id: pass.id }, { headers: authHeaders() }); await refresh(); setSelected(pass.id); }
    catch (reason) { setError(reason instanceof Error ? reason.message : localizedText('ui_c9b8e8ad92c11c')); }
    finally { setBusy(false); }
  }
  async function buy(product: Product) {
    if (busy) return;
    setBusy(true); setError(''); setCheckoutName(product.name);
    try { const response = await startWeChatCheckout(product.code); if (response) setCheckout(response); }
    catch (reason) { setError(reason instanceof Error ? reason.message : localizedText('ui_33132a979eea6d')); }
    finally { setBusy(false); }
  }
  async function send() {
    if (!active || turn.busy || turn.blocked) return;
    followRef.current = true;
    await turn.run(input, active.id);
  }
  return <article ref={pageRef} className="consult-page">
    <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href="/history">{localizedText('ui_24d133a0006f80')}</Link>
    <p className="consult-eyebrow mt-6">{localizedText('ui_1da5cf108c697b')}</p><h1>{displayLabel(title)}</h1>
    <p className="mt-4 mb-6 text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_da59def5e3d99d')}</p>
    {loading ? <p role="status">{localizedText('ui_58391f3697f947')}</p> : <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--color-border)] py-4">
        <p className="text-sm">{displayLabel(active ? localizedFormat('ui_0dd1bd5dc2f52f', { value0: active.remaining, value1: new Date(active.expires_at!).toLocaleString('zh-CN', { hour12: false }) }) : localizedText('ui_2bf15a41174699'))}</p>
        <ContextDrawer title={localizedText('ui_3c825824b4b7ad')} description={localizedText('ui_84c6f384261495')} trigger={<UiButton variant="plain" className="consult-secondary">{localizedText('ui_e4b6a3eb9c2699')}</UiButton>}>
          <div className="space-y-5">{passes.map(pass => <section key={pass.id} className="border-b border-[var(--color-border)] pb-5">
            <p>{localizedText('ui_81f0767decab8b')}{pass.order_id} · {displayLabel(pass.conversation_id ? localizedText('ui_a500bd5efd41f7') : localizedText('ui_4bcc03d03df919'))}</p><p className="my-2 text-sm">{localizedText('ui_486d6e6da921b6')}{pass.remaining} {localizedText('ui_af7682789a292e')}{displayLabel(pass.available ? localizedText('ui_4d99c976beb882') : pass.status === 'REVOKED' ? localizedText('ui_fef96e34f77b74') : localizedText('ui_47e7fc8799d7fc'))}</p>
            {pass.available && <UiButton variant="plain" disabled={busy || turn.busy || turn.blocked} className="consult-secondary" onClick={() => pass.conversation_id ? setSelected(pass.id) : void bind(pass)}>{displayLabel(pass.conversation_id ? localizedText('ui_1a9045b750052e') : localizedText('ui_f537285ebd3360'))}</UiButton>}
          </section>)}</div>
          <div className="mt-7 space-y-6">{products.map(product => <section key={product.code}><h3 className="font-serif text-lg">{displayLabel(product.name)}</h3><p className="my-3 text-2xl">¥{displayLabel(price(product.price_cents))}</p><p className="text-sm leading-7">{localizedText('ui_8092fb265b0136')}{product.duration_hours} {localizedText('ui_fa263e6441ce8c')}{product.reply_limit} {localizedText('ui_aca5abe4d63255')}</p><UiButton variant="plain" disabled={busy} className="consult-primary mt-4" onClick={() => void buy(product)}>{displayLabel(busy ? localizedText('ui_574ec7517de147') : localizedText('ui_a2eea1d07864a2'))}</UiButton></section>)}{!products.length && <p className="text-sm">{localizedText('ui_36735b05968e1e')}</p>}</div>
          <Link href={`${kind === 'liuyao' ? '/liuyao' : '/chat'}?conv_id=${id}`} className="mt-6 inline-block min-h-11 text-sm underline">{localizedText('ui_4646529c42289b')}</Link>
        </ContextDrawer>
      </div>
      <MessageList conversationId={id} messages={messages} Markdown={Markdown} loading={sending} onQuestionClick={turn.onInputChange} containerClassName="bg-transparent" emptyTitle={localizedText('ui_594074e24b3ced')} emptyDescription={localizedText('ui_6c55943b3a006e')} />
      <div ref={endRef} style={{ scrollMarginBottom: 260 }} />
      {taskContext && <ReviewNotes conversationId={id} context={taskContext} />}
      <div className="sticky bottom-0 border-t border-[var(--color-border)] bg-[var(--color-bg)] py-4">
        {awayFromBottom && <UiButton variant="plain" className="mb-2 min-h-11 text-sm underline" onClick={() => { followRef.current = true; endRef.current?.scrollIntoView({ block: 'end' }); }}>{localizedText('ui_982d23033a6e0c')}</UiButton>}
        {error && <p role="alert" className="mb-3 text-sm leading-6 text-[var(--color-primary)]">{displayLabel(error)}</p>}
        <TurnRecovery {...turn} />
        <InputArea value={input} onChange={turn.onInputChange} canSend={Boolean(active && input.trim() && !turn.busy && !turn.blocked)} sending={sending} disabled={(!active && !sending) || (turn.busy && !sending)} onSend={() => void send()} onRegenerate={() => {}} onStop={turn.stop} showRegenerate={false} showClear={false} maxLength={4000} placeholder={displayLabel(active ? localizedText('ui_0f07c3307b4569') : localizedText('ui_3b9bf7756bbb87'))} />
        <UiButton variant="plain" className="mt-2 min-h-11 text-sm underline" disabled={turn.busy} onClick={() => { setError(''); void turn.recover(); }}>{localizedText('ui_632a64382ec58d')}</UiButton>
      </div>
    </>}
    {loading && error && <p role="alert">{displayLabel(error)}</p>}
    {checkout && <PaymentDialog checkout={checkout} productName={displayLabel(checkoutName)} qrDataUrl={qr} error={error || null} onClose={() => setCheckout(null)} onComplete={() => { setCheckout(null); void refresh().catch(e => setError(String(e))); }} success={paid ? { title: localizedText('ui_b6993356f0041a'), description: localizedText('ui_39efec3d1de0d1'), actionLabel: localizedText('ui_25dddf57b606d0') } : undefined} />}
  </article>;
}
