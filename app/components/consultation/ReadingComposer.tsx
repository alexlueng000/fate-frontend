'use client';

import { cloneElement, useCallback, useEffect, useRef, useState, type ComponentProps, type Dispatch, type ReactElement, type SetStateAction } from 'react';
import Link from 'next/link';
import { Plus, BookOpen, MessagesSquare, ScrollText } from 'lucide-react';
import { api, authHeaders, getJSON, getOrder, type Order } from '@/app/lib/api';
import { usePaidReadingTurn } from '@/app/lib/chat/usePaidReadingTurn';
import { type Msg } from '@/app/lib/chat/types';
import { readEntry, type Entry } from '@/app/lib/reading-entry';
import { isAlipay, payWithAlipay } from '@/app/lib/alipay';
import { paymentHint, paymentOptions, readingPrice, useReadingOffer, type ReadingOffer } from '@/app/lib/reading-offer';
import { startWeChatCheckout, useWeChatPaymentReturn, type WeChatCheckout } from '@/app/lib/wechat-payment';
import { trackEvent } from '@/app/lib/analytics/track';
import { EntryForm } from '@/app/pricing/ServiceEntry';
import { ReportArchive } from '../ReportArchive';
import PaymentDialog from '../PaymentDialog';
import { InputArea } from '../chat/InputArea';
import { TurnRecovery } from '../chat/TurnRecovery';
import { ContextDrawer } from './primitives';
import { ReadingExample } from './ReadingExample';

export type Pass = {
  id: number; order_id: number; conversation_id: number | null; available: boolean; remaining: number;
  expires_at: string | null; duration_hours: number; reply_limit: number; status: string;
  type?: 'bazi' | 'liuyao'; name?: string; question?: string; background?: string; question_source?: string;
};
type Summary = { order_id: number; name: string; code: string; status: string; trial?: boolean };
type Props = {
  children: ReactElement<ComponentProps<typeof InputArea>>;
  owner?: number; conversationId: string | null; liuyao?: boolean; blocked: boolean;
  messages: Msg[]; setMessages: Dispatch<SetStateAction<Msg[]>>;
  setProfessional: (active: boolean) => void;
};
type PendingOrder = { order_id:number; entry_id:string; code:string; channel:string; price_cents:number; question:string; focus:string };
type Status = { pending?:PendingOrder[]; passes: Pass[]; source?: string; reports?: Summary[] };
const row = 'flex w-full items-center gap-3 rounded-2xl border border-[var(--color-border)] p-4 text-left hover:bg-[var(--color-bg)] disabled:opacity-50';
const muted = 'text-sm leading-6 text-[var(--color-text-secondary)]';

function local(key: string, value?: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else if (value !== undefined) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key);
  } catch { return null; }
}

export function ReadingComposer(props: Props) {
  const cid = Number(props.conversationId?.replace(/^(bazi_conv_|liuyao_conv_|conv_)/, ''));
  if (!props.owner || !Number.isSafeInteger(cid) || cid <= 0 || process.env.NEXT_PUBLIC_INLINE_READINGS === '0') return props.children;
  return <Workspace key={props.owner + ':' + cid} {...props} owner={props.owner} cid={cid} />;
}

