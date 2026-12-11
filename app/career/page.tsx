'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Input as UiInput, Textarea as UiTextarea } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { buildCareerTaskHref, buildCareerBaziPrompt, createCareerTaskContext, savePendingCareerBaziPrompt, saveCareerTaskContext, type CareerTaskMode } from '@/app/lib/tasks/career';
import { trackEvent } from '@/app/lib/analytics/track';
import { ContextDrawer } from '@/app/components/consultation/primitives';

const EXAMPLES = ['我想找到更适合自己的职业方向', '现在的工作没有成长，下一步怎么走？', '收到一个新 offer，我该考虑哪些条件？'];

export default function CareerTaskPage() {
  const router = useRouter();
  const loading = useRouteGuard(true, false);
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState('');
  const [currentSituation, setSituation] = useState('');
  const [options, setOptions] = useState('');
  const [timeframe, setTimeframe] = useState('未来 30 天');
  const [mode, setMode] = useState<CareerTaskMode>('bazi');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (!loading) trackEvent('career_triage_view'); }, [loading]);
  useEffect(() => {
    if (step > 0) document.getElementById('career-step-title')?.focus();
  }, [step]);

  function next() {
    if (topic.trim().length < 4) { setError(localizedText('ui_8c8bab6d058304')); return; }
    if (step === 1 && mode === 'liuyao' && !options.trim()) { setError(localizedText('ui_4457c4929745da')); return; }
    setError(''); setStep(step + 1);
  }
  function start() {
    if (starting) return;
    setStarting(true);
    const draft = { mode, topic, currentSituation, options, timeframe };
    saveCareerTaskContext(createCareerTaskContext(draft));
    if (mode === 'bazi') savePendingCareerBaziPrompt(buildCareerBaziPrompt(draft));
    trackEvent('career_triage_submit', { payload: { mode, has_topic: true, has_current_situation: Boolean(currentSituation.trim()), has_options: Boolean(options.trim()) } });
    router.push(buildCareerTaskHref(draft));
  }
  if (loading) return <main className="consult-page" aria-busy="true">{localizedText('ui_49eef1e1a31325')}</main>;
  return <main className="consult-page">
    <Link href="/dashboard" className="mb-8 inline-flex min-h-11 items-center gap-2 text-sm text-[var(--color-text-secondary)]"><ArrowLeft size={16} />{localizedText('ui_d66f4359dae371')}</Link>
    <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
      <p className="consult-eyebrow !mb-0">{localizedText('ui_5f63176b84252f')}</p>
      <span className="text-sm text-[var(--color-text-muted)]">{step + 1} / 3</span>
    </div>
    <ol aria-label={localizedText('ui_f01267b7c7ec34')} className="my-6 flex gap-6 text-sm">
      {['说说问题', '补充背景', '确认开始'].map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined} className={index === step ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}>{displayLabel(label)}</li>)}
    </ol>
    {step === 0 && <section>
      <h1 id="career-step-title" tabIndex={-1}>{localizedText('ui_0d77a9f42a4101')}<br />{localizedText('ui_a0a1663c027ce5')}</h1>
      <p className="my-5 leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_1527fb2f3cd57a')}</p>
      <label htmlFor="career-question" className="mb-2 block text-sm">{localizedText('ui_6f4a55b70d8fdc')}<span className="text-[var(--color-primary)]">{localizedText('ui_11da9dc4428537')}</span></label>
      <UiTextarea id="career-question" className="consult-field" rows={4} maxLength={400} value={topic} onChange={e => setTopic(e.target.value)} placeholder={localizedText('ui_d393067d38ce23')} aria-describedby={error ? 'career-error' : undefined} />
      <p className="mt-5 mb-3 text-sm text-[var(--color-text-muted)]">{localizedText('ui_fb99ff3f7fbc9c')}</p>
      <div className="grid gap-2">{EXAMPLES.map(question => <UiButton variant="plain" type="button" key={question} onClick={() => { setTopic(question); document.getElementById('career-question')?.focus(); }} className="consult-secondary text-left text-sm">{displayLabel(question)}</UiButton>)}</div>
    </section>}
    {step === 1 && <section>
      <h1 id="career-step-title" tabIndex={-1}>{localizedText('ui_a47b75ed37e2d5')}</h1>
      <p className="my-5 leading-7 text-[var(--color-text-secondary)]">{displayLabel(topic)}</p>
      <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">{localizedText('ui_b22fe6cfaeb75c')}</legend>
        {([{ value: 'bazi', title: localizedText('ui_95c2914446097b'), text: localizedText('ui_0dcab27f799974') }, { value: 'liuyao', title: localizedText('ui_0aa71228637b7a'), text: localizedText('ui_78b16e2b8414de') }] as const).map(item => <label key={item.value} className={`cursor-pointer border p-5 ${mode === item.value ? 'border-[var(--color-primary)] bg-[var(--color-bg-alt)]' : 'border-[var(--color-border)]'}`}>
          <UiChoiceInput type="radio" name="career-mode" value={item.value} checked={mode === item.value} onChange={() => setMode(item.value)} className="mr-2 accent-[var(--color-primary)]" />{displayLabel(item.title)}<p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(item.text)}</p>
        </label>)}
      </fieldset>
      <label className="mt-6 block"><span className="mb-2 block text-sm">{localizedText('ui_5024f37f0b9fba')}</span><UiTextarea rows={3} maxLength={1200} className="consult-field" value={currentSituation} onChange={e => setSituation(e.target.value)} placeholder={localizedText('ui_de1fb0a084aea3')} /></label>
      <label className="mt-5 block"><span className="mb-2 block text-sm">{localizedText('ui_dff4fa4036fa2b')}{displayLabel(mode === 'liuyao' ? localizedText('ui_94b33f6aadc1fd') : localizedText('ui_968333deb09556'))}</span><UiTextarea rows={2} maxLength={800} className="consult-field" value={options} onChange={e => setOptions(e.target.value)} placeholder={localizedText('ui_cff97c37c64563')} /></label>
      <label className="mt-5 block"><span className="mb-2 block text-sm">{localizedText('ui_a60ee2247cc4c9')}</span><UiInput className="consult-field" maxLength={100} value={timeframe} onChange={e => setTimeframe(e.target.value)} placeholder={localizedText('ui_4a62308fb761eb')} /></label>
    </section>}
    {step === 2 && <section>
      <h1 id="career-step-title" tabIndex={-1}>{localizedText('ui_91bf0464704004')}</h1>
      <p className="my-6 text-xl leading-8">{displayLabel(topic)}</p>
      <dl className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
        {[['解读方向', mode === 'bazi' ? '八字 · 长期方向' : '六爻 · 具体事项'], ['当前背景', currentSituation || '未补充'], ['机会或选项', options || '未指定'], ['关注时间', timeframe || '未指定']].map(([label, value]) => <div key={label} className="grid grid-cols-[100px_1fr] gap-4 py-4"><dt className="text-sm text-[var(--color-text-muted)]">{displayLabel(label)}</dt><dd className="whitespace-pre-wrap break-words leading-7">{displayLabel(value)}</dd></div>)}
      </dl>
      <p className="mt-5 text-sm leading-7 text-[var(--color-text-secondary)]">{displayLabel(mode === 'bazi' ? localizedText('ui_3dbb6ab1e6a5e3') : localizedText('ui_71fd7338d31482'))} {localizedText('ui_1cb3960ccb1b4a')}</p>
      <ContextDrawer title={localizedText('ui_31b6dcbe8cf156')} description={localizedText('ui_1f2ba48daf1982')} trigger={<UiButton variant="plain" className="mt-4 consult-secondary">{localizedText('ui_fa406f4bae4226')}</UiButton>}>
        <ol className="space-y-5 leading-7"><li>{localizedText('ui_8cbe32be38a97f')}</li><li>{localizedText('ui_df887eccbaa8b1')}</li><li>{localizedText('ui_29f29cec6190e2')}</li><li>{localizedText('ui_d78f9dc9301654')}</li></ol>
        <p className="mt-6 text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_d6571d09ba0856')}</p>
      </ContextDrawer>
    </section>}
    {error && <p id="career-error" role="alert" className="mt-4 text-[var(--color-primary)]">{displayLabel(error)}</p>}
    <div className="mt-8 flex items-center justify-between gap-4">
      {step > 0 ? <UiButton variant="plain" className="consult-secondary" onClick={() => { setError(''); setStep(step - 1); }}>{localizedText('ui_da336fdc0dbd18')}</UiButton> : <Link href="/panel" className="text-sm underline underline-offset-4">{localizedText('ui_b3416522b4172f')}</Link>}
      <UiButton variant="plain" className="consult-primary inline-flex items-center gap-3" disabled={starting || (step === 0 && topic.trim().length < 4)} onClick={step === 2 ? start : next}>{displayLabel(starting ? localizedText('ui_cd3cc17b06d314') : step === 2 ? (mode === 'bazi' ? localizedText('ui_c10c2cd29be952') : localizedText('ui_dc7c4177667063')) : localizedText('ui_7c9691192f1b73'))}<ArrowRight size={16} /></UiButton>
    </div>
  </main>;
}
