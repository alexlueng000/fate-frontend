'use client';

import { useEffect, useRef, useState } from 'react';
import { readEntry, clearEntry } from '@/app/lib/reading-entry';
import { useUser } from '@/app/lib/auth';
import ReactMarkdown from 'react-markdown';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';

type Status = 'RUNNING' | 'READY' | 'RETRY' | 'NEW';
type Summary = { trial?: boolean; order_id: number; name: string; status: Status; conversation_id: number };
type Detail = { focus?: string; partner_id?: number; personalized?: boolean; status: Status; body?: string; partners?: { id: number; title: string }[] };
const labels = { RUNNING: '生成中', READY: '查看报告', RETRY: '重新生成', NEW: '待生成' };

export function ReportArchive({ conversationId, revision, focusOrder }: { conversationId?: number; revision: number; focusOrder?: number }) {
  const [reports, setReports] = useState<Summary[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const query = conversationId ? '?conversation_id=' + conversationId : '';
    getJSON<Summary[]>(api('/consultations/reports/my/list' + query), { headers: authHeaders() })
      .then(items => { if (alive) { setReports(items); setFailed(false); } })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [conversationId, revision]);
  if (failed) return <p role="alert">报告列表暂时不可用，请刷新重试，勿重复购买。</p>;
  if (!reports.length) return null;
  return <section className="mb-6 rounded-2xl border border-[var(--color-border)] p-5">
    <h2 className="mb-3 font-serif text-xl">我的报告</h2>
    {reports.map(item => <Report key={item.order_id} item={item} focus={item.order_id === focusOrder} />)}
  </section>;
}

function ReportChapters({body}: {body:string}) {
  const parts = body.split(/^###\s+(.+)$/gm);
  const markdown = (content:string) => <ReactMarkdown skipHtml disallowedElements={['img']}>{content}</ReactMarkdown>;
  if (parts.length < 5) return markdown(body);
  return <>
    {parts[0].trim() && markdown(parts[0])}
    {parts.map((title, index) => index % 2 === 1 && (
      <details key={index} open={index === 1} className="border-b border-[var(--color-border)] py-3">
        <summary className="cursor-pointer font-medium">{title}</summary>
        <div className="pt-3">{markdown(parts[index + 1])}</div>
      </details>
    ))}
  </>;
}

function Report({ item, focus }: { item: Summary; focus: boolean }) {
  const url = api('/consultations/reports/' + item.order_id);
  const [open, setOpen] = useState(focus);
  const [detail, setDetail] = useState<Detail>();
  const { user } = useUser();
  const [context, setContext] = useState('');
  const [partner, setPartner] = useState('');
  const picked = useRef(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => { if (focus) setOpen(true); }, [focus]);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const result = await getJSON<Detail>(url, { headers: authHeaders() });
        if (!alive) return;
        const draft = focus && !picked.current ? readEntry(user?.id, item.conversation_id) : undefined;
        if (!picked.current && result.focus != null) setContext(result.focus);
        if (!picked.current && result.partner_id && result.partners?.some(row => row.id === result.partner_id)) {
          setPartner(String(result.partner_id));
          setConsent(true);
        } else if (draft?.code === 'REPORT_PAIR_V1'  && result.partners?.some(row => row.id === draft.partner)) {
          setPartner(String(draft.partner));
          setConsent(true);
        }
        setDetail(result);
        if (result.status === 'RUNNING') timer = setTimeout(load, 4000);
      } catch { if (alive) setError('无法确认报告状态，请重新打开。'); }
    };
    setError('');
    void load();
    return () => { alive = false; clearTimeout(timer); };
  }, [url, open, version, focus, item.conversation_id, user?.id]);

  async function generate() {
    setBusy(true);
    setError('');
    try {
      await postJSON(url, {
        ...(partner ? { partner_id: Number(partner), consent } : {}),
        ...(detail?.personalized ? { focus: context.trim() } : {}),
      }, { headers: authHeaders() });
      if (partner) clearEntry(user?.id, item.conversation_id);
      setDetail({ status: 'RUNNING' });
      setVersion(n => n + 1);
    } catch { setError('未能确认生成状态，请重新打开报告查看，无需重复购买。'); }
    finally { setBusy(false); }
  }

  return <div className="border-t border-[var(--color-border)] py-3">
    <button className="flex min-h-11 w-full items-center justify-between gap-3 text-left" aria-expanded={open}
      onClick={() => { setOpen(!open); if (!open) setDetail(undefined); }}>
      <span>{item.name} <small>{item.trial ? '管理员体验' : '订单'} #{item.order_id}</small></span>
      <span className="shrink-0 text-[var(--color-primary)]">{open ? '收起' : labels[detail?.status ?? item.status]}</span>
    </button>
    {open && <div className="space-y-4 py-3 leading-7">
      {focus && item.trial && <p className="text-sm">Stage 模拟支付成功 · 实际扣款 ¥0.00</p>}
      {error ? <p role="alert">{error}</p> : !detail ? <p>读取中…</p> :
        detail.status === 'READY' ? <article className="space-y-3 break-words [&_h3]:pt-4 [&_h3]:font-bold">
          <ReportChapters body={detail.body || ''} />
          <p className="text-sm">AI 解读仅供文化交流和自我反思。</p></article> :
        detail.status === 'RUNNING' ? <p role="status">正在生成，可以离开，稍后从我的权益回看。</p> : <>
          {detail.status === 'RETRY' && <p>上次未生成完整报告，可以免费重试。</p>}
          {detail.personalized && <label className="block">最想了解的事（选填）
            <textarea maxLength={500} rows={3} value={context} onChange={e=>setContext(e.target.value)}
              className="mt-2 block w-full rounded-lg border bg-transparent p-3"
              placeholder="可以说明当前处境和最在意的选择。请勿填写姓名、联系方式等隐私信息。" />
          </label>}
          {detail.partners && <>
            <label className="block">第二份八字记录
              <select className="mt-2 block w-full rounded-lg border bg-transparent p-3" value={partner}
                onChange={e => { picked.current = true; setPartner(e.target.value); setConsent(false); }}>
                <option value="">请选择另一人的八字记录</option>
                {detail.partners.map(p => <option key={p.id} value={p.id}>#{p.id} {p.title}</option>)}
              </select>
            </label>
            {!detail.partners.length && <p>请先经对方同意，保存另一份完整的八字记录。</p>}
            <label className="block"><input type="checkbox" checked={consent} onChange={e => { picked.current = true; setConsent(e.target.checked); }} /> 已获对方授权，将两份命盘用于 AI 合盘。生成后不能更换对象。</label>
          </>}
          <button className="btn btn-primary" disabled={busy || (!!detail.partners && (!partner || !consent))} onClick={generate}>
            {busy ? '提交中…' : '生成报告'}</button>
        </>}
    </div>}
  </div>;
}
