'use client';

import Link from 'next/link';
import { useUser } from '@/app/lib/auth';
import { useEffect, useState, type FormEvent } from 'react';
import { api, authHeaders, dailyLabels, getJSON, postJSON, type DailyBucket } from '@/app/lib/api';

type Policy = Record<DailyBucket, number> & { user_ids?: number[] | null };
type Config = { version: number; value_json: Policy };
const buckets = Object.keys(dailyLabels) as DailyBucket[];
const field = 'mt-2 block w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-3';

export default function DailyQuotaConfig() {
  const { user } = useUser();
  if (!user?.is_admin) return <main className="p-8">请使用管理员账号登录后查看。</main>;
  return <DailyQuotaForm key={user.id} />;
}

function DailyQuotaForm() {
  const [data, setData] = useState<Config>();
  const [all, setAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let alive = true;
    getJSON<Config>(api('/admin/config?key=daily_quota'), { headers: authHeaders() })
      .then(config => {
        if (alive) { setData(config); setAll(config.value_json.user_ids == null); }
      }).catch(() => { if (alive) setNotice('无法读取配置，请确认管理员权限及每日额度迁移状态。'); });
    return () => { alive = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || saving) return;
    const fields = new FormData(event.currentTarget);
    const ids = String(fields.get('ids') || '').split(/[，,\s]+/).filter(Boolean);
    if (!all && (ids.length > 1000 || ids.some(i => !/^[1-9]\d*$/.test(i) || !Number.isSafeInteger(Number(i))))) {
      setNotice('请输入最多 1000 个有效账户 ID。'); return;
    }
    const value_json = { ...data.value_json, user_ids: all ? null : [...new Set(ids.map(Number))] };
    for (const key of buckets) value_json[key] = Number(fields.get(key));
    setSaving(true); setNotice('');
    try {
      const result = await postJSON<{ version: number }>(api('/admin/config/save'),
        { key: 'daily_quota', value_json }, { headers: authHeaders() });
      setData({ version: result.version, value_json });
      setNotice('已保存。新请求将使用此配置。');
    } catch { setNotice('未能确认保存结果，请刷新核对。'); }
    finally { setSaving(false); }
  }

  return <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
    <Link href="/admin" className="underline">返回管理后台</Link>
    <h1 className="font-serif text-3xl">每日免费次数</h1>
    <p>每天北京时间 0 点恢复，所有设备共享。调整上限不会清空今日已用次数，也不会更改原有余额或专业解读权益。</p>
    {data ? <form onSubmit={save}>
      <fieldset disabled={saving} className="space-y-6">
        <legend className="mb-4">当前版本 v{data.version}</legend>
        <div className="grid gap-4 sm:grid-cols-3">{buckets.map(key =>
          <label key={key}>{dailyLabels[key]}<input name={key} className={field} type="number" min={0} max={10000} step={1} required defaultValue={data.value_json[key]} /></label>
        )}</div>
        <label className="block"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> 对全部登录账户启用</label>
        <label hidden={all}>试用账户 ID
          <textarea className={field} name="ids" defaultValue={data.value_json.user_ids?.join(', ')} />
          <span className="text-sm">用逗号分隔。留空则只做对照记录，所有账户继续使用原规则。</span>
        </label>
        <button type="submit" className="btn btn-primary">{saving ? '正在保存…' : '保存配置'}</button>
      </fieldset>
    </form> : !notice && <p>正在读取配置…</p>}
    {notice && <p role="status">{notice}</p>}
  </main>;
}