function Workspace({ owner, cid, liuyao, messages, setMessages, blocked, children, setProfessional }: Props & {owner:number; cid:number}) {
  const key = 'reading:workspace:' + owner + ':' + cid;
  const catalog = useReadingOffer();
  const [data, setData] = useState<Status>();
  const [selected, select] = useState<Pass>();
  const [open, setOpen] = useState(false);
  const [screen, go] = useState<'menu'|'source'|'reports'|'review'|'archive'>('menu');
  const [offer, choose] = useState<ReadingOffer>();
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState<WeChatCheckout>();
  const [dialog, showDialog] = useState(false);
  const [waiting, waitFor] = useState(0);
  const [report, showReport] = useState(0);
  const [error, fail] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const live = useRef(false);
  const seq = useRef(0);
  const handled = useRef(false);
  const draft = children.props.value;
  const latest = [...messages].reverse().find(m => m.role === 'user' && !m.meta?.passId)?.content || '';
  const available = data?.passes.find(p => p.conversation_id === cid && p.available && p.status !== 'PREVIEW');
  const reports = data?.reports?.filter(r => !r.trial) || [];
  const deep = catalog?.offers?.find(o => o.code === 'READING_24H_V1');
  const update = useCallback(async () => {
    const token = ++seq.current;
    try {
      const value = await getJSON<Status>(api('/consultations/' + cid), {headers:authHeaders()});
      if (!live.current || token !== seq.current) return;
      if (!Array.isArray(value?.passes) || ('conversation_id' in value && value.conversation_id !== cid)) throw new Error('无法读取权益');
      setData(value); setUnavailable(false);
      select(current => current && (value.passes.find(p => p.id === current.id && p.conversation_id === cid) || {...current, available:false}));
      return value;
    } catch {
      if (live.current && token === seq.current) setUnavailable(true);
    }
  }, [cid]);

  const changeMode = useCallback((p?: Pass) => {
    select(p); setProfessional(!!p); setOpen(false); fail('');
  }, [setProfessional]);
  const restoredDraft = useRef(false);
  useEffect(() => {
    if (blocked || restoredDraft.current) return;
    restoredDraft.current = true;
    const restored = local(key + ':ordinary');
    if (restored && !draft) children.props.onChange(restored);
  }, [blocked, children, draft, key]);
  useEffect(() => {
    live.current = true;
    const params = new URLSearchParams(location.search);
    waitFor(Number(local(key + ':order')) || 0);
    if (params.get('tools') === '1') setOpen(true);
    void update();
    const refresh = () => { void update(); };
    window.addEventListener('focus', refresh);
    return () => { live.current = false; setProfessional(false); window.removeEventListener('focus', refresh); };
  }, [key, setProfessional, update]);

  useEffect(() => {
    if (!data || blocked || handled.current) return;
    handled.current = true;
    const params = new URLSearchParams(location.search);
    const requested = Number(params.get('pass'));
    if (requested) {
      const entry = data.passes.find(p => p.id === requested && p.conversation_id === cid);
      if (entry) changeMode(entry);
      else fail('没有找到这份权益，请从我的权益核对。');
    }
    if (params.has('pass') || params.has('tools')) {
      const url = new URL(location.href);
      url.searchParams.delete('pass'); url.searchParams.delete('tools');
      window.history.replaceState(window.history.state, '', url);
    }
  }, [blocked, cid, data, changeMode]);

  const receive = useCallback((value: WeChatCheckout) => {
    if (!live.current || value.order.user_id && value.order.user_id !== owner) return;
    setCheckout(value); showDialog(true); setOpen(false);
    local(key + ':order', String(value.order.id));
    waitFor(value.order.id);
  }, [key, owner]);
  useWeChatPaymentReturn(receive, fail, cid);
  const updateOrder = useCallback((order: Order) => {
    setCheckout(current => current?.order.id === order.id ? {...current, order} : current);
  }, []);
  const check = useCallback(async (id: number, known?: Order) => {
    try {
      const order = known || await getOrder(id);
      if (!live.current || order.id !== id) return;
      if (order.status === 'CREATED') return;
      if (order.status === 'PAID') {
        const current = await update();
        if (!current) return;
        const paid = current.passes.find(p => p.order_id === id && p.conversation_id === cid);
        const purchased = current.reports?.find(r => r.order_id === id);
        if (!paid && !purchased) { fail('已支付，正在确认权益。请刷新查单，勿重复付款。'); return; }
        if (paid) changeMode(paid);
        if (purchased) { showReport(id); go('archive'); setOpen(true); fail(''); }
      } else {
        fail(order.status.includes('REFUND') ? '订单已退款或正在退款。' : '订单已关闭，核对资料后可重新选择。');
      }
      if (order.status !== 'PAID') void update();
      waitFor(0); local(key + ':order', null);
    } catch { fail('暂时无法确认订单，请刷新查单，勿重复付款。'); }
  }, [key, cid, changeMode, update]);
  useEffect(() => {
    if (waiting && !checkout && !blocked) void check(waiting);
    if (!blocked && waiting && checkout && checkout.order.status !== 'CREATED') void check(waiting, checkout.order);
  }, [waiting, checkout, check, blocked]);

  const pending = data?.pending?.find(item => item.order_id === waiting);
  async function resume(item: PendingOrder) {
    const original = catalog?.offers?.find(o => o.code === item.code);
    const channel = original && paymentOptions(original).find(c =>
      (isAlipay(c) ? c.toUpperCase() : 'WECHAT_' + c.toUpperCase()) === item.channel);
    if (!original || original.price_cents !== item.price_cents || !channel) {
      fail('原支付渠道或价格已变化，请先核对原订单，勿重复付款。'); return;
    }
    setBusy(true);
    try {
      const order = await getOrder(item.order_id);
      if (order.status !== 'CREATED') { await check(item.order_id, order); return; }
      if (isAlipay(channel)) return await payWithAlipay(channel, item.code, cid, item.price_cents, item.entry_id);
      const result = await startWeChatCheckout(item.code, cid, item.price_cents, item.entry_id);
      if (result && result.order.id === item.order_id) receive(result);
    } catch { fail('无法恢复原单，请刷新查单，勿重复付款。'); }
    finally { setBusy(false); }
  }
  const start = (item: ReadingOffer) => { choose(item); go('review'); fail(''); };
  async function prepared(entry: Entry) {
    if (!offer || !entry.entryId || waiting || blocked) return;
    local(key + ':ordinary', draft);
    if (entry.channel && isAlipay(entry.channel)) {
      return payWithAlipay(entry.channel, offer.code, cid, offer.price_cents, entry.entryId);
    }
    const response = await startWeChatCheckout(offer.code, cid, offer.price_cents, entry.entryId);
    if (response) receive(response);
  }
  function toggle(value: boolean) {
    if (busy) return;
    setOpen(value);
    if (value) {
      go('menu'); void update();
      trackEvent('reading_tools_open', {payload:{surface:liuyao ? 'liuyao' : 'bazi'}});
    }
  }
  const cached = typeof window !== 'undefined' ? readEntry(owner, cid) : undefined;
  const heading = screen === 'review' ? offer?.name || '专业解读' : screen === 'reports' ? '选择专项报告' :
    screen === 'source' ? liuyao ? '本次卦象' : '本次命盘' : screen === 'archive' ? '已购专项报告' : '对话工具';
  const trigger = <ContextDrawer open={open && !dialog} onOpenChange={toggle} title={heading}
    description={screen === 'menu' ? '日常对话可以直接提问。选择专业服务后，付款前还可以核对资料。' : (liuyao ? '原卦象' : '原命盘') + ' · ' + (data?.source || '记录 #' + cid)}
    trigger={<button type="button" aria-label="打开对话工具" disabled={blocked || children.props.sending} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-primary)] disabled:opacity-50"><Plus size={20}/></button>}>
    <div className="space-y-4">
      {screen !== 'menu' && <button className="text-sm underline" type="button" onClick={() => go('menu')} disabled={busy}>返回工具</button>}
      {screen === 'menu' && <>
        {unavailable && <button type="button" className="underline" onClick={() => void update()}>无法确认服务状态，点击刷新</button>}
        {data?.pending?.map(item => <div key={item.order_id} className={muted}>
          <p>待确认订单 #{item.order_id} · {catalog?.offers?.find(o => o.code === item.code)?.name} · {item.question || item.focus}</p>
          <button type="button" disabled={busy} className="underline" onClick={() => void resume(item)}>恢复原单</button>
        </div>)}
        <button type="button" className={row} onClick={() => go('source')}><ScrollText size={19}/>{liuyao ? '查看卦象' : '查看命盘'}</button>
        {available ? <button type="button" className={row} onClick={() => changeMode(available)}><MessagesSquare size={19}/>继续已购解读 · 剩余 {available.remaining} 次</button>
          : <button type="button" className={row} disabled={!deep || !!waiting || !data || unavailable || data.pending?.some(item => item.code === deep.code)} onClick={() => deep && start(deep)}><MessagesSquare size={19}/>专业解读 · 付费</button>}
        {!liuyao && <button type="button" className={row} onClick={() => go('reports')}><BookOpen size={19}/>专项报告 · 付费</button>}
        {!!data?.passes.some(p => !p.conversation_id && p.available) && <Link className="underline" href={'/reading/'+cid}>关联已有权益</Link>}
        {!catalog && <p className={muted}>暂时无法确认可售服务，日常对话不受影响。</p>}
      </>}
      {screen === 'source' && <p className={muted}>{data?.source || '请从原记录核对命盘或卦象。'}</p>}
      {screen === 'reports' && !catalog?.offers?.some(o => o.kind === 'report') && <p className={muted}>暂时没有可选报告。已购报告可在<Link href="/membership" className="underline">我的权益</Link>回看。</p>}
      {screen === 'reports' && !liuyao && catalog?.offers?.filter(o => o.kind === 'report').map(item => {
        const existing = reports.find(r => r.code === item.code);
        return <button type="button" key={item.code} className={row} disabled={!existing && (!!waiting || !!data?.pending?.some(p => p.code === item.code))}
          onClick={() => { if (existing) { showReport(existing.order_id); go('archive'); } else start(item); }}>
          {item.name}<span className="ml-auto">{existing ? '查看已购报告' : readingPrice(item)}</span></button>;
      })}
      {screen === 'review' && offer && <>
        <p className="font-serif text-2xl">{readingPrice(offer)}</p>
        <p className={muted}>{offer.kind === 'report' ? '支付成功后自动生成一份报告，长期回看，不含追问。' :
          '支付确认起 ' + offer.duration_hours + ' 小时内共 ' + offer.reply_limit + ' 次成功回复，含首问和 ' + (offer.reply_limit-1) + ' 次追问，仅用于本题。'}</p>
        <ReadingExample code={offer.code}/>
        <p className={muted}>{paymentHint(offer)}</p>
        {waiting ? <div className={muted}>
          <p>原订单 #{waiting} 的结果尚未确认，请先查单。</p>
          <p>{pending?.question || pending?.focus || cached?.question || cached?.focus}</p>
          <button type="button" className="underline" onClick={() => void check(waiting)}>刷新查单</button>
          {checkout?.order.status === 'CREATED' && <button type="button" className="ml-4 underline" onClick={() => showDialog(true)}>查看原单</button>}
        </div> : unavailable || !data ? <button type="button" className="underline" onClick={() => void update()}>刷新原记录与权益</button> :
        <EntryForm key={offer.code} owner={owner} offer={offer} available={!waiting && paymentOptions(offer).length > 0} busy={busy} setBusy={setBusy} trial={false}
          inline={{cid, draft, recent:latest, cached:cached?.code === offer.code ? cached : undefined, prepared}}/>}
      </>}
      {screen === 'archive' && <ReportArchive conversationId={cid} revision={report} focusOrder={report}/>}
      {error && <p role="alert">{error}</p>}
    </div>
  </ContextDrawer>;

  return <>
    {reports.length > 0 && !selected && !liuyao && <div className="mb-2 flex flex-wrap gap-2">
      {reports.map(item => <button type="button" key={item.order_id} className="reading-pill" onClick={() => {showReport(item.order_id); go('archive'); setOpen(true);}}>
        <BookOpen size={15}/> {item.name} · {item.status === 'READY' ? '回看报告' : '打开报告'}
      </button>)}
    </div>}
    {!open && error && <p role="alert" className={muted}>{error}</p>}
    {!!waiting && !dialog && !open && <div className={muted}>订单 #{waiting} · 请先确认支付结果
      <button type="button" className="ml-3 underline" onClick={() => void check(waiting)}>刷新查单</button>
      {!checkout && pending && <button type="button" className="ml-3 underline" disabled={busy} onClick={() => void resume(pending)}>恢复原单</button>}
      {checkout?.order.status === 'CREATED' && <button type="button" className="ml-3 underline" onClick={() => showDialog(true)}>查看原单</button>}
    </div>}
    {selected ? <Professional key={selected.id} owner={owner} cid={cid} pass={selected} setMessages={setMessages}
      unavailable={unavailable} refresh={async () => { await update(); }} back={() => changeMode()}/> :
      cloneElement(children, {tools:trigger, onChange: value => { local(key + ':ordinary', null); children.props.onChange(value); },
        onSend: () => { local(key + ':ordinary', null); children.props.onSend(); }})}
    {dialog && checkout && <PaymentDialog key={checkout.order.id} checkout={checkout} onOrderChange={updateOrder}
      productName={offer?.name || catalog?.offers?.find(o => o.product_id === checkout.order.product_id)?.name || '专业服务'}
      onClose={() => {
        showDialog(false);
        if (checkout.order.status !== 'PAID') { go(offer ? 'review' : 'menu'); setOpen(true); }
      }} onComplete={() => showDialog(false)}
      success={checkout.order.status === 'PAID' ? {title:'支付已确认', description:waiting ? '正在确认权益，请勿重复付款。' : '专项报告将自动生成。若购买的是问题解读，请核对内容后开始提问。', actionLabel:'返回当前问题'} : undefined}/>}
  </>;
}

