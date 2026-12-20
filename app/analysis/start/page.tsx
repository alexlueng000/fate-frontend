'use client';
import { Button as UiButton, Input as UiInput } from '@/app/components/ui';


import Image from 'next/image';
import styles from './BirthWelcome.module.css';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, MapPin } from 'lucide-react';

import { startGuestAnalysis } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { getGuestSessionId } from '@/app/lib/guestSession';

type Gender = 'male' | 'female';
type CalendarType = 'solar' | 'lunar';
type FieldErrors = Partial<Record<'birthDate' | 'birthTime' | 'birthLocation', string>>;

export default function GuestAnalysisStartPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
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
    if (!birthDate) next.birthDate = '请选择出生日期';
    if (!birthTime) next.birthTime = '请选择出生时间';
    if (!birthLocation.trim()) next.birthLocation = '请输入出生地点';
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nextErrors = validate();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('请先补全标记的信息');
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
        birth_location: birthLocation.trim(),
        timezone: 'Asia/Shanghai',
      });

      trackEvent('guest_analysis_created', {
        payload: { public_id: result.public_id, status: result.status },
      });
      const fromTrials = new URLSearchParams(window.location.search).get('from') === 'trials';
      router.push(`/analysis/result/${result.public_id}` + (fromTrials ? '?from=trials' : ''));
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败，请稍后重试';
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
          <h1>先从你的出生信息开始</h1>
          <p>无需注册，填写后即可查看命盘和白话解读。</p>
          <p className={styles.notes}>请按出生时使用的历法填写日期，时间按北京时间填写。出生时间会影响时柱，不确定时建议先核实。</p>
        </section>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.fields}>
            <div>
              <label htmlFor="display-name" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                称呼
              </label>
              <UiInput
                id="display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="input"
                placeholder="可不填"
                maxLength={64}
              />
            </div>

            <div>
              <span className="mb-3 block text-sm text-[var(--color-text-secondary)]">性别</span>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="性别">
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
                      {label}
                    </UiButton>
                  );
                })}
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm">出生历法</legend>
              <div className={styles.calendar}>
                {(['solar', 'lunar'] as const).map(type => (
                  <label key={type}>
                    <input type="radio" className="sr-only" name="calendar" value={type}
                      checked={calendarType === type} onChange={() => { setCalendarType(type); setBirthDate(''); }} />
                    {type === 'solar' ? '公历' : '农历'}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={styles.dateTime}>
              <div>
                <label htmlFor="birth-date" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                  {calendarType === 'lunar' ? '农历出生日期' : '出生日期'}
                </label>
                <UiInput
                  id="birth-date"
                  type="date"
                  value={birthDate}
                  onChange={(event) => {
                    setBirthDate(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, birthDate: undefined }));
                  }}
                  className="input"
                  aria-invalid={Boolean(fieldErrors.birthDate)}
                />
                {fieldErrors.birthDate && (
                  <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                    {fieldErrors.birthDate}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="birth-time" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                  出生时间
                </label>
                <UiInput
                  id="birth-time"
                  type="time"
                  value={birthTime}
                  onChange={(event) => {
                    setBirthTime(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, birthTime: undefined }));
                  }}
                  className="input"
                  aria-invalid={Boolean(fieldErrors.birthTime)}
                />
                {fieldErrors.birthTime && (
                  <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                    {fieldErrors.birthTime}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="birth-location" className="mb-2 block text-sm text-[var(--color-text-secondary)]">
                出生地点
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-hint)]" aria-hidden />
                <UiInput
                  id="birth-location"
                  autoComplete="address-level2"
                  list="birth-cities"
                  value={birthLocation}
                  onChange={(event) => {
                    setBirthLocation(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, birthLocation: undefined }));
                  }}
                  className="input"
                  placeholder="省市或区县，如广东深圳南山"
                  maxLength={100}
                  aria-invalid={Boolean(fieldErrors.birthLocation)}
                />
              </div>
              <datalist id="birth-cities">
                {['北京', '上海', '天津', '重庆', '广东广州', '广东深圳', '江苏南京', '江苏苏州',
                  '浙江杭州', '四川成都', '湖北武汉', '陕西西安', '湖南长沙', '福建福州',
                  '山东济南', '山东青岛', '河南郑州', '安徽合肥', '辽宁沈阳', '云南昆明',
                  '广西南宁', '河北石家庄', '山西太原', '江西南昌', '吉林长春', '黑龙江哈尔滨',
                  '贵州贵阳', '甘肃兰州', '海南海口', '青海西宁', '内蒙古呼和浩特', '宁夏银川',
                  '新疆乌鲁木齐', '西藏拉萨'].map(city => <option key={city} value={city} />)}
              </datalist>
              {fieldErrors.birthLocation && (
                <p className="mt-2 text-sm text-[var(--color-primary)]" role="alert">
                  {fieldErrors.birthLocation}
                </p>
              )}
            </div>

            {error && (
              <div
                className="border border-[color-mix(in_oklch,var(--color-primary)_32%,var(--color-border))] bg-[color-mix(in_oklch,var(--color-primary)_7%,var(--color-bg-card))] px-4 py-3 text-sm leading-6 text-[var(--color-primary)]"
                role="alert"
              >
                {error}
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
                  正在生成
                </>
              ) : (
                <>
                  生成我的第一份解读
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </>
              )}
            </UiButton>

            <p className="text-center text-xs leading-5 text-[var(--color-text-muted)]">
              游客每天可看一次 · 登录后可保存并追问
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}
