'use client';
import Link from 'next/link';
import { LOCAL_PREVIEW } from '@/app/lib/local-preview/config';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';

import { startGuestAnalysis } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { getGuestSessionId } from '@/app/lib/guestSession';

type Gender = 'male' | 'female';
type CalendarType = 'solar' | 'lunar';
type FieldErrors = Partial<
  Record<'birthDate' | 'birthTime' | 'birthLocation', string>
>;

export default function GuestAnalysisStartPage() {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [home, setHome] = useState('/');
  const [question, setQuestion] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('source') === 'dashboard') setHome('/dashboard');
    if (params.get('from') === 'ask')
      setQuestion(sessionStorage.getItem('yf.guest') || '');
  }, []);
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
    trackEvent('guest_analysis_start_view', {
      payload: { entry: 'analysis_start' },
    });
  }, []);

  const canSubmit = useMemo(() => {
    return (
      birthDate.trim() &&
      birthTime.trim() &&
      birthLocation.trim() &&
      !submitting
    );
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
      payload: {
        calendar_type: calendarType,
        has_display_name: Boolean(displayName.trim()),
      },
    });
    try {
      const result = await startGuestAnalysis({
        question: question.trim() || undefined,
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
      if (LOCAL_PREVIEW && result.public_id === 'local-example')
        sessionStorage.setItem('yf.preview', question);
      sessionStorage.removeItem('yf.guest');
      router.push(`/analysis/result/${result.public_id}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '生成失败，请稍后重试';
      setError(message);
      trackEvent('guest_analysis_create_failed', {
        payload: { error: message.slice(0, 120) },
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="yf">
      <div className="formwrap">
        <div className="bar row">
          {question || editing ? (
            <button className="accent" onClick={() => setEditing(!editing)}>
              {editing ? '确认问题' : '修改问题'}
            </button>
          ) : (
            <Link href={home} className="accent">
              ← 首页
            </Link>
          )}
          <h2>出生资料</h2>
          <small>首次免费</small>
        </div>
        {editing ? (
          <div className="box">
            <textarea
              aria-label="修改你的问题"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={1000}
            />
          </div>
        ) : (
          question && <div className="me">{question}</div>
        )}
        <h3>想结合你的命盘看看吗？</h3>
        <div className="answer">
          出生日期和时间用于排盘，出生城市用于校正当地时间。时间按北京时间填写。
        </div>
        <form onSubmit={handleSubmit}>
          <div className="row">
            <h3>填写出生资料</h3>
            <small>无需注册</small>
          </div>
          <div className="fields">
            <label>
              性别
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                <option value="female">女</option>
                <option value="male">男</option>
              </select>
            </label>
            <label>
              历法
              <select
                value={calendarType}
                onChange={(e) =>
                  setCalendarType(e.target.value as CalendarType)
                }
              >
                <option value="solar">公历</option>
                <option value="lunar">农历</option>
              </select>
            </label>
            <label className="wide">
              出生日期
              <input
                type="date"
                value={birthDate}
                required
                onChange={(e) => setBirthDate(e.target.value)}
                aria-invalid={!!fieldErrors.birthDate}
              />
            </label>
            <label>
              出生时间
              <input
                type="time"
                required
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                aria-invalid={!!fieldErrors.birthTime}
              />
            </label>
            <label>
              称呼
              <input
                id="display-name"
                maxLength={64}
                placeholder="可不填"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
            <label className="wide">
              出生城市
              <input
                required
                maxLength={100}
                placeholder="省市或区县，如广东深圳南山"
                value={birthLocation}
                onChange={(e) => setBirthLocation(e.target.value)}
                aria-invalid={!!fieldErrors.birthLocation}
              />
            </label>
          </div>
          <div className="muted">登录后可保存解读并继续追问。</div>
          {error && (
            <p className="accent" role="alert">
              {error} <Link href="/login">登录</Link>
            </p>
          )}
          <button type="submit" className="primary" disabled={!canSubmit}>
            {submitting ? (
              <>
                <Loader2 className="animate-spin" />
                正在生成解读…
              </>
            ) : (
              <>
                开始免费解读 <ArrowRight />
              </>
            )}
          </button>
        </form>
        <Link
          className="skip"
          onClick={() => {
            if (question) sessionStorage.setItem('yf.guest', question);
          }}
          href={question ? '/liuyao?from=ask' : '/liuyao'}
        >
          不清楚出生时间？用六爻问事
        </Link>
      </div>
    </div>
  );
}
