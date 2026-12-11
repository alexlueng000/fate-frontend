'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';
import { displayText } from '@/app/lib/i18n/display';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Input as UiInput } from '@/app/components/ui';


import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/app/lib/api';
import { getAuthToken, setUserCache, type User } from '@/app/lib/auth';
import ProfileWelcome from '@/app/profile/create/ProfileWelcome';
import useProfileDraft from '@/app/profile/create/useProfileDraft';
import styles from '@/app/profile/create/onboarding.module.css';
import { trackEvent } from '@/app/lib/analytics/track';
import { PrettyDateField } from '@/app/components/Calender';
import { IOSWheelTime } from '@/app/components/TimePicker';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';

type FieldName = 'birthDate' | 'birthTime' | 'birthLocation';

const ANALYSIS_STEPS = [
  localizedText('ui_df94bd02f61774'),
  localizedText('ui_7b128c93d3077e'),
  localizedText('ui_3ffe15073d8add'),
];

export default function ProfileSetupFlow({ user, returnTo = '/report' }: { user: User; returnTo?: string }) {
  const router = useRouter();
  const draft = useProfileDraft(user.id);
  const { gender, calendarType, birthDate, birthTime, birthLocation } = draft.fields;
  const [leaving, setLeaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusRequested = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const startedFieldsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => { if (transitionTimer.current) clearTimeout(transitionTimer.current); };
  }, []);

  useEffect(() => {
    if (!draft.started || !focusRequested.current || !formHeading.current) return;
    focusRequested.current = false;
    formHeading.current.focus({ preventScroll: true });
    if (window.matchMedia('(max-width: 1023px)').matches) {
      formHeading.current.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [draft.started]);

  function beginProfile() {
    if (leaving) return;
    focusRequested.current = true;
    setLeaving(true);
    trackEvent('profile_welcome_start');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draft.begin();
    else transitionTimer.current = setTimeout(draft.begin, 140);
  }

  const trackFieldStart = (field: string) => {
    if (startedFieldsRef.current.has(field)) return;
    startedFieldsRef.current.add(field);
    trackEvent('profile_form_start', { payload: { field } });
  };

  useEffect(() => {
    trackEvent('profile_create_view', { payload: { has_profile: false } });
  }, []);

  if (!draft.ready || completed) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-[var(--color-text-secondary)]" role="status" aria-live="polite">{displayLabel(completed ? localizedText('ui_351857165193e4') : localizedText('ui_4a6559aa3fe88a'))}</div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const nextFieldErrors: Partial<Record<FieldName, string>> = {};
    if (!birthDate) nextFieldErrors.birthDate = localizedText('ui_06563618325737');
    if (!birthTime) nextFieldErrors.birthTime = localizedText('ui_75ef597332ac02');
    if (!birthLocation.trim()) nextFieldErrors.birthLocation = localizedText('ui_f438a1071e3914');

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(localizedText('ui_59e70852aeeb3a'));
      trackEvent('profile_form_submit', {
        payload: { result: 'validation_failed', error_code: Object.keys(nextFieldErrors).join(',') },
      });
      return;
    }

    setSubmitting(true);
    trackEvent('profile_form_submit', {
      payload: { calendar_type: calendarType === '公历' ? 'solar' : 'lunar' },
    });

    try {
      const token = getAuthToken();
      if (!token) { setError(localizedText('ui_1298ab829421ee')); return; }

      const response = await fetch(api('/profile/create'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          gender: gender === '男' ? 'male' : 'female',
          calendar_type: calendarType === '公历' ? 'solar' : 'lunar',
          birth_date: birthDate,
          birth_time: birthTime,
          birth_location: birthLocation,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        let errorMsg = localizedText('profile_create_failed');
        try {
          const json = JSON.parse(text);
          // Handle Pydantic validation errors
          if (json.detail) {
            if (Array.isArray(json.detail)) {
              errorMsg = json.detail.map((err: unknown) => {
                if (typeof err === 'object' && err !== null && 'msg' in err) {
                  const msg = (err as { msg?: unknown }).msg;
                  if (typeof msg === 'string') return msg;
                }
                return JSON.stringify(err);
              }).join('; ');
            } else if (typeof json.detail === 'string') {
              errorMsg = json.detail;
            } else {
              errorMsg = JSON.stringify(json.detail);
            }
          } else {
            errorMsg = json.message || errorMsg;
          }
        } catch { errorMsg = text || errorMsg; }
        throw new Error(errorMsg);
      }

      trackEvent('profile_create_success', {
        payload: { calendar_type: calendarType === '公历' ? 'solar' : 'lunar' },
      });
      setCompleted(true);
      draft.finish();
      if (user) setUserCache({ ...user, has_profile: true });
      router.push(returnTo || '/report');
    } catch (err) {
      const message = err instanceof Error ? err.message : localizedText('ui_b4ea3af6403ff3');
      setError(message);
      trackEvent('profile_create_failed', {
        payload: { error_code: message.slice(0, 120) },
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!draft.started) {
    return <main className="min-h-screen bg-[var(--color-bg)]"><ProfileWelcome onStart={beginProfile} leaving={leaving} /></main>;
  }

  return (
    <div className={`min-h-screen bg-[var(--color-bg)] ${leaving ? styles.formEntering : ''}`}>
      <main className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-16 sm:px-6 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14 lg:px-8 lg:pb-20 lg:pt-24">
        <section className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
            First Analysis
          </p>
          <h1
            className="max-w-xl text-[2.25rem] font-medium leading-[1.18] text-[var(--color-text-primary)] sm:text-[3rem] lg:text-[3.25rem]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_7634215ba333ea')}</h1>
          <p className="mt-5 max-w-md text-[1rem] leading-8 text-[var(--color-text-body)]">
            {localizedText('ui_915b08f1a657c9')}</p>

          <ol className="mt-10 space-y-4 border-t border-[var(--color-border)] pt-6">
            {ANALYSIS_STEPS.map((step, index) => (
              <li key={step} className="grid grid-cols-[auto_1fr] items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] font-mono text-[11px] text-[var(--color-primary)]">
                  {displayLabel(String(index + 1).padStart(2, '0'))}
                </span>
                <span className="text-sm leading-6 text-[var(--color-text-secondary)]">
                  {displayLabel(step)}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-9 space-y-4 border-t border-[var(--color-border)] pt-6">
            <div className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                {localizedText('ui_d238cb8bcc7d31')}</p>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                {localizedText('ui_ad9bd75ca3fd40')}</p>
            </div>
          </div>
        </section>

        {/* Main card */}
        <form
          onSubmit={handleSubmit}
          className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)]"
        >
          <div className="border-b border-[var(--color-border)] px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
                  Birth Profile
                </p>
                <h2
                  ref={formHeading}
                  tabIndex={-1}
                  className={`${styles.formHeading} mt-2 text-xl font-medium text-[var(--color-text-primary)]`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {localizedText('ui_4e373e5bb4aa91')}</h2>
              </div>
              <p className="text-xs leading-5 text-[var(--color-text-muted)]">
                {localizedText('ui_29ebf820738bbc')}</p>
            </div>
          </div>

          <div className={styles.draftNotice}>
            <p role="status">{displayLabel(draft.canSave ? localizedText('ui_5c59bdec976a88') : localizedText('ui_350dca6a771a0a'))}</p>
            {(birthDate || birthTime || birthLocation) && <UiButton variant="plain" type="button" disabled={submitting} onClick={() => { draft.clearFields(); setError(null); setFieldErrors({}); startedFieldsRef.current.clear(); }}>{localizedText('ui_b6509b2d59bbbc')}</UiButton>}
          </div>
          <div className="space-y-7 px-5 py-6 sm:px-8 sm:py-8">

          {/* Gender */}
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-3">
              {localizedText('ui_994b33b3943da6')}<span className="text-[var(--color-primary)]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3" role="group" aria-label={localizedText('ui_94efa54e3ecbb6')}>
              {(['男', '女'] as const).map((val) => (
                <UiButton variant="plain"
                  key={val}
                  type="button"
                  onClick={() => draft.update('gender', val)}
                  aria-pressed={gender === val}
                  className={`py-4 px-4 rounded-[var(--radius-md)] border text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/24 ${
                    gender === val
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/6 text-[var(--color-primary)]'
                      : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  {displayLabel(val)}
                </UiButton>
              ))}
            </div>
          </div>

          {/* Calendar type */}
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-3">
              {localizedText('ui_b305d853e3d48b')}<span className="text-[var(--color-primary)]">*</span>
            </label>
            <div className="flex gap-6" role="radiogroup" aria-label={localizedText('ui_f1faa41dbd1d32')}>
              {(['公历', '农历'] as const).map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer group min-h-[44px]">
                  <UiChoiceInput
                    type="radio"
                    name="calendarType"
                    value={type}
                    checked={calendarType === type}
                    onChange={() => draft.update('calendarType', type)}
                    className="sr-only"
                  />
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      calendarType === type ? 'border-[var(--color-primary)]' : 'border-[var(--color-border-strong)] group-hover:border-[var(--color-primary)]/60'
                    }`}
                  >
                    {calendarType === type && (
                      <span className="w-2 h-2 rounded-full bg-[var(--color-primary)]" />
                    )}
                  </span>
                  <span
                    className={`text-sm ${calendarType === type ? 'text-[var(--color-text-primary)] font-medium' : 'text-[var(--color-text-secondary)]'}`}
                  >
                    {displayText(type)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Date + Time side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-3">
                {localizedText('ui_ac1678b8890355')}<span className="text-[var(--color-primary)]">*</span>
              </label>
              <PrettyDateField
                value={birthDate}
                onChange={(value) => {
                  draft.update('birthDate', value);
                  if (value) setFieldErrors((prev) => ({ ...prev, birthDate: undefined }));
                  trackFieldStart('birth_date');
                }}
                placeholder={localizedText('ui_680c78ec60f463')}
                theme="panel"
                showPresets={false}
                helper=""
              />
              {fieldErrors.birthDate && (
                <p className="mt-1.5 text-xs text-[var(--color-primary)]" role="alert">
                  {displayLabel(fieldErrors.birthDate)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-3">
                {localizedText('ui_545af9bb537a4d')}<span className="text-[var(--color-primary)]">*</span>
              </label>
              <IOSWheelTime
                value={birthTime}
                onChange={(value) => {
                  draft.update('birthTime', value);
                  if (value) setFieldErrors((prev) => ({ ...prev, birthTime: undefined }));
                  trackFieldStart('birth_time');
                }}
                placeholder={localizedText('ui_3b8e6032ab48aa')}
                theme="panel"
              />
              {fieldErrors.birthTime && (
                <p className="mt-1.5 text-xs text-[var(--color-primary)]" role="alert">
                  {displayLabel(fieldErrors.birthTime)}
                </p>
              )}
            </div>
          </div>

          {/* Birth location */}
          <div>
            <label htmlFor="birth-location" className="block text-xs font-medium text-[var(--color-text-secondary)] mb-3">
              {localizedText('ui_102a2d12a68faf')}<span className="text-[var(--color-primary)]">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
              <UiInput
                id="birth-location"
                type="text"
                value={birthLocation}
                onChange={(e) => {
                  draft.update('birthLocation', e.target.value);
                  if (e.target.value.trim()) setFieldErrors((prev) => ({ ...prev, birthLocation: undefined }));
                  trackFieldStart('birth_location');
                }}
                placeholder={localizedText('ui_1399a8796d2bac')}
                aria-invalid={Boolean(fieldErrors.birthLocation)}
                aria-describedby={fieldErrors.birthLocation ? 'birth-location-error' : undefined}
                className={`w-full pl-10 pr-4 py-3 rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-hint)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/24 transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] text-sm ${
                  fieldErrors.birthLocation ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'
                }`}
              />
            </div>
            <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
              {localizedText('ui_774f9bb8e04989')}</p>
            {fieldErrors.birthLocation && (
              <p id="birth-location-error" className="mt-1.5 text-xs text-[var(--color-primary)]" role="alert">
                {displayLabel(fieldErrors.birthLocation)}
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-[var(--radius-md)] bg-[var(--color-primary)]/8 border border-[var(--color-primary)]/30 p-3 text-sm text-[var(--color-primary)]" role="alert">
              {displayLabel(error)}
            </div>
          )}

          {/* Submit */}
          <UiButton variant="primary"
            type="submit"
            disabled={submitting}
            className="group flex w-full min-h-[52px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 py-4 text-base font-semibold text-[var(--color-text-inverse)] transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/24"
          >
            <span>{displayLabel(submitting ? localizedText('ui_51d3629e97b93d') : localizedText('ui_18a02b7c442d09'))}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            )}
          </UiButton>

          <p className="text-center text-xs leading-5 text-[var(--color-text-muted)]">
            {localizedText('ui_5c6b9f5215d5f6')}</p>
          </div>
        </form>
      </main>
    </div>
  );
}