function Professional({owner, cid, pass, setMessages, back, refresh, unavailable}: {
  owner:number; cid:number; pass:Pass; setMessages:Props['setMessages']; back:()=>void; refresh:()=>Promise<void>; unavailable:boolean;
}) {
  const key = 'reading:draft:' + owner + ':' + cid + ':' + pass.id;
  const first = pass.remaining === pass.reply_limit;
  const [input, setInput] = useState('');
  const [expired, setExpired] = useState(false);
  const turn = usePaidReadingTurn({owner, cid, input, setInput, setMessages, onRestored:()=>{}, onSettled:refresh,
    scopePass:pass.id, initialQuestion:local(key) ?? (first && pass.question_source !== 'title' ? pass.question : '') ?? ''});
  useEffect(() => {
    if (!pass.expires_at) return;
    const delay = Date.parse(pass.expires_at) - Date.now();
    if (delay <= 0) { setExpired(true); return; }
    const timer = setTimeout(() => setExpired(true), delay);
    return () => clearTimeout(timer);
  }, [pass.expires_at]);
  const ended = expired || !pass.available || pass.remaining <= 0;
  const disabled = ended || unavailable || turn.busy || turn.blocked;
  return <>
    <div className="mb-2 space-y-1 rounded-xl bg-[var(--color-bg-alt)] px-4 py-3 text-sm leading-6">
      <div className="flex flex-wrap justify-between gap-2"><strong>专业解读 · {first ? '共 ' + pass.reply_limit + ' 次回复' : '本题还可追问 ' + pass.remaining + ' 次'}</strong>
        <button type="button" className="underline" disabled={turn.busy || (turn.blocked && !ended)} onClick={back}>切回日常</button></div>
      {ended ? <p role="status">本次解读已结束，切回日常对话后可继续聊。</p> :
        <p>{pass.question_source === 'title' ? '原会话标题' : '本题'} · {pass.question} {pass.expires_at && ' · 截止 ' + new Date(pass.expires_at).toLocaleString('zh-CN',{hour12:false})}</p>}
      {first && pass.background && <details><summary>已确认的背景</summary>{pass.background}</details>}
      {unavailable && <button type="button" className="underline" onClick={() => void refresh()}>暂时无法确认权益，点击刷新</button>}
    </div>
    <TurnRecovery {...turn}/>
    <InputArea value={input} onChange={v => {local(key,v);turn.onInputChange(v);}} maxLength={4000}
      canSend={!disabled && !!input.trim()} disabled={turn.busy && !turn.sending} sending={turn.sending}
      onSend={() => { if (!disabled) {local(key,null);void turn.run(input,pass.id);} }}
      allowEnterToSend={false} onStop={turn.stop} onRegenerate={()=>{}} showClear={false} showRegenerate={false}
      sendLabel={first ? '开始解读' : '发送追问'} placeholder={first ? '核对本题后点击开始解读' : '围绕本题继续追问…'}/>
  </>;
}
