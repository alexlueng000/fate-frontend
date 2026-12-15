'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '@/app/lib/api';
import { saveAuth, checkProfileStatus } from '@/app/lib/auth';
import { resolvePostAuthRedirect } from '@/app/lib/onboarding';
import { t } from '@/app/lib/i18n';
import GoogleLogin, { type GoogleProof } from './GoogleLogin';
import AuthShell from './AuthShell';
import styles from './auth.module.css';

const errors = ['auth_limited', 'auth_unavailable', 'mail_unavailable', 'code_invalid',
  'google_unavailable', 'google_invalid', 'google_existing', 'account_conflict',
  'credentials_invalid', 'auth_blocked'] as const;

async function post(action: string, body: object) {
  const response = await fetch(api('/auth/web/' + action), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (response.ok || (response.status === 403 &&
      (data.detail === 'verify_email' || data.detail?.code === 'google_verify'))) return data;
  const key = errors.find(value => value === data.detail);
  throw new Error(t(key || (response.status === 422 ? 'auth_format' : 'auth_unavailable')));
}

export default function WebAuth({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const target = useSearchParams().get('redirect');
  const suffix = target ? '?redirect=' + encodeURIComponent(target) : '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState('');
  const [verify, setVerify] = useState(false);
  const [google, setGoogle] = useState<GoogleProof>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [sent, setSent] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const action = register ? 'register' : 'login';
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const length = Array.from(password).length;
  const [requireCode, setRequireCode] = useState(true);
  useEffect(() => {
    if (!register) return;
    const controller = new AbortController();
    fetch(api('/auth/web/config'), { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) return;
        const config = await response.json();
        if (!controller.signal.aborted) setRequireCode(config.email_verification_required !== false);
      })
      .catch(() => {}); // Keep verification enabled if the server cannot confirm preview mode.
    return () => controller.abort();
  }, [register]);
  const needsCode = (register && requireCode) || verify;
  const valid = emailOk && (!needsCode || code.length === 6) &&
    (google || (length >= (register ? 8 : 6) && length <= 128 && (!register || agreed)));

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  function resetChallenge() {
    setVerify(false); setGoogle(undefined); setCode(''); setError(''); setSent(false); setSeconds(0);
  }

  async function send() {
    setBusy(true); setError(''); setSent(false);
    try {
      await post('send-code', { email, purpose: google ? 'google' : action });
      setCode(''); setSeconds(60); setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth_unavailable'));
    } finally { setBusy(false); }
  }

  async function submit(proof?: GoogleProof) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const data = proof ? await post('google', { ...proof, code: google ? code : undefined })
        : await post(action, { email, password, code: needsCode ? code : undefined });
      if (data.detail === 'verify_email') {
        setVerify(true);
        return;
      }
      if (proof && data.detail?.code === 'google_verify') {
        resetChallenge(); setPassword(''); setEmail(data.detail.email); setGoogle(proof); setVerify(true);
        return;
      }
      if (!data.access_token || !data.user) throw new Error(t('auth_unavailable'));
      saveAuth(data);
      router.replace(resolvePostAuthRedirect(await checkProfileStatus(), target));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth_unavailable'));
    } finally { setBusy(false); }
  }

  return <AuthShell title={t(verify ? 'auth_confirm' : register ? 'auth_signup' : 'auth_welcome')}
    description={t(google ? 'auth_link' : verify ? 'auth_first' : register ? 'auth_join' : 'auth_continue')}>
    <form className={styles.form} onSubmit={e => { e.preventDefault(); if (valid) void submit(google); }}>
      {!verify && <GoogleLogin onProof={proof => void submit(proof)} />}
      <div>
        <label className={styles.label} htmlFor="email">{t('auth_email')}</label>
        <input id="email" type="email" required autoComplete="username" className={styles.input}
          value={email} placeholder="name@example.com" maxLength={254} readOnly={!!google} disabled={busy}
          onChange={e => { setEmail(e.target.value.trim()); resetChallenge(); }} />
      </div>
      {!google && <div>
        <div className="flex items-baseline justify-between">
          <label className={styles.label} htmlFor="password">{t('ui_a621ab606db2a1')}</label>
          {!register && <Link href="/forgot-password" className={styles.link}>{t('ui_1d02d7f1c5c477')}</Link>}
        </div>
        <div className={styles.passwordField}>
          <input id="password" className={styles.input} required disabled={busy} value={password}
            onChange={e => setPassword(e.target.value)} type={visible ? 'text' : 'password'}
            autoComplete={register ? 'new-password' : 'current-password'} />
          <button className={styles.eye} type="button" onClick={() => setVisible(!visible)}
            aria-label={t(visible ? 'ui_dd1d07bd9ceb7f' : 'ui_ffe21a67119032')}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        {register && <p className={styles.hint}>{t('auth_password_rule')}</p>}
      </div>}
      {needsCode && <div>
        <label className={styles.label} htmlFor="verification">{t('auth_code')}</label>
        <div className={styles.codeRow}>
          <input className={styles.input} id="verification" autoComplete="one-time-code" inputMode="numeric"
            required maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, ''))} disabled={busy} />
          <button type="button" className={styles.sendButton} onClick={send}
            disabled={busy || !emailOk || seconds > 0}>{seconds ? seconds + ' s' : t(sent ? 'auth_resend' : 'auth_send')}</button>
        </div>
        {sent && <p className={styles.hint} role="status">{t('auth_sent')}</p>}
      </div>}
      {register && !google && <label className={styles.note}>
        <input type="checkbox" required checked={agreed} onChange={e => setAgreed(e.target.checked)} />
        {' '}{t('ui_d7ce794d0b865b')} <Link className="underline" href="/terms">{t('ui_9303687a9ccf13')}</Link>
        {t('ui_de1d5dd076fb7a')}<Link className="underline" href="/privacy">{t('ui_e464b41fd5c45b')}</Link>
      </label>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" disabled={!valid || busy} className={styles.primary}>
        {t(busy ? 'auth_busy' : verify ? 'auth_confirm_login' : register ? 'auth_signup' : 'ui_1e2df9c3075ae9')}
      </button>
    </form>
    <div className={styles.footer}>
      {!register && !verify && <Link className={styles.link}
        href={{ pathname: '/login', query: { method: 'phone', ...(target ? { redirect: target } : {}) } }}>
        {t('ui_352df91bd6570f')}</Link>}
      {verify ? <button className={styles.link} onClick={resetChallenge}>{t('auth_back')}</button>
        : <Link className={styles.link} href={(register ? '/login' : '/register') + suffix}>
          {t(register ? 'auth_to_login' : 'auth_to_register')}</Link>}
    </div>
  </AuthShell>;
}
