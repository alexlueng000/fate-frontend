'use client';
import LunarDateField from '@/app/components/LunarDateField';
import BirthCity, { type BirthOptions } from '@/app/components/BirthCity';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput, Select as UiSelect } from '@/app/components/ui';


import Image from 'next/image';
import styles from './BirthWelcome.module.css';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CalendarDays, Loader2, ShieldCheck } from 'lucide-react';

import { startGuestAnalysis } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { getGuestSessionId } from '@/app/lib/guestSession';

type Gender = 'male' | 'female';
type CalendarType = 'solar' | 'lunar';
type FieldErrors = Partial<Record<'birthDate' | 'birthTime' | 'birthLocation', string>>;

export default function GuestAnalysisStartPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [birthOptions, setBirthOptions] = useState<BirthOptions>({});
  const [gender, setGender] = useState<Gender>('female');
  const [calendarType, setCalendarType] = useState<CalendarType>('solar');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthLocation, setBirthLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    trackEvent('guest_analysis_start_view', { payload: { entry: 'analysis_start' } });
  }, []);

  const canSubmit = useMemo(() => {
    return birthDate.trim() && birthTime.trim() && birthLocation.trim() && !submitting;
  }, [birthDate, birthLocation, birthTime, submitting]);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!birthDate) next.birthDate = localizedText('ui_06563618325737');
    if (!birthTime) next.birthTime = localizedText('ui_75ef597332ac02');
    if (!birthLocation.trim()) next.birthLocation = localizedText('ui_f438a1071e3914');
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nextErrors = validate();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError(localizedText('ui_f5a4777b5532dd'));
      return;
    }

    setSubmitting(true);
    trackEvent('guest_analysis_submit', {
      payload: { calendar_type: calendarType, has_display_name: Boolean(displayName.trim()) },
    });
    try {
      const result = await startGuestAnalysis({
        guest_session_id: getGuestSessionId(),
        display_name: displayName.trim() || null,
        gender,
        calendar_type: calendarType,
        birth_date: birthDate,
        birth_time: birthTime.length === 5 ? `${birthTime}:00` : birthTime,
        ...birthOptions, leap_month: calendarType === 'lunar' && !!birthOptions.leap_month,
        birth_location: birthLocation.trim(),
      });

      trackEvent('guest_analysis_created', {
        payload: { public_id: result.public_id, status: result.status },
      });
      router.push(`/analysis/result/${result.public_id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : localizedText('ui_6f783717019ebd');
      setError(message);
      trackEvent('guest_analysis_create_failed', {
        payload: { error: message.slice(0, 120) },
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <Image src="/images/companion/watercolor.png" alt="" fill priority sizes="100vw" className={styles.backdrop} />
      <div className={styles.layout}>
        <section className={styles.invitation}>
          <p className="text-sm text-[var(--color-text-muted)]">{localizedText('ui_d0c567eeb82223')}</p>
          <h1
            className={styles.title}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_ea070245691103')}<br />{localizedText('ui_76a1ba3822494e')}</h1>
          <p className={styles.description}>
            {localizedText('ui_be369e5156d9af')}</p>

          <div className={styles.notes}>
            <div className="flex gap-3">
              <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                {localizedText('ui_adb7e82984c137')}</p>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                {localizedText('ui_2eda8cda2d4315')}</p>
            </div>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          className={styles.form}
        >
          <div className={styles.formHeader}>
            <h2
              className="text-xl font-medium text-[var(--color-text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {localizedText('ui_c843c1eaa5cdce')}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
              {localizedText('ui_22c62df36463b6')}</p>
          </div>

          <div className={styles.fields}>
            <div>
              <label htmlFor="display-name" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                {localizedText('ui_27521b16c728ef')}</label>
              <UiInput
                id="display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="input"
                placeholder={localizedText('ui_394680d3cea193')}
                maxLength={64}
              />
            </div>

            <div>
              <span className="mb-3 block text-sm text-[var(--color-text-secondary)]">{localizedText('ui_a752a7d8c127ff')}</span>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={localizedText('ui_a752a7d8c127ff')}>
                {[
                  ['female', '女'],
                  ['male', '男'],
                ].map(([value, label]) => {
                  const selected = gender === value;
                  return (
                    <UiButton variant="plain"
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setGender(value as Gender)}
                      className={`min-h-[48px] border px-4 py-3 text-sm transition-colors ${
                        selected
                          ? 'border-[var(--color-primary)] bg-[color-mix(in_oklch,var(--color-primary)_8%,var(--color-bg-card))] text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                      }`}
                    >
                      {displayLabel(label)}
                    </UiButton>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="calendar-type" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                {localizedText('ui_6c48e44179a8af')}</label>
              <UiSelect
                id="calendar-type"
                value={calendarType}
                onChange={(event) => { setCalendarType(event.target.value as CalendarType); setBirthDate(''); setBirthOptions({ ...birthOptions, leap_month: false, fold: null }); }}
                className="input"
              >
                <option value="solar">{localizedText('ui_a2f0d7d9b4e3cd')}</option>
                <option value="lunar">{localizedText('ui_f74db49d3d4652')}</option>
              </UiSelect>
            </div>

            <div className={styles.dateTime}>
              <div>
                <label htmlFor="birth-date" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                  {localizedText('ui_1c54caca8ead92')}</label>
                {calendarType === 'lunar' ? (
                  <LunarDateField value={birthDate} leap={birthOptions.leap_month} onChange={(date, leap_month) => {
                    setBirthDate(date); if (date) setFieldErrors(prev => ({...prev, birthDate: undefined}));
                    setBirthOptions({ ...birthOptions, leap_month, fold: null });
                  }} />
                ) : <UiInput
                  id="birth-date"
                  type="date"
                  value={birthDate}
                  onChange={(event) => {
                    setBirthDate(event.target.value); setBirthOptions({ ...birthOptions, fold: null });
                    setFieldErrors((prev) => ({ ...prev, birthDate: undefined }));
                  }}
                  className="input"
                  aria-invalid={Boolean(fieldErrors.birthDate)}
                />}
                {fieldErrors.birthDate && (
                  <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                    {displayLabel(fieldErrors.birthDate)}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="birth-time" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                  {localizedText('ui_7fad9cf97e21a0')}</label>
                <UiInput
                  id="birth-time"
                  type="time"
                  value={birthTime}
                  onChange={(event) => {
                    setBirthTime(event.target.value); setBirthOptions({ ...birthOptions, fold: null });
                    setFieldErrors((prev) => ({ ...prev, birthTime: undefined }));
                  }}
                  className="input"
                  aria-invalid={Boolean(fieldErrors.birthTime)}
                />
                {fieldErrors.birthTime && (
                  <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                    {displayLabel(fieldErrors.birthTime)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="birth-location" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                {localizedText('ui_99df1814c8f0f5')}</label>
              <BirthCity value={birthLocation} change={v => { setBirthLocation(v); setFieldErrors(prev => ({...prev, birthLocation: undefined})); }}
                options={birthOptions} update={setBirthOptions} />
              {fieldErrors.birthLocation && (
                <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                  {displayLabel(fieldErrors.birthLocation)}
                </p>
              )}
            </div>

            {error && (
              <div
                className="border border-[color-mix(in_oklch,var(--color-primary)_32%,var(--color-border))] bg-[color-mix(in_oklch,var(--color-primary)_7%,var(--color-bg-card))] px-4 py-3 text-sm leading-6 text-[var(--color-primary)]"
                role="alert"
              >
                {displayLabel(error)}
              </div>
            )}

            <UiButton variant="primary"
              type="submit"
              disabled={!canSubmit}
              className="btn btn-primary w-full text-base disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  {localizedText('ui_3424dd5017ffec')}</>
              ) : (
                <>
                  {localizedText('ui_ff56d9f1eec750')}<ArrowRight className="h-4 w-4" aria-hidden />
                </>
              )}
            </UiButton>

            <p className="text-center text-xs leading-5 text-[var(--color-text-muted)]">
              {localizedText('ui_f18f6674372749')}</p>
          </div>
        </form>
      </div>
    </main>
  );
}
