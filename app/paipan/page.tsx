'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput, Select as UiSelect } from '@/app/components/ui';


import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PaipanResult, { type ResultChart, type BirthSummary } from '@/app/components/charts/PaipanResult';
type Gender = '男' | '女';
type Calendar = 'gregorian' | 'lunar';

type Mingpan = ResultChart;

const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

export default function Page() {
  const router = useRouter();

  // 表单
  const [gender, setGender] = useState<Gender>('男');
  const [calendar, setCalendar] = useState<Calendar>('gregorian');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthplace, setBirthplace] = useState('');

  // 状态
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [birthSnapshot, setBirthSnapshot] = useState<BirthSummary | null>(null);
  const [mingpan, setMingpan] = useState<Mingpan | null>(null);

  // 提交到后端进行排盘
  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      // ✅ 如果配置了 NEXT_PUBLIC_API_BASE，就用它直连后端；
      // ✅ 否则默认走同域反代的 /api 前缀（Nginx -> 127.0.0.1:8000）
      const endpoint = API_BASE
        ? `${API_BASE}/bazi/calc_paipan`
        : `/api/bazi/calc_paipan`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gender,
          calendar,
          birth_date: birthDate,
          birth_time: birthTime,
          birthplace,
          use_true_solar: true,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.error) throw new Error(String(data.error));
      setBirthSnapshot({ gender, calendar, birthDate, birthTime, birthplace });
      setMingpan(data.mingpan || null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  // 跳到 /chat：只存命盘，立刻跳转。/chat 页面会显示“正在解读中…”并调用 /chat/start
  const goChat = () => {
    if (!mingpan) {
      alert(localizedText('ui_54214d13211eae'));
      return;
    }
    try {
      sessionStorage.setItem('paipan', JSON.stringify(mingpan));
      // 清掉旧的会话（可选，避免串会话）
      sessionStorage.removeItem('conversation_id');
      sessionStorage.removeItem('bootstrap_reply');
      router.push('/chat');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <main className="reading-workspace min-h-full px-4 py-8 sm:p-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">

        {/* ===== 信息输入表单 ===== */}
        <details open={!mingpan}><summary className="mb-4 cursor-pointer py-3">{displayLabel(mingpan ? localizedText('ui_90e38a3c1979e0') : localizedText('ui_df94bd02f61774'))}</summary>
        <div className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] p-6 shadow border border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-stone-800">{localizedText('ui_e8df058725699a')}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_a752a7d8c127ff')}</label>
              <UiSelect
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              >
                <option value="男">{localizedText('ui_4e79758a990062')}</option>
                <option value="女">{localizedText('ui_0ab4610b9257c2')}</option>
              </UiSelect>
            </div>

            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_6c48e44179a8af')}</label>
              <UiSelect
                value={calendar}
                onChange={(e) => setCalendar(e.target.value as Calendar)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              >
                <option value="gregorian">{localizedText('ui_a2f0d7d9b4e3cd')}</option>
                <option value="lunar">{localizedText('ui_f74db49d3d4652')}</option>
              </UiSelect>
            </div>

            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_1c54caca8ead92')}</label>
              <UiInput
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>

            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_7fad9cf97e21a0')}</label>
              <UiInput
                type="time"
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm text-stone-600">{localizedText('ui_eea91051e49b97')}</label>
              <UiInput
                type="text"
                value={birthplace}
                onChange={(e) => setBirthplace(e.target.value)}
                placeholder={localizedText('ui_a6a0ccd320f9a7')}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-start">
            <UiButton variant="plain"
              onClick={onSubmit}
              disabled={loading || !birthDate || !birthTime || !birthplace}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-medium text-white
                        shadow hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed"
            >
              {displayLabel(loading ? localizedText('ui_1b7d5b1a9315fc') : localizedText('ui_f0efcd760a42ad'))}
            </UiButton>
          </div>
        </div>


        </details>
        {error && <p role="alert" className="text-sm text-red-700">{displayLabel(error)}</p>}

        {mingpan && birthSnapshot && <PaipanResult key={JSON.stringify(mingpan)} chart={mingpan} birth={birthSnapshot} onReport={goChat} />}

      </div>
    </main>
  );
}
