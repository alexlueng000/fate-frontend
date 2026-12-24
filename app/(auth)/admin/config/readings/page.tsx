'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';
import { useUser } from '@/app/lib/auth';

const products = [
  ['READING_24H_V1','单问题深度解读'],
  ['REPORT_CAREER_V1','事业专项报告'], ['REPORT_LOVE_V1','感情专项报告'],
  ['REPORT_PAIR_V1','双人合盘'], ['REPORT_YEAR_2027','2027 年度报告'], ['REPORT_BOOK_V1','个人完整命书'],
  ['READING_QUICK_V1','历史服务 · 一事一问（停止新购）'],
];
type Prompt = { edition?: number; content: string; guidance: string; keywords: string; followup?: string };
type Config = { version: number; current: Prompt; recommended: Prompt; sections: string[]; limits: number[] | null;
  revisions: { version: number; editor_id: number | null; created_at: string; comment: string }[] };
const field = 'mt-2 block w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-3 text-base leading-7';
const button = 'min-h-11 rounded-xl border border-[var(--color-border)] px-4 text-sm hover:underline disabled:opacity-50';

export default function ReadingPrompts() {
  const { user } = useUser();
  const [code, setCode] = useState(products[0][0]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!user?.is_admin) return <main className="p-8">请使用管理员账号登录后查看。</main>;
  return <main className="mx-auto max-w-5xl px-4 py-8">
    <Link href="/admin" className="text-sm underline">返回管理后台</Link>
    <h1 className="mt-6 font-serif text-3xl">付费解读提示词</h1>
    <p className="my-4 text-sm leading-7">发布后，新生成的报告和下一次问答使用新版本。已生成的报告保持原样。管理员体验与正式购买共用配置。</p>
    <label className="block font-medium">选择服务
      <select className={field} disabled={busy} value={code} onChange={e => {
        if (dirty && !window.confirm('切换服务会放弃未发布的修改，继续吗？')) return;
        setDirty(false); setCode(e.target.value);
      }}>{products.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select>
    </label>
    <Editor key={code} code={code} busy={busy} setBusy={setBusy} dirty={dirty} setDirty={setDirty} />
  </main>;
}

function Editor({ code, busy, setBusy, dirty, setDirty }: { code: string; busy: boolean; dirty: boolean;
  setBusy: (b: boolean) => void; setDirty: (b: boolean) => void }) {
  const endpoint = api('/admin/reading-prompts/'+code);
  const [config, setConfig] = useState<Config>();
  const [draft, setDraft] = useState<Prompt>();
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string[]>();
  const [revision, bump] = useState(0);
  const question = code.startsWith('READING_');
  useEffect(() => {
    let alive = true;
    getJSON<Config>(endpoint, {headers:authHeaders()}).then(value => {
      if (!alive) return;
      setConfig(value); setDraft({...value.recommended,...value.current}); setError('');
    }).catch(e => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [endpoint, revision]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!config || !draft) return <p className="mt-5" role="status">{error || '正在读取配置…'}
    {error && <button className={button} onClick={() => bump(n=>n+1)}>重新加载</button>}</p>;
  const current = config;
  const value = draft;
  function edit(patch: Partial<Prompt>) {
    setDraft({...value,...patch}); setDirty(true); setNotice('');
    if (patch.keywords !== undefined) setPreview(undefined);
  }
  async function publish(restore?: number) {
    const message = restore ? '恢复 v'+restore+' 会替换当前配置及未保存的草稿，继续吗？' : '发布到当前环境？新请求将立即使用本次配置。';
    if (!window.confirm(message)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const url = restore ? endpoint+'/restore/'+restore+'?expected_version='+current.version : endpoint;
      const result = await postJSON<{version:number}>(url, restore ? {} : {
        ...value, expected_version:current.version, comment,
      }, {headers:authHeaders()});
      setNotice('已发布 v'+result.version); setDirty(false); setComment(''); setPreview(undefined);
      setConfig(undefined); bump(n=>n+1);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function retrieve(kind: string) {
    setBusy(true); setError(''); setPreview(undefined);
    try {
      const query = new URLSearchParams({kind,keywords:value.keywords});
      const result = await getJSON<{passages:string[]}>(endpoint+'/preview?'+query, {headers:authHeaders()});
      setPreview(result.passages);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <fieldset disabled={busy} className="mt-6 min-w-0 space-y-5 text-sm leading-6">
    <div className="rounded-2xl bg-[var(--color-bg-alt)] p-4">
      <p>当前 v{config.version} · {config.current.edition===2?'新版已启用':'旧版生效中，新增字段预填推荐值'} {dirty && ' · 草稿未发布'}</p>
      {question && <p>首答至少 {code==='READING_24H_V1'?'300 字，保留「### 核心观察」「### 分析依据」「### 现实建议」三个独立标题':'80 字'}，追问至少 40 字。</p>}
      {config.limits && <p>目标 {config.limits[0].toLocaleString()}–{config.limits[1].toLocaleString()} 字，每节至少 {config.limits[2]} 字。以下标题由系统按批次添加，请勿自行改名。<br/>{config.sections.join(' · ')}</p>}
      <details className="mt-2"><summary className="cursor-pointer">查看当前生效原文</summary>
        <p className="whitespace-pre-wrap break-words">{[config.current.guidance, config.current.content, config.current.followup].filter(Boolean).join('\n\n')}</p></details>
    </div>
    <div className="flex flex-wrap gap-3">
      <button className={button} onClick={() => { if (!dirty || window.confirm('用推荐模板替换当前草稿？')) edit(config.recommended); }}>载入推荐模板</button>
      <button className={button} disabled={!dirty} onClick={() => {setDraft({...config.recommended,...config.current}); setDirty(false); setComment(''); setPreview(undefined);}}>放弃草稿</button>
    </div>
    <label className="block">{question?'首次回答提示词':'报告写作提示词'}
      <textarea className={field} rows={9} maxLength={12000} value={draft.content} onChange={e=>edit({content:e.target.value})}/></label>
    {question && <label className="block">追问提示词<textarea className={field} rows={4} maxLength={4000} value={draft.followup || ''} onChange={e=>edit({followup:e.target.value})}/></label>}
    <label className="block">解读原则与边界（仅本商品）<textarea className={field} rows={6} maxLength={4000} value={draft.guidance} onChange={e=>edit({guidance:e.target.value})}/></label>
    <label className="block">知识库检索关键词<input maxLength={200} className={field} value={draft.keywords} onChange={e=>edit({keywords:e.target.value})}/></label>
    <div className="space-y-2">
      <p>预览只检索关键词，不调用 AI。实际生成时还会结合命盘特征或具体问题。</p>
      <button className={button} disabled={!draft.keywords.trim()} onClick={()=>void retrieve('bazi')}>预览八字资料</button>
      {question && <button className={button+' ml-2'} disabled={!draft.keywords.trim()} onClick={()=>void retrieve('liuyao')}>预览六爻资料</button>}
      {preview?.length===0 && <p role="status">未检索到资料，请核对关键词或知识库索引。</p>}
      {preview?.map(p=><p key={p} className="break-words rounded-lg border p-3">{p}</p>)}
    </div>
    <label className="block">修改说明<input className={field} maxLength={255} value={comment} onChange={e=>setComment(e.target.value)}/></label>
    <button className="btn btn-primary" disabled={(!dirty && config.current.edition===2) || !draft.content.trim() || !draft.keywords.trim() || !draft.guidance.trim() || (question && !draft.followup?.trim())} onClick={()=>void publish()}>保存并发布</button>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error} 请先复制草稿，再刷新核对版本。</p>}
    <h2 className="font-serif text-xl">版本记录</h2>
    {config.revisions.length===0 && <p>首次发布时自动备份当前版本。</p>}
    {config.revisions.map(r=><div className="flex items-center justify-between gap-3 border-t py-3" key={r.version}>
      <span className="min-w-0 break-words">v{r.version} · {r.created_at.replace('T',' ')} · {r.editor_id?'管理员 #'+r.editor_id:'系统'}<br/>{r.comment}</span>
      {r.version!==config.version && <button className={button+' shrink-0'} onClick={()=>void publish(r.version)}>恢复 v{r.version}</button>}
    </div>)}
  </fieldset>;
}
