'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput } from '@/app/components/ui';


import { useState, useEffect, useRef } from 'react';
import Script from 'next/script';
import Link from 'next/link';
import { validateChinaPhone, sanitizePhone } from '@/app/lib/phone';
import { loginPhone, saveAuth, checkProfileStatus } from '@/app/lib/auth';
import { resolvePostAuthRedirect } from '@/app/lib/onboarding';
import { api } from '@/app/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import styles from '@/app/components/auth/auth.module.css';

type TencentCaptchaResponse = { ret: number; ticket?: string; randstr?: string };
type TencentCaptchaConstructor = new (
  appId: string,
  callback: (res: TencentCaptchaResponse) => void,
) => { show: () => void };

declare global {
  interface Window { TencentCaptcha?: TencentCaptchaConstructor }
}

// Keep the resend deadline when switching between authentication methods.
let resendAvailableAt = 0;

export default function PhoneLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');
  const redirectTarget = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect === '/' ? '/dashboard' : redirect
    : null;
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const sendInFlight = useRef(false);
  const loginInFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const updateCountdown = () => setCountdown(Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)));
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, []);

  async function sendSmsCode(targetPhone: string, ticket?: string, randstr?: string) {
    try {
      const payload: Record<string, string> = { phone: targetPhone, purpose: 'login' };
      if (ticket && randstr) {
        payload.captcha_ticket = ticket;
        payload.captcha_randstr = randstr;
      }
      const resp = await fetch(api('/auth/sms/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => null);
        const message = body?.detail || body?.message;
        throw new Error(typeof message === 'string' ? message : localizedText('ui_c57c7ed1ca5650'));
      }
      resendAvailableAt = Date.now() + 60_000;
      if (!mounted.current) return;
      setCountdown(60);
      setStatus(localizedFormat('phone_code_sent', { prefix: targetPhone.slice(0, 3), suffix: targetPhone.slice(-4) }));
    } catch (err) {
      if (mounted.current) setError(err instanceof Error ? err.message : localizedText('ui_c57c7ed1ca5650'));
    } finally {
      sendInFlight.current = false;
      if (mounted.current) {
        setSending(false);
        // Focus after the disabled field becomes available again.
        requestAnimationFrame(() => { if (mounted.current) codeRef.current?.focus(); });
      }
    }
  }

  async function handleSendCode() {
    if (sendInFlight.current || loginInFlight.current || Date.now() < resendAvailableAt) return;
    if (!validateChinaPhone(phone)) {
      setPhoneTouched(true);
      return;
    }
    sendInFlight.current = true;
    setSending(true);
    setError('');
    setStatus('');
    try {
      if (window.TencentCaptcha) {
        const captcha = new window.TencentCaptcha(
          process.env.NEXT_PUBLIC_CAPTCHA_APP_ID || '2000000000',
          (res) => {
            if (!mounted.current) return;
            if (res.ret === 0) {
              void sendSmsCode(phone, res.ticket, res.randstr);
            } else {
              sendInFlight.current = false;
              setSending(false);
              setStatus(localizedText('phone_verify_incomplete'));
            }
          },
        );
        captcha.show();
      } else {
        // Preserve the existing backend-controlled development fallback.
        await sendSmsCode(phone);
      }
    } catch {
      sendInFlight.current = false;
      setSending(false);
      setError(localizedText('ui_d5ca76a59f193e'));
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loginInFlight.current || sendInFlight.current) return;
    if (!validateChinaPhone(phone) || !/^\d{6}$/.test(code)) {
      setError(localizedText('ui_e8558d20a3d093'));
      return;
    }
    loginInFlight.current = true;
    setLoggingIn(true);
    setError('');
    try {
      const resp = await loginPhone({ phone, code });
      saveAuth(resp);
      const profile = await checkProfileStatus();
      router.replace(resolvePostAuthRedirect(profile, redirectTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : localizedText('ui_673c98e7a0d8ce'));
      setLoggingIn(false);
      loginInFlight.current = false;
    }
  }

  const phoneInvalid = phoneTouched && phone.length > 0 && !validateChinaPhone(phone);
  const busy = sending || loggingIn;
  return (
    <>
      <Script src="https://turing.captcha.qcloud.com/TJCaptcha.js" strategy="afterInteractive" />
      <form onSubmit={handleLogin} className={styles.form}>
        <div>
          <label htmlFor="phone" className={styles.label}>{localizedText('ui_6f52cc94db652b')}</label>
          <div className={styles.phoneField}>
            <span className={styles.prefix} aria-hidden="true">+86</span>
            <UiInput
              id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national"
              className={`${styles.input} ${styles.phoneInput}`}
              value={phone} placeholder={localizedText('ui_fcabdfddc6c9eb')} required
              aria-invalid={phoneInvalid} aria-describedby={phoneInvalid ? 'phone-error' : undefined}
              onBlur={() => setPhoneTouched(true)}
              onChange={(e) => {
                setPhone(sanitizePhone(e.target.value).slice(0, 11));
                setCode(''); setError(''); setStatus('');
              }}
              disabled={busy}
            />
          </div>
          {phoneInvalid && <p id="phone-error" className={styles.hint}>{localizedText('ui_15bef762ea5620')}</p>}
        </div>
        <div>
          <label htmlFor="code" className={styles.label}>{localizedText('ui_18e6bb3f99681f')}</label>
          <div className={styles.codeRow}>
            <UiInput
              ref={codeRef} id="code" name="code" type="text" inputMode="numeric"
              autoComplete="one-time-code" pattern="[0-9]{6}" required
              className={styles.input} placeholder={localizedText('ui_e7f57cfdd2144e')} value={code}
              onChange={(e) => { setCode(sanitizePhone(e.target.value).slice(0, 6)); setError(''); }}
              disabled={busy}
            />
            <UiButton variant="plain" type="button" onClick={handleSendCode}
              disabled={!validateChinaPhone(phone) || countdown > 0 || busy}
              className={styles.sendButton}>
              {displayLabel(sending ? localizedText('ui_364970d8168ca5') : countdown > 0 ? localizedFormat('ui_63f90ac0b742a1', { value0: countdown }) : localizedText('ui_3b91d186d44ec8'))}
            </UiButton>
          </div>
          <div aria-live="polite">
            {status && <p className={styles.hint}>{displayLabel(status)}</p>}
          </div>
        </div>
        {error && <p role="alert" className={styles.error}>{displayLabel(error)}</p>}
        <div>
          <p className={`${styles.note} mb-4`}>{localizedText('ui_b399fa37fe7642')}</p>
          <UiButton variant="plain" type="submit" disabled={!validateChinaPhone(phone) || code.length !== 6 || busy} className={styles.primary}>
            {loggingIn && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
            {displayLabel(loggingIn ? localizedText('ui_3f06ed8f8c380d') : localizedText('ui_e5533fd28356f3'))}
          </UiButton>
          <p className={`${styles.hint} !mt-4`}>
            {localizedText('ui_9c2f5afc48a6c3')}<Link href="/terms" target="_blank" rel="noopener noreferrer" className="inline-block underline underline-offset-4">{localizedText('ui_e1c157d211b43f')}</Link>
            {localizedText('ui_3d7114281f5b59')}<Link href="/privacy" target="_blank" rel="noopener noreferrer" className="inline-block underline underline-offset-4">{localizedText('ui_cd6ceb4a7e433d')}</Link>
          </p>
        </div>
      </form>
    </>
  );
}
