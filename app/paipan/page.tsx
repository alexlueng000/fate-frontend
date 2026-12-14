'use client';
import LunarDateField from '@/app/components/LunarDateField';
import BirthCity, { type BirthOptions } from '@/app/components/BirthCity';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput, Select as UiSelect } from '@/app/components/ui';


import { useState } from 'react';
import { savePreview, type StandaloneChart } from '@/app/lib/chat/standalone';
import { api } from '@/app/lib/api';
import { useRouter } from 'next/navigation';
import PaipanResult, { type ResultChart, type BirthSummary } from '@/app/components/charts/PaipanResult';
type Gender = '男' | '女';
type Calendar = 'gregorian' | 'lunar';

type Mingpan = ResultChart;



export default function Page() {
  const router = useRouter();

  // 表单
  const [gender, setGender] = useState<Gender>('男');
  const [birthOptions, setBirthOptions] = useState<BirthOptions>({});
  const [calendar, setCalendar] = useState<Calendar>('gregorian');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthplace, setBirthplace] = useState('');

  // 状态
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ chart: Mingpan; birth: BirthSummary; source: StandaloneChart } | null>(null);
  const mingpan = result?.chart;
  const birthSnapshot = result?.birth;

  const onSubmit = async () => {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const inputs = {
        gender, calendar, birth_date: birthDate, birth_time: birthTime, birthplace,
        ...birthOptions, leap_month: calendar === 'lunar' && !!birthOptions.leap_month,
      };
      const res = await fetch(api('/bazi/calc_paipan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.error) throw new Error(String(data.error));
      if (data.demo) setError(data.time_correction_note);
      if (!data.mingpan || !data.chart_digest) throw new Error(localizedText('preview_missing'));
      setResult({ chart: data.mingpan, birth: { gender, calendar, birthDate, birthTime, birthplace },
        source: { inputs, digest: data.chart_digest } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const goChat = () => {
    if (!result) return;
    try {
      router.push(savePreview(result.source));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <main className="reading-workspace min-h-full px-4 py-8 sm:p-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">

        {/* ===== 信息输入表单 ===== */}
        <details open={!mingpan}><summary className="mb-4 cursor-pointer py-3">{displayLabel(mingpan ? localizedText('ui_90e38a3c1979e0') : localizedText('ui_df94bd02f61774'))}</summary>
        <fieldset disabled={loading} onChangeCapture={() => { setResult(null); setError(null); }} className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] p-6 shadow border border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-stone-800">{localizedText('ui_e8df058725699a')}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_a752a7d8c127ff')}</label>
              <UiSelect
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-base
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
                onChange={(e) => { setCalendar(e.target.value as Calendar); setBirthDate(''); setBirthOptions({ ...birthOptions, leap_month: false, fold: null }); }}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-base
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              >
                <option value="gregorian">{localizedText('ui_a2f0d7d9b4e3cd')}</option>
                <option value="lunar">{localizedText('ui_f74db49d3d4652')}</option>
              </UiSelect>
            </div>

            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_1c54caca8ead92')}</label>
              {calendar === 'lunar' ? (
                <LunarDateField value={birthDate} leap={birthOptions.leap_month} onChange={(date, leap_month) => {
                  setBirthDate(date); setResult(null);
                  setBirthOptions({ ...birthOptions, leap_month, fold: null });
                }} />
              ) : <UiInput
                type="date"
                value={birthDate}
                onChange={e => { setBirthDate(e.target.value); setBirthOptions({...birthOptions, fold: null}); }}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-base
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />}
            </div>

            <div>
              <label className="text-sm text-stone-600">{localizedText('ui_7fad9cf97e21a0')}</label>
              <UiInput
                type="time"
                value={birthTime}
                onChange={e => { setBirthTime(e.target.value); setBirthOptions({...birthOptions, fold: null}); }}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-base
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm text-stone-600">{localizedText('ui_eea91051e49b97')}</label>
              <BirthCity value={birthplace} change={setBirthplace}
                options={birthOptions} update={options => { setBirthOptions(options); setResult(null); }} />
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
        </fieldset>
        </details>
        {error && <p role="alert" className="text-sm text-red-700">{displayLabel(error)}</p>}

        {mingpan && birthSnapshot && <PaipanResult key={JSON.stringify(mingpan)} chart={mingpan} birth={birthSnapshot} onReport={goChat} />}

      </div>
    </main>
  );
}
