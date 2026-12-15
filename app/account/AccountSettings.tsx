'use client';

import { useEffect, useState } from 'react';
import { PencilLine } from 'lucide-react';
import { api, authHeaders } from '@/app/lib/api';
import { clearAuth, currentUser, setUserCache, type User } from '@/app/lib/auth';
import { t } from '@/app/lib/i18n';
import styles from './account.module.css';
import form from '@/app/components/auth/auth.module.css';

async function request(path: string, method: string, payload?: object) {
  const response = await fetch(api('/me' + path), {
    method, headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const reason = data?.detail;
    if (reason === 'username_taken') throw new Error(t('account_taken'));
    if (reason === 'sms_unavailable') throw new Error(t('account_sms_unavailable'));
    if (reason === 'code_invalid' || reason === 'auth_limited' || reason === 'mail_unavailable') {
      throw new Error(t(reason));
    }
    throw new Error(t(response.status === 401 ? 'account_expired' : 'auth_unavailable'));
  }
  return data;
}

export function UsernameEditor({ user }: { user: User }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const name = draft?.trim() ?? '';
  const valid = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,31}$/u.test(name);

  async function save() {
    if (!valid || busy) return;
    setError(''); setBusy(true);
    try {
      const result = await request('/username', 'PATCH', { username: name });
      const cached = currentUser();
      if (result.id !== user.id || cached?.id !== user.id) throw new Error(t('account_expired'));
      setUserCache({ ...cached, username: result.username, nickname: result.nickname });
      setDraft(null); setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('auth_unavailable'));
    } finally { setBusy(false); }
  }

  if (draft === null) return <div className="flex flex-wrap items-center gap-3">
    <button type="button" className={form.link} onClick={() => {
      setError(''); setSaved(false); setDraft(user.nickname || user.username || '');
    }}><PencilLine size={15} aria-hidden />{t('account_edit')}</button>
    {saved && <span role="status" className={form.hint}>{t('account_saved')}</span>}
  </div>;

  return <form className="mt-3" onSubmit={e => { e.preventDefault(); void save(); }}>
    <label className={form.label} htmlFor="username">{t('account_name')}</label>
    <input autoFocus className={form.input} id="username" value={draft} disabled={busy} required
      aria-describedby="name-rule" aria-invalid={!valid}
      onChange={e => { setDraft(e.target.value); setError(''); }}
      onKeyDown={e => { if (e.key === 'Escape' && !busy) setDraft(null); }} />
    <p id="name-rule" className={form.hint}>{t('account_rule')}</p>
    {error && <p className={form.error} role="alert">{error}</p>}
    <div className="mt-2 flex items-center gap-4">
      <button className={form.sendButton} disabled={busy || !valid}>{t(busy ? 'auth_busy' : 'account_save')}</button>
      <button type="button" className={form.link} disabled={busy} onClick={() => setDraft(null)}>{t('account_cancel')}</button>
    </div>
  </form>;
}

export function CloseAccount({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (seconds === 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(remove: boolean) {
    if (busy || (remove && (!confirmed || code.length !== 6))) return;
    setBusy(true); setError('');
    try {
      if (!remove) {
        await request('/deletion-code', 'POST');
        setSent(true); setCode(''); setSeconds(60);
        return;
      }
      const result = await request('', 'DELETE', { code, confirm: true });
      if (result.deleted !== true) throw new Error(t('auth_unavailable'));
      clearAuth();
      localStorage.removeItem('default_birth_data');
      localStorage.removeItem('profile-onboarding:v1:' + user.id);
      localStorage.removeItem('fate_guest_session_id');
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('liuyao:active_conv:')) localStorage.removeItem(key);
      }
      for (const key of Object.keys(sessionStorage)) {
        if (/^(paipan:preview:|bazi:|liuyao:|bootstrap_reply$|paipan$)/.test(key)) sessionStorage.removeItem(key);
      }
      window.location.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('auth_unavailable'));
    } finally { setBusy(false); }
  }

  if (!open) return <button type="button" className={form.link} onClick={() => setOpen(true)}>
    {t('account_close')}
  </button>;

  return <section className="mt-5 max-w-lg" aria-labelledby="close-heading">
    <h2 id="close-heading" className={styles.sectionTitle}>{t('account_close')}</h2>
    <p className={form.note + ' my-3'}>{t('account_warning')}</p>
    {user.email || user.phone ? <form onSubmit={e => { e.preventDefault(); void submit(true); }}>
      <label htmlFor="close-code" className={form.label}>
        {t(user.email ? 'auth_code' : 'ui_18e6bb3f99681f')} · {user.email || '•••• ' + user.phone?.slice(-4)}
      </label>
      <div className={form.codeRow}>
        <input className={form.input} id="close-code" required inputMode="numeric" pattern="[0-9]{6}"
          maxLength={6} autoComplete="one-time-code" value={code} disabled={busy}
          onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
        <button type="button" disabled={busy || seconds > 0} className={form.sendButton}
          onClick={() => void submit(false)}>{seconds ? seconds + ' s' : t(sent ? 'auth_resend' : 'auth_send')}</button>
      </div>
      {sent && <p className={form.hint} role="status">{t(user.email ? 'auth_sent' : 'account_sms_sent')}</p>}
      <label className={form.note + ' my-4 flex items-center gap-2'}>
        <input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
        {t('account_ack')}
      </label>
      {error && <p className={form.error} role="alert">{error}</p>}
      <button className={form.primary} disabled={!confirmed || code.length !== 6 || busy}>
        {t(busy ? 'auth_busy' : 'account_confirm')}
      </button>
    </form> : <p className={form.note}>{t('account_no_email')}</p>}
    <button className={form.link} disabled={busy} onClick={() => {
      setConfirmed(false); setCode(''); setError(''); setOpen(false);
    }}>{t('account_cancel')}</button>
  </section>;
}
