'use client';
import { Button as UiButton } from '@/app/components/ui';


import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ReportArchive } from "@/app/components/ReportArchive";
import { type ReadingOffer, paymentHint, paymentRoute, readingPrice, useReadingOffer } from '@/app/lib/reading-offer';
import { trackEvent } from '@/app/lib/analytics/track';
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
export default function ReadingPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const authLoading = useRouteGuard(true, false);
  const { user } = useUser();
  const identity = `${user?.id}:${id}`;
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const [title, setTitle] = useState('围绕这件事，继续聊');
  const [kind, setKind] = useState('bazi');
  const [taskContext, setTaskContext] = useState<CareerTaskContext | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [passes, setPasses] = useState<Pass[]>([]);
  const [trialOrder, setTrialOrder] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const catalog = useReadingOffer();
  const offers = catalog?.offers ?? (catalog ? [catalog] : []);
  const [loadedIdentity, setLoadedIdentity] = useState('');
  const [reportOrder, setReportOrder] = useState(0);
  const [requested, setRequested] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState<WeChatCheckout | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const purchased = offers.find(item => item.product_id === checkout?.order.product_id);
  const checkoutName = purchased?.name || '单问题深度解读';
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
    const trial = Number(new URLSearchParams(window.location.search).get('trial')) || 0;
    setTrialOrder(trial);
    const usable = response.passes.filter(p => p.available && p.conversation_id === id);
    setSelected(current => {
      if (current !== null) return current;
      if (trial) return usable.find(p => p.status === 'PREVIEW' && p.order_id === trial)?.id ?? null;
      return usable.find(p => p.status !== 'PREVIEW')?.id ?? usable[0]?.id ?? null;
    });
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
    if (!Number.isSafeInteger(id) || id <= 0) { setError('解读记录不存在'); setLoading(false); return; }
    let alive = true;
    const query = new URLSearchParams(window.location.search);
    const code = query.get('service') || '';
    setReportOrder(Number(query.get('report')) || 0);
    setRequested(code);
    setDrawerOpen(Boolean(code));
    setLoading(true); setSelected(null); setTrialOrder(0); setError(''); setMessages([]); setPasses([]); setLoadedIdentity(''); setTaskContext(null);
    Promise.all([refresh(), loadHistory()])
      .then(() => { if (alive) setLoadedIdentity(identity); })
      .catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : '暂时无法读取解读'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [authLoading, id, refresh, loadHistory, identity]);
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
    if (checkout) { setDrawerOpen(false); setRequested(''); }
    if (checkout?.code_url) QRCode.toDataURL(checkout.code_url, { width: 240, margin: 2 }).then(url => { if (alive) setQr(url); }).catch(() => setError('二维码生成失败，请重新打开支付。'));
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
        if (order.status === 'PAID') {
          setPaid(true);
          trackEvent('reading_payment_confirmed', { pagePath: '/reading', payload: { order_id: order.id } });
          await refresh();
          return;
        }
        if (['REFUNDED', 'REFUNDING', 'CLOSED', 'CANCELED', 'CANCELLED'].includes(order.status)) { setCheckout(null); setError('此订单已关闭或退款。'); return; }
      } catch { if (alive) setError('暂时无法确认支付状态，可稍后刷新查看。'); }
      if (alive && ++attempts < 120) timer = setTimeout(poll, 2500);
      else if (alive) setError('订单尚未确认，请在“我的权益”查询，勿重复付款。');
    }
    timer = setTimeout(poll, 1000);
    return () => { alive = false; clearTimeout(timer); };
  }, [checkout, paid, refresh]);

  async function bind(pass: Pass) {
    if (busy || turn.busy || turn.blocked) return;
    setBusy(true); setError('');
    try { await postJSON(api(`/consultations/${id}/bind`), { pass_id: pass.id }, { headers: authHeaders() }); await refresh(); setSelected(pass.id); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '权益关联失败'); }
    finally { setBusy(false); }
  }
  async function buy(offer: ReadingOffer) {
    const route = paymentRoute(offer);
    if (busy || !offer || (route !== 'native' && route !== 'jsapi') || loadedIdentity !== identity) return;
    setBusy(true); setError('');
    trackEvent('reading_checkout_click', { pagePath: '/reading', payload: { code: offer.code, route } });
    try {
      const response = await startWeChatCheckout(offer.code, id, offer.price_cents);
      if (response && identityRef.current === identity) setCheckout(response);
    } catch (reason) {
      setDrawerOpen(false);
      setError(reason instanceof Error ? reason.message : '暂时无法创建订单');
    } finally { setBusy(false); }
  }
  async function send() {
    if (!active || turn.busy || turn.blocked) return;
    followRef.current = true;
    await turn.run(input, active.id);
  }
  function finishCheckout() {
    if (checkout && paid && purchased?.kind === 'report') {
      window.location.replace('/reading/' + id + '?report=' + checkout.order.id);
      return;
    }
    setCheckout(null);
    void refresh().catch(e => setError(String(e)));
  }
  return <article ref={pageRef} className="consult-page">
    <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href="/history">返回解读记录</Link>
    <p className="consult-eyebrow mt-6">解读与报告</p><h1>{title}</h1>
    <p className="mt-4 mb-6 text-sm leading-7 text-[var(--color-text-secondary)]">{reportOrder ? '在下方生成或查看报告，也可以稍后从「我的权益」回看。' : '这份权益只用于当前问题。更换主题请开始新的解读。历史内容在到期后仍可查看。'}</p>
    {loadedIdentity === identity && (trialOrder > 0 || active?.status === 'PREVIEW') && <div className="mb-4 rounded-xl border p-4 text-sm">
      {active?.status === 'PREVIEW' ? '管理员免费体验 · ' + (active.reply_limit === 3 ? '一事一问' : '单问题深度解读') :
        active ? '当前使用正式问答权益' : '请在下方查看体验报告或解读权益'}
      <Link className="ml-3 underline" href="/pricing#admin-trials">返回体验其他商品</Link>
    </div>}
    {loadedIdentity === identity && kind !== 'liuyao' && <ReportArchive key={identity} conversationId={id} revision={Number(paid)} focusOrder={reportOrder || trialOrder || (paid ? checkout?.order.id : undefined)} />}
    {loading ? <p role="status">正在读取原问题与解读权益…</p> : reportOrder ? <div className="space-y-3">
      {error && <p role="alert">{error}</p>}
      <Link className="btn btn-secondary" href="/membership">查看我的权益</Link>
    </div> : <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--color-border)] py-4">
        <p className="text-sm">{active ? `剩余 ${active.remaining} 次成功回复 · 有效至 ${new Date(active.expires_at!).toLocaleString('zh-CN', { hour12: false })}` : '在此查看当前问题的解读权益'}</p>
        <ContextDrawer open={drawerOpen} onOpenChange={value => { setDrawerOpen(value); if (!value) setRequested(''); }} title="当前问题的解读权益" description="单问题权益与原有次数独立，不会同时扣除。" trigger={<UiButton variant="plain" className="consult-secondary">查看解读权益</UiButton>}>
          <div className="space-y-5">{passes.map(pass => <section key={pass.id} className="border-b border-[var(--color-border)] pb-5">
            <p>{pass.status === 'PREVIEW' ? (pass.reply_limit === 3 ? '体验 · 一事一问' : '体验 · 深度解读') : '订单'} #{pass.order_id} · {pass.conversation_id ? '当前问题' : '尚未选择问题'}</p><p className="my-2 text-sm">剩余 {pass.remaining} 次 · {pass.available ? '可用' : pass.status === 'REVOKED' ? '已撤销' : '已到期或用完'}</p>
            {pass.available && <UiButton variant="plain" disabled={busy || turn.busy || turn.blocked} className="consult-secondary" onClick={() => pass.conversation_id ? setSelected(pass.id) : void bind(pass)}>{pass.conversation_id ? '选择这份权益' : '确认用于当前问题'}</UiButton>}
          </section>)}</div>
          {!catalog && <p>暂时无法确认服务状态，购买已暂停。</p>}
          {requested && catalog && !offers.some(item => item.code === requested) && <p role="alert">所选服务暂不可用，请关闭面板后重新选择。</p>}
          {offers.filter(item => !requested || item.code === requested).map(offer => {
            const report = offer.kind === 'report';
            if (report ? kind === 'liuyao' : passes.some(pass => pass.available)) return null;
            const route = paymentRoute(offer);
            return <section key={offer.code} className="mt-6 space-y-3 border-t border-[var(--color-border)] pt-5">
            <h3 className="font-serif text-lg">{offer.name || '单问题深度解读'}</h3>
            {report ? <p className="text-sm leading-7">{offer.description} 按当前命盘生成一份 AI 报告，在我的权益中生成和回看，不含追问。每条记录限购一份同款报告。报告独立保存，删除对话后仍可回看。</p> :
              <p className="text-sm leading-7">仅用于「{title}」，绑定后不能换到其他问题。支付成功起 {offer.duration_hours} 小时内，含首次回复和 {offer.reply_limit - 1} 次追问。失败不计次，未删除的记录到期可回看。</p>}
              <p className="text-sm">{route === 'closed' && '拟定价 '}<strong className="text-xl">{readingPrice(offer)}</strong> · 一次付清，不自动续费</p>
              <p className="text-sm leading-6">{paymentHint(offer)}</p>
              {turn.blocked && <p role="alert">请先关闭面板并确认上一次回复的保存状态。</p>}
              {route === 'native' || route === 'jsapi'
                ? <UiButton variant="plain" disabled={busy || turn.busy || turn.blocked || loadedIdentity !== identity} className="consult-primary mt-4" onClick={() => void buy(offer)}>{busy ? '正在处理…' : report ? '确认使用当前命盘并付款' : '确认用于当前问题并付款'}</UiButton>
                : <Link className="inline-block underline" href="/pricing">查看样例与服务说明</Link>}
          </section>;
          })}
          <Link href={`${kind === 'liuyao' ? '/liuyao' : '/chat'}?conv_id=${id}`} className="mt-6 inline-block min-h-11 text-sm underline">返回普通对话，使用原有次数</Link>
        </ContextDrawer>
      </div>
      <MessageList conversationId={id} messages={messages} Markdown={Markdown} loading={sending} onQuestionClick={turn.onInputChange} containerClassName="bg-transparent" emptyTitle="原问题已准备好" emptyDescription="选择权益后，可以围绕同一问题继续深入。" />
      <div ref={endRef} style={{ scrollMarginBottom: 260 }} />
      {taskContext && <ReviewNotes conversationId={id} context={taskContext} />}
      <div className="sticky bottom-0 border-t border-[var(--color-border)] bg-[var(--color-bg)] py-4">
        {awayFromBottom && <UiButton variant="plain" className="mb-2 min-h-11 text-sm underline" onClick={() => { followRef.current = true; endRef.current?.scrollIntoView({ block: 'end' }); }}>回到最新回复</UiButton>}
        {error && <p role="alert" className="mb-3 text-sm leading-6 text-[var(--color-primary)]">{error}</p>}
        <TurnRecovery {...turn} />
        <InputArea value={input} onChange={turn.onInputChange} canSend={Boolean(active && input.trim() && !turn.busy && !turn.blocked)} sending={sending} disabled={(!active && !sending) || (turn.busy && !sending)} onSend={() => void send()} onRegenerate={() => {}} onStop={turn.stop} showRegenerate={false} showClear={false} maxLength={4000} placeholder={active ? '继续聊聊这个问题…' : '请先查看当前问题的解读权益'} />
        <UiButton variant="plain" className="mt-2 min-h-11 text-sm underline" disabled={turn.busy} onClick={() => { setError(''); void turn.recover(); }}>刷新记录与权益</UiButton>
      </div>
    </>}
    {loading && error && <p role="alert">{error}</p>}
    {checkout && <PaymentDialog checkout={checkout} productName={checkoutName} qrDataUrl={qr} error={error || null} onClose={() => setCheckout(null)} onComplete={finishCheckout} success={paid ? { title: '支付已确认', description: purchased?.kind === 'report' ? '报告已购买，请从当前页面或我的权益生成和回看。' : passes.some(pass => pass.order_id === checkout.order.id && pass.available && pass.conversation_id === id)
        ? '权益已关联当前问题，可以开始提问。' : '权益正在确认，请刷新记录，勿重复付款。', actionLabel: purchased?.kind === 'report' ? '查看报告' : '返回当前问题' } : undefined} />}
  </article>;
}
