'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { ContextDrawer } from '@/app/components/consultation/primitives';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';
import { useUser } from '@/app/lib/auth';
import { DemoMethods, PaymentDemo } from './PaymentDemo';
import { PaymentChoices } from './PaymentChoices';
import { paymentOptions, paymentHint, readingPrice, type PayChannel, type ReadingOffer } from '@/app/lib/reading-offer';
import { saveEntry, type Entry } from '@/app/lib/reading-entry';

type RecordOption = { id: number; title: string; bazi: boolean; dayun: boolean };
type Options = {
  profile: { id: number; gender: string; calendar_type: string; birth_date: string; birth_time: string; birth_location: string } | null;
  records: RecordOption[];
};
type Prepared = { entry_id?: string; conversation_id: number; partner_id: number | null; trial_order?: number };
const field = 'mt-1 block min-h-11 min-w-0 w-full rounded-lg border border-[var(--color-border)] bg-transparent p-2 text-base';
const empty: Options = { profile: null, records: [] };

function ChartFields({ prefix, profile, records, onPick }: {
  prefix: string; profile: Options['profile']; records: RecordOption[]; onPick?: (id: number) => void;
}) {
  const [mode, setMode] = useState(profile ? 'profile' : 'birth');
  return <fieldset className="min-w-0 space-y-3">
    <legend className="font-medium">{prefix === 'partner' ? '对方出生信息' : '本人出生信息'}</legend>
    {(profile || records.length > 0) && <label className="block">资料来源
      <select className={field} name={prefix} value={mode} onChange={e => { setMode(e.target.value); onPick?.(0); }}>
        {profile && <option value="profile">使用我的档案</option>}
        <option value="birth">填写出生信息</option>
        {!!records.length && <option value="history">使用历史记录（可选）</option>}
      </select>
    </label>}
    {mode === 'profile' && profile && <p className="rounded-xl bg-[var(--color-bg)] p-3">
      {profile.gender === 'male' ? '男' : '女'} · {profile.calendar_type === 'lunar' ? '农历' : '公历'} {profile.birth_date} {profile.birth_time.slice(0,5)} · {profile.birth_location}
    </p>}
    {mode === 'history' && <label className="block">历史八字记录
      <select className={field} required name={prefix+'Id'} defaultValue="" onChange={e => onPick?.(Number(e.target.value))}>
        <option value="">选择一份命盘</option>
        {records.map(r => <option key={r.id} value={r.id}>#{r.id} {r.title}</option>)}
      </select>
    </label>}
    {mode === 'birth' && <>
      <div className="grid grid-cols-2 gap-3">
        <label>性别<select required className={field} name={prefix+'Gender'} defaultValue=""><option value="">请选择</option><option value="female">女</option><option value="male">男</option></select></label>
        <label>历法<select className={field} name={prefix+'Calendar'}><option value="solar">公历</option><option value="lunar">农历</option></select></label>
      </div>
      <label className="block">出生日期<input type="date" required min="1900-01-01" className={field} name={prefix+'Date'} /></label>
      <label className="block">出生时间<input type="time" required className={field} name={prefix+'Time'} /></label>
      <label className="block">出生地点<input required maxLength={100} placeholder="省、市或区县" className={field} name={prefix+'Location'} /></label>
    </>}
  </fieldset>;
}

function chart(data: FormData, prefix: string, profile: Options['profile']) {
  const kind = data.get(prefix);
  if (kind === 'history') return { kind, id: Number(data.get(prefix+'Id')) };
  if (kind === 'profile') return { kind, id: profile?.id };
  return { kind: 'birth', birth: {
    gender: data.get(prefix+'Gender'), calendar_type: data.get(prefix+'Calendar'),
    birth_date: data.get(prefix+'Date'), birth_time: data.get(prefix+'Time'),
    birth_location: String(data.get(prefix+'Location')).trim(),
  } };
}

export function ServiceEntry({ offer, trial }: { offer: ReadingOffer; trial: boolean }) {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const available = trial || paymentOptions(offer).length > 0;
  const [demo, setDemo] = useState(false);
  const canDemo = !trial && !offer.channels.length &&
    (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_PAYMENT_DEMO === '1');
  const showingDemo = canDemo && demo;
  function changeOpen(value: boolean) {
    if (busy) return;
    setOpen(value);
    if (!value) setDemo(false);
  }
  const report = offer.kind === 'report';
  useEffect(() => {
    if (user && new URLSearchParams(window.location.search).get('service') === offer.code) setOpen(true);
  }, [offer.code, user]);
  const label = trial ? '管理员免费体验' : !available ? '确认订单' : report ? '确认报告资料' : '填写我的问题';
  return <ContextDrawer open={open} onOpenChange={changeOpen}
    title={offer.name || '单问题深度解读'}
    description={showingDemo ? '支付演示 · 不会扣款、生成订单或开通权益' : trial ? 'Stage 管理员体验免付款。实际使用 AI 会产生模型费用。' : '确认订单 · 一次付清，不自动续费'}
    trigger={<button className="btn btn-primary w-full">{label}</button>}>
    {open && showingDemo && <PaymentDemo offer={offer} onFinish={() => changeOpen(false)} onExit={() => setDemo(false)}/>}
    {open && !showingDemo && <>
      {!trial && <div className="text-sm leading-7">
        <p>{report ? 'AI 专项报告 × 1 · 支付成功后自动生成，可在我的权益回看，不含追问。'
          : '单问题深度解读 × 1 · 支付后 '+offer.duration_hours+' 小时内有效，含首问和 '+(offer.reply_limit-1)+' 次追问。'}</p>
        <div className="yf-total"><span>应付金额</span><strong>{readingPrice(offer)}</strong></div>
        {!available && <PaymentChoices offer={offer}/>}
        <p>{paymentHint(offer)}</p>
        <p className="my-3"><Link className="underline" href="/terms">服务条款</Link>　<Link className="underline" href="/contact">联系客服</Link></p>
      </div>}
      {!available ? <div className="space-y-3">
          <button className="btn btn-primary w-full yf-pay-disabled" disabled>支付 {readingPrice(offer)}</button>
          <Link href={report?'/membership':'/history'} className="btn btn-secondary w-full">使用已有权益</Link>
          {canDemo && <button type="button" className="w-full min-h-11 text-sm underline" onClick={() => setDemo(true)}>进入支付演示（不扣款）</button>}
        </div>
        : !user ? <Link className="btn btn-primary" href={'/login?redirect='+encodeURIComponent('/pricing?service='+offer.code)}>登录后继续</Link>
        : <EntryForm key={String(user.id)+trial} owner={user.id} offer={offer} trial={trial} available={available} busy={busy} setBusy={setBusy} />}
    </>}
  </ContextDrawer>;
}

export function EntryForm({ owner, offer, trial, available, busy, setBusy, inline }: {
  inline?: { cid: number; draft: string; recent: string; cached?: Entry; prepared: (entry: Entry) => Promise<void> };
  owner?: number; offer: ReadingOffer; trial: boolean; available: boolean; busy: boolean; setBusy: (v: boolean) => void;
}) {
  const [options, setOptions] = useState<Options>();
  const [channel, setChannel] = useState<PayChannel | undefined>(()=>paymentOptions(offer)[0]);
  const [simulation, setSimulation] = useState('');
  const [method, setMethod] = useState('bazi');
  const [primaryId, setPrimaryId] = useState(inline?.cid || 0);
  const [questionText, setQuestionText] = useState(inline?.cached?.question ?? inline?.draft ?? '');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const report = offer.kind === 'report';
  const pair = offer.code === 'REPORT_PAIR_V1';
  useEffect(() => {
    if (!owner || (inline?.cid && !pair)) { setOptions(empty); return; }
    let alive = true;
    getJSON<Options>(api('/consultations/entry/options'), {headers:authHeaders()})
      .then(value => { if (alive) setOptions(value); })
      .catch(() => { if (alive) setError('暂时无法加载档案，可重试或直接填写。'); });
    return () => { alive = false; };
  }, [owner, retry, inline?.cid, pair]);
  if (!options) return error ? <div role="alert">{error}
    <button className="btn btn-secondary" onClick={() => { setError(''); setRetry(n => n+1); }}>重试</button>
    <button className="btn btn-secondary" onClick={() => { setError(''); setOptions(empty); }}>直接填写</button>
  </div> : <p role="status">正在读取个人档案…</p>;
  const records = options.records.filter(row => row.bazi && (offer.code !== 'REPORT_BOOK_V1' || row.dayun));
  const profile = options.profile;
  const hexagrams = options.records.filter(row => !row.bazi);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || !owner || busy || (trial && report && !simulation)) return;
    const data = new FormData(event.currentTarget);
    const question = String(data.get('question') || '').trim();
    const background = String(data.get('background') || '').trim();
    if (question.length > 500) { setError('请将问题精简至 500 字以内，其他内容可以放在详细背景。'); return; }
    if (!report && !question) { setError('请填写具体问题'); return; }
    const focus = String(data.get('focus') || '').trim();
    const source = inline ? {kind:'history', id:inline.cid} : method === 'bazi' ? chart(data,'self',profile) : data.get('hexagram')
      ? {kind:'history',id:Number(data.get('hexagram'))} : {kind:'liuyao'};
    setBusy(true); setError('');
    try {
      const result = await postJSON<Prepared>(api('/consultations/entry/prepare'), {
        code: offer.code, price_cents: offer.price_cents, trial, channel: trial ? null : channel,
        simulated_method: trial && report ? (simulation === '支付宝' ? 'alipay' : 'wechat') : undefined,
        source, question, background, focus, partner: pair ? chart(data,'partner',null) : null, consent: data.has('consent'),
      }, {headers:authHeaders()});
      const id = result.conversation_id;
      if (inline && (id !== inline.cid || !result.entry_id)) throw new Error('无法确认原问题，请刷新记录。');
      const entry = { channel, entryId: result.entry_id, question: trial && background ? question + '\n背景：' + background : question,
        background, focus, partner: result.partner_id, code: offer.code };
      saveEntry(owner, id, entry);
      if (inline) { await inline.prepared(entry); setBusy(false); return; }
      const query = new URLSearchParams();
      if (result.trial_order) {
        query.set('trial', String(result.trial_order));
        if (report) query.set('report', String(result.trial_order));
      } else query.set('service', offer.code);
      window.location.assign('/reading/'+id+'?'+query);
    } catch (e) {
      setError(e instanceof Error ? e.message : '资料保存失败，请重试');
      setBusy(false);
    }
  }
  return <form onSubmit={submit} className="text-sm leading-6">
    <fieldset disabled={busy} className="min-w-0 space-y-5">
    {!report && <>
      {inline?.recent && !inline.draft && <button type="button" className="underline" onClick={() => setQuestionText(inline.recent)}>带入最近一次提问</button>}
      <label className="block">你的问题<textarea value={questionText} onChange={e => setQuestionText(e.target.value)} className={field} required rows={3} name="question" maxLength={500} placeholder="例如，我该留在原岗位还是接受新机会？" /></label>
      {offer.code === 'READING_24H_V1' && <label className="block">详细背景（选填）<textarea className={field} rows={3} maxLength={3400} name="background" defaultValue={inline?.cached?.background} placeholder="目前的处境、备选方案和时间范围" /></label>}
      {!inline && <fieldset><legend>解读方式</legend>
        {['bazi','liuyao'].map(value => <label className="mr-6 inline-flex min-h-11 items-center gap-2" key={value}>
          <input type="radio" name="method" checked={method===value} onChange={() => setMethod(value)} />{value==='bazi'?'八字':'六爻'}
        </label>)}
      </fieldset>}
    </>}
    {offer.code === 'REPORT_YEAR_2027' && <p>报告年份 · 2027 年（1 月至 12 月）</p>}
    {report && <label className="block">报告关注点（选填）<textarea name="focus" rows={2} maxLength={500} className={field} defaultValue={inline?.cached?.focus} /></label>}
    {!inline && (method === 'bazi' ? <ChartFields prefix="self" profile={profile} records={records} onPick={setPrimaryId} />
      : <label className="block">起卦方式<select className={field} name="hexagram"><option value="">按当前北京时间起卦</option>
        {hexagrams.map(row => <option key={row.id} value={row.id}>历史卦象 · #{row.id} {row.title}</option>)}
      </select></label>)}
    {pair && <>
      <ChartFields key={primaryId} prefix="partner" profile={null} records={records.filter(r => r.id !== primaryId)} />
      <label className="block"><input type="checkbox" name="consent" required /> 已获得对方授权，同意保存命盘并用于 AI 合盘。</label>
    </>}
    {trial && report && <>
      <div className="yf-total"><span>模拟金额</span><strong>{readingPrice(offer)}</strong></div>
      <DemoMethods method={simulation} onSelect={setSimulation} />
      <p>仅限 Stage 管理员。模拟支付不扣款，自动生成真实 AI 报告会产生模型费用。</p>
    </>}
    {available && !trial && <PaymentChoices offer={offer} selected={channel} onSelect={setChannel}/>}
    {available && <p>确认后将保存解读记录，个人档案保持不变。{report ? '支付确认后自动生成报告。' : '问题可在发送前修改。'}</p>}
    {error && <p role="alert">{error}</p>}
    {available ? <button className="btn btn-primary w-full" disabled={busy || (trial && report && !simulation)}>{busy?'正在准备…':trial && report?'模拟支付并生成报告':trial?'确认并开始体验':inline?'确认资料并付款':'确认资料，前往付款'}</button>
      : <Link href={report?'/membership':'/history'} className="btn btn-secondary w-full">使用已有权益</Link>}
    </fieldset>
  </form>;
}
