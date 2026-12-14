'use client';
import LunarDateField from '@/app/components/LunarDateField';
import BirthCity, { type BirthOptions } from '@/app/components/BirthCity';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';
import { displayText } from '@/app/lib/i18n/display';

import { Button as UiButton, ChoiceInput as UiChoiceInput, DialogSurface as UiDialogSurface } from '@/app/components/ui';


import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';
import { PrettyDateField } from '@/app/components/Calender';
import { IOSWheelTime } from '@/app/components/TimePicker';
import { api } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import { clearAllChatData } from '@/app/lib/chat/storage';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import styles from './edit-profile.module.css';

interface UserProfile {
  id: number;
  user_id: number;
  gender: string;
  calendar_type: string;
  birth_date: string;
  birth_time: string;
  birth_location: string;
  bazi_year: string;
  bazi_month: string;
  bazi_day: string;
  bazi_hour: string;
}

type FieldName = 'birthDate' | 'birthTime' | 'birthLocation';

function ProfileSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label={localizedText('ui_05a0d90456b171')}>
      <div className={styles.skeletonLayout}>
        <div className={styles.skeletonIntro}>
          <span className={`${styles.skeleton} ${styles.skeletonBack}`} />
          <span className={`${styles.skeleton} ${styles.skeletonTitle}`} />
          <span className={`${styles.skeleton} ${styles.skeletonCopy}`} />
          <span className={`${styles.skeleton} ${styles.skeletonCopyShort}`} />
        </div>
        <div className={styles.skeletonForm}>
          <span className={`${styles.skeleton} ${styles.skeletonSection}`} />
          <span className={`${styles.skeleton} ${styles.skeletonField}`} />
          <span className={`${styles.skeleton} ${styles.skeletonField}`} />
          <span className={`${styles.skeleton} ${styles.skeletonField}`} />
          <span className={`${styles.skeleton} ${styles.skeletonButton}`} />
        </div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{localizedText('ui_05a0d90456b171')}</span>
    </main>
  );
}

function EditProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/panel';
  const routeLoading = useRouteGuard(true, true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [birthOptions, setBirthOptions] = useState<BirthOptions>({});
  const [fetching, setFetching] = useState(true);
  const [gender, setGender] = useState<'男' | '女'>('男');
  const [calendarType, setCalendarType] = useState<'公历' | '农历'>('公历');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthLocation, setBirthLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showDeleteConfirm && !dialog.open) {
      dialog.showModal();
      cancelButtonRef.current?.focus();
    } else if (!showDeleteConfirm && dialog.open) {
      dialog.close();
    }
  }, [showDeleteConfirm]);

  useEffect(() => {
    if (routeLoading) return;
    const fetchProfile = async () => {
      try {
        const token = getAuthToken();
        if (!token) throw new Error(localizedText('ui_7c4768ed455b8a'));
        const response = await fetch(api('/profile/me'), {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        if (!response.ok) throw new Error(localizedText('ui_b484215de250c9'));
        const data = await response.json();
        setProfile(data);
        const chart = data.bazi_chart?.mingpan;
        const ctx = chart?.birth_context;
        if (ctx) setBirthOptions({city_id: ctx.city_id, fold: ctx.fold,
          equation_of_time: chart.time_correction_method === 'apparent_solar',
          leap_month: ctx.leap_month, use_true_solar: chart.time_correction_method !== 'none'});
        setGender(data.gender === 'male' ? '男' : '女');
        setCalendarType(data.calendar_type === 'solar' ? '公历' : '农历');
        setBirthDate(data.birth_date);
        setBirthTime(data.birth_time);
        setBirthLocation(data.birth_location);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : localizedText('ui_b484215de250c9'));
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, [routeLoading]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const nextErrors: Partial<Record<FieldName, string>> = {};
    if (!birthDate) nextErrors.birthDate = localizedText('ui_06563618325737');
    if (!birthTime) nextErrors.birthTime = localizedText('ui_75ef597332ac02');
    if (!birthLocation.trim()) nextErrors.birthLocation = localizedText('ui_f438a1071e3914');
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setError(localizedText('ui_59e70852aeeb3a'));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const token = getAuthToken();
      if (!token) throw new Error(localizedText('ui_7c4768ed455b8a'));
      const response = await fetch(api('/profile/update'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({
          gender: gender === '男' ? 'male' : 'female',
          calendar_type: calendarType === '公历' ? 'solar' : 'lunar',
          birth_date: birthDate,
          birth_time: birthTime,
          ...birthOptions, leap_month: calendarType === '农历' && !!birthOptions.leap_month,
          birth_location: birthLocation,
        }),
      });
      if (!response.ok) {
        const text = await response.text();
        let message = localizedText('ui_c0913f645bfd71');
        try {
          const payload = JSON.parse(text);
          if (Array.isArray(payload.detail)) {
            message = payload.detail.map((item: unknown) => {
              if (typeof item === 'object' && item !== null && 'msg' in item) {
                const detail = (item as { msg?: unknown }).msg;
                if (typeof detail === 'string') return detail;
              }
              return JSON.stringify(item);
            }).join('；');
          } else if (typeof payload.detail === 'string') message = payload.detail;
          else if (typeof payload.message === 'string') message = payload.message;
        } catch {
          message = text || message;
        }
        throw new Error(message);
      }
      clearAllChatData();
      router.push('/report');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : localizedText('ui_c0913f645bfd71'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      const token = getAuthToken();
      if (!token) throw new Error(localizedText('ui_7c4768ed455b8a'));
      const response = await fetch(api('/profile/delete'), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!response.ok) throw new Error(localizedText('ui_1726694dfa6fa2'));
      router.push('/profile/create');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : localizedText('ui_1726694dfa6fa2'));
      setShowDeleteConfirm(false);
    } finally {
      setDeleting(false);
    }
  };

  const closeDialog = () => {
    if (deleting) return;
    setShowDeleteConfirm(false);
    requestAnimationFrame(() => deleteButtonRef.current?.focus());
  };

  if (routeLoading || fetching) return <ProfileSkeleton />;
  if (error && !profile) {
    return (
      <main className={styles.page}>
        <div className={styles.loadError}>
          <p className={styles.eyebrow}>Profile unavailable</p>
          <h1>{localizedText('ui_36d179d95c0b52')}</h1>
          <p>{displayLabel(error)}</p>
          <UiButton variant="primary" type="button" onClick={() => router.push('/account')} className={styles.primaryButton}>{localizedText('ui_2569ac5a573900')}</UiButton>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.layout}>
        <aside className={styles.intro}>
          <UiButton variant="plain" type="button" onClick={() => router.push(returnTo)} className={styles.backButton}>
            <ArrowLeft aria-hidden />{localizedText('ui_572cf45ba43634')}</UiButton>
          <div className={styles.introCopy}>
            <p className={styles.eyebrow}>Birth profile</p>
            <h1>{localizedText('ui_4a2db126a84ff6')}</h1>
            <p className={styles.lead}>{localizedText('ui_9ccb3bb05490d2')}</p>
          </div>
          <div className={styles.impactNote}>
            <RefreshCw aria-hidden />
            <p>{localizedText('ui_ae9582c4bda142')}</p>
          </div>
        </aside>

        <div className={styles.editor}>
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <section className={styles.formSection} aria-labelledby="basic-information-title">
              <SectionHeading index="01" title={localizedText('ui_15a81b9294c7ce')} description={localizedText('ui_fede96d1af5ae2')} id="basic-information-title" />
              <div className={styles.fieldGroup}>
                <span className={styles.fieldLabel} id="gender-label">{localizedText('ui_a752a7d8c127ff')}</span>
                <div className={styles.segmentedControl} role="group" aria-labelledby="gender-label">
                  {(['男', '女'] as const).map((value) => (
                    <UiButton variant="plain" key={value} type="button" aria-pressed={gender === value} onClick={() => setGender(value)} className={`${styles.segmentButton} ${gender === value ? styles.segmentSelected : ''}`}>
                      {displayLabel(value)}
                    </UiButton>
                  ))}
                </div>
              </div>
              <fieldset className={styles.fieldGroup}>
                <legend className={styles.fieldLabel}>{localizedText('ui_8ca0d753dd97a7')}</legend>
                <div className={styles.radioGroup}>
                  {(['公历', '农历'] as const).map((value) => (
                    <label key={value} className={styles.radioLabel}>
                      <UiChoiceInput type="radio" name="calendarType" value={value} checked={calendarType === value} onChange={() => { setCalendarType(value); setBirthDate(''); setBirthOptions({ ...birthOptions, leap_month: false, fold: null }); }} />
                      <span className={styles.radioMark} aria-hidden /><span>{displayText(value)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className={styles.formSection} aria-labelledby="birth-information-title">
              <SectionHeading index="02" title={localizedText('ui_4e373e5bb4aa91')} description={localizedText('ui_d7f15784890b78')} id="birth-information-title" />
              <div className={styles.dateTimeGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>{localizedText('ui_1c54caca8ead92')}</label>
                  {calendarType === '农历' ? (
                    <LunarDateField value={birthDate} leap={birthOptions.leap_month} onChange={(date, leap_month) => {
                      setBirthDate(date); if (date) setFieldErrors(prev => ({...prev, birthDate: undefined}));
                      setBirthOptions({ ...birthOptions, leap_month, fold: null });
                    }} />
                  ) : <PrettyDateField value={birthDate} onChange={(value) => { setBirthDate(value); setBirthOptions({ ...birthOptions, fold: null }); if (value) setFieldErrors((current) => ({ ...current, birthDate: undefined })); }} placeholder={localizedText('ui_680c78ec60f463')} theme="panel" showPresets={false} helper="" />}
                  {fieldErrors.birthDate && <p className={styles.fieldError} role="alert">{displayLabel(fieldErrors.birthDate)}</p>}
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>{localizedText('ui_7fad9cf97e21a0')}</label>
                  <IOSWheelTime value={birthTime} onChange={(value) => { setBirthTime(value); setBirthOptions({ ...birthOptions, fold: null }); if (value) setFieldErrors((current) => ({ ...current, birthTime: undefined })); }} placeholder={localizedText('ui_3b8e6032ab48aa')} theme="panel" />
                  {fieldErrors.birthTime && <p className={styles.fieldError} role="alert">{displayLabel(fieldErrors.birthTime)}</p>}
                </div>
              </div>
              <div className={styles.fieldGroup}>
                <label htmlFor="birth-location" className={styles.fieldLabel}>{localizedText('ui_99df1814c8f0f5')}</label>
              <BirthCity value={birthLocation} change={v => { setBirthLocation(v); setFieldErrors(prev => ({...prev, birthLocation: undefined})); }}
                options={birthOptions} update={setBirthOptions} />
                {fieldErrors.birthLocation && <p id="birth-location-error" className={styles.fieldError} role="alert">{displayLabel(fieldErrors.birthLocation)}</p>}
              </div>
            </section>

            {error && <div className={styles.formError} role="alert" aria-live="assertive"><ShieldAlert aria-hidden /><span>{displayLabel(error)}</span></div>}
            <div className={styles.submitArea}>
              <UiButton variant="primary" type="submit" disabled={submitting} className={styles.primaryButton}>{displayLabel(submitting ? localizedText('ui_6bdb4435095e5d') : localizedText('ui_991bb7cfe5a815'))}</UiButton>
              <p>{localizedText('ui_e77ce5bfde1026')}</p>
            </div>
          </form>

          <section className={styles.dangerZone} aria-labelledby="delete-profile-title">
            <div><h2 id="delete-profile-title">{localizedText('ui_e8d16eea45caf8')}</h2><p>{localizedText('ui_eae6c59c7fce2c')}</p></div>
            <UiButton variant="plain" ref={deleteButtonRef} type="button" onClick={() => setShowDeleteConfirm(true)} className={styles.deleteButton}>{localizedText('ui_408bf95406abc5')}</UiButton>
          </section>
        </div>
      </div>

      <UiDialogSurface ref={dialogRef} className={styles.dialog} aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description" onCancel={(event) => { event.preventDefault(); closeDialog(); }} onClose={() => setShowDeleteConfirm(false)} onClick={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
        <div className={styles.dialogPanel}>
          <p className={styles.eyebrow}>Permanent action</p>
          <h2 id="delete-dialog-title">{localizedText('ui_ba725566033d5a')}</h2>
          <p id="delete-dialog-description">{localizedText('ui_1d2b1823afa283')}</p>
          <div className={styles.dialogActions}>
            <UiButton variant="secondary" ref={cancelButtonRef} type="button" onClick={closeDialog} disabled={deleting} className={styles.secondaryButton}>{localizedText('ui_c2aa609fdeef52')}</UiButton>
            <UiButton variant="danger" type="button" onClick={handleDelete} disabled={deleting} className={styles.confirmDeleteButton}>{displayLabel(deleting ? localizedText('ui_4fd4f40094d408') : localizedText('ui_0b6be8769b17c3'))}</UiButton>
          </div>
        </div>
      </UiDialogSurface>
    </main>
  );
}

function SectionHeading({ index, title, description, id }: { index: string; title: string; description: string; id: string }) {
  return <div className={styles.sectionHeading}><p className={styles.sectionIndex}>{displayLabel(index)}</p><div><h2 id={id}>{displayLabel(title)}</h2><p>{displayLabel(description)}</p></div></div>;
}

export default function EditProfilePage() {
  return <Suspense fallback={<ProfileSkeleton />}><EditProfileContent /></Suspense>;
}
