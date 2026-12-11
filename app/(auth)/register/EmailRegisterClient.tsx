'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Input as UiInput } from '@/app/components/ui';


import { Suspense, useMemo, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { postJSON, api } from '@/app/lib/api';
import { saveAuth, setUserCache, useUser, checkProfileStatus } from '@/app/lib/auth';
import { resolvePostAuthRedirect } from '@/app/lib/onboarding';
import AuthShell from '@/app/components/auth/AuthShell';
import styles from '@/app/components/auth/auth.module.css';
import { Mail, User as UserIcon, Lock, Eye, EyeOff, Loader2, Ticket, CheckCircle, XCircle } from 'lucide-react';



export type RegisterReq = {
  email: string;
  username: string;
  password: string;
  invitation_code: string;
};

export type User = {
  id: number;
  username: string;
  nickname?: string | null;
  avatar_url?: string | null;
  email: string;
};

export type RegisterResp =
  | { user: User; access_token?: string; token_type?: string }
  | { id: number; username: string; nickname?: string | null; avatar_url?: string | null; email: string };

function validateEmail(v: string): boolean {
  if (!v) return false;
  const re = /^(?:[a-zA-Z0-9_!#$%&'*+/=?`{|}~^.-]+)@(?:[a-zA-Z0-9.-]+)\.[a-zA-Z]{2,}$/;
  return re.test(v);
}

function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (!pw) return { score: 0, label: localizedText('ui_a174caa54ec1f9') };
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]|[^A-Za-z0-9]/.test(pw)) score++;
  const labels = [localizedText('ui_1d002ae82f08e5'), localizedText('ui_54630ee699eeaa'), localizedText('ui_91e25f4ddc6f6c'), localizedText('ui_bd4aa855c6729e'), localizedText('ui_53734eb66db999')];
  return { score, label: labels[Math.min(score, labels.length - 1)] };
}

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const redirect = searchParams.get('redirect');
  const redirectTarget = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect === '/' ? '/dashboard' : redirect
    : null;
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invitationCode, setInvitationCode] = useState('');

  const [agree, setAgree] = useState(true);
  const [showPw, setShowPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // 邀请码验证状态
  const [codeValidating, setCodeValidating] = useState(false);
  const [codeValid, setCodeValid] = useState<boolean | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  // 当用户状态更新后，根据是否有档案决定跳转目标
  useEffect(() => {
    if (!registerSuccess || !user) return;
    (async () => {
      const status = await checkProfileStatus();
      router.replace(resolvePostAuthRedirect(status, redirectTarget));
    })();
  }, [registerSuccess, redirectTarget, user, router]);

  const emailOk = useMemo(() => validateEmail(email), [email]);
  const pwStrength = useMemo(() => passwordStrength(password), [password]);
  const pwOk = useMemo(() => password.length >= 8 && pwStrength.score >= 2, [password, pwStrength]);
  const codeOk = useMemo(() => invitationCode.trim().length >= 4, [invitationCode]);

  const canSubmit = useMemo(() => {
    return emailOk && username.trim().length > 0 && pwOk && codeOk && codeValid === true && agree && !submitting;
  }, [emailOk, username, pwOk, codeOk, codeValid, agree, submitting]);

  // 验证邀请码
  async function validateInvitationCode() {
    if (!codeOk) {
      setCodeValid(null);
      setCodeError(null);
      return;
    }

    setCodeValidating(true);
    setCodeError(null);

    try {
      const resp = await postJSON<{ valid: boolean; message: string }>(
        api('/auth/validate-invitation-code'),
        { code: invitationCode.trim() }
      );
      setCodeValid(resp.valid);
      if (!resp.valid) {
        setCodeError(resp.message);
      }
    } catch (e: unknown) {
      setCodeValid(false);
      setCodeError((e as Error)?.message || localizedText('ui_105f55aa144ef8'));
    } finally {
      setCodeValidating(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);

    if (!codeOk) { setErr(localizedText('ui_884fcf3305da85')); return; }
    if (codeValid !== true) { setErr(localizedText('ui_019d03066d8482')); return; }
    if (!emailOk) { setErr(localizedText('ui_f941bc85446d89')); return; }
    if (!username.trim()) { setErr(localizedText('ui_c723b1fab58f5d')); return; }
    if (!pwOk) { setErr(localizedText('ui_564484799e7bc6')); return; }
    if (!agree) { setErr(localizedText('ui_3fffd189961948')); return; }

    setSubmitting(true);
    try {
      const body: RegisterReq = {
        email,
        username: username.trim(),
        password,
        invitation_code: invitationCode.trim(),
      };

      const resp = await postJSON<RegisterResp>(api('/auth/web/register'), body);

      if ('user' in resp && resp.user) {
        saveAuth(resp as { access_token: string; user: User });
      }

      let me: User | null = null;
      try {
        const r = await fetch(api('/me'), { credentials: 'include' });
        if (r.ok) me = (await r.json()) as User | null;
      } catch {}

      if (me) setUserCache(me);
      else if ('user' in resp && resp.user) setUserCache(resp.user);
      else {
        const fallbackUser: User = {
          id: (resp as { id?: number }).id ?? 0,
          username: (resp as { username?: string }).username ?? username,
          nickname: (resp as { nickname?: string }).nickname ?? null,
          avatar_url: (resp as { avatar_url?: string }).avatar_url ?? null,
          email: (resp as { email?: string }).email ?? email,
        };
        setUserCache(fallbackUser);
      }

      setOk(localizedText('ui_e3b69a36cb8a3a'));
      // 标记注册成功，等待 useEffect 检测到用户状态更新后跳转
      setRegisterSuccess(true);
    } catch (e: unknown) {
      setErr((e as Error)?.message || localizedText('ui_6d57824e03a149'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title={localizedText('ui_863e5f57e99764')} description={localizedText('ui_c713cb83dd5876')}>
        {/* Error/Success Alert */}
        {err && (
          <div role="alert" className={`${styles.error} mb-4`}>
            {displayLabel(err)}
          </div>
        )}
        {ok && (
          <div className="mb-4 rounded-[3px] border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-400">
            {displayLabel(ok)}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Invitation Code - First and prominent */}
          <div>
            <label htmlFor="register-invitationCode" className={styles.label}>
              {localizedText('ui_435cdc4ef12d53')}<span className="text-[var(--color-primary)]">*</span>
            </label>
            <div className="relative">
              <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
              <UiInput
                className={`${styles.input} !pl-10 !pr-12`}
                id="register-invitationCode" disabled={submitting}
                value={invitationCode}
                onChange={(e) => {
                  setInvitationCode(e.target.value.toUpperCase());
                  setCodeValid(null);
                  setCodeError(null);
                }}
                onBlur={validateInvitationCode}
                placeholder={localizedText('ui_884fcf3305da85')}
                autoComplete="off"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {codeValidating && <Loader2 className="w-4 h-4 animate-spin text-[var(--color-text-hint)]" />}
                {!codeValidating && codeValid === true && <CheckCircle className="w-4 h-4 text-green-500" />}
                {!codeValidating && codeValid === false && <XCircle className="w-4 h-4 text-[var(--color-primary)]" />}
              </div>
            </div>
            {codeError && (
              <p className="mt-1.5 text-xs text-[var(--color-primary)]">{displayLabel(codeError)}</p>
            )}
            {codeValid === true && (
              <p className="mt-1.5 text-xs text-green-500">{localizedText('ui_ab6814b20dbba4')}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="register-email" className={styles.label}>{localizedText('ui_73075237fd0f05')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
              <UiInput
                className={`${styles.input} !pl-10 !pr-12`}
                id="register-email" disabled={submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
                autoComplete="email"
              />
            </div>
            {!emailOk && email.length > 0 && (
              <p className="mt-1.5 text-xs text-[var(--color-primary)]">{localizedText('ui_4e992d96f94729')}</p>
            )}
          </div>

          {/* Username */}
          <div>
            <label htmlFor="register-username" className={styles.label}>{localizedText('ui_1a3f0617d6de8e')}</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
              <UiInput
                className={`${styles.input} !pl-10 !pr-12`}
                id="register-username" disabled={submitting}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={localizedText('ui_c723b1fab58f5d')}
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="register-password" className={styles.label}>
              {localizedText('ui_697ae47a7f5f1a')}<span className="text-[var(--color-text-hint)] font-normal">{localizedText('ui_e649d2afc16252')}</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
              <UiInput
                className={`${styles.input} !pl-10 !pr-12`}
                id="register-password" disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPw ? 'text' : 'password'}
                placeholder={localizedText('ui_8d6b0ba8bd1da7')}
                autoComplete="new-password"
              />
              <UiButton variant="plain"
                type="button"
                aria-label={displayLabel(showPw ? localizedText('ui_dd1d07bd9ceb7f') : localizedText('ui_ffe21a67119032'))} className={styles.eye}
                onClick={() => setShowPw((v) => !v)}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </UiButton>
            </div>
            <div className="mt-2">
              <div className="h-1 w-full rounded-full bg-[var(--color-bg-elevated)] overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${(pwStrength.score / 4) * 100}%`,
                    backgroundColor: pwStrength.score >= 3 ? '#22c55e' : pwStrength.score === 2 ? '#f59e0b' : '#ef4444',
                  }}
                />
              </div>
              <div className="mt-1 text-xs text-[var(--color-text-body)]">{localizedText('ui_a10d12216a8e95')}{displayLabel(pwStrength.label)}</div>
            </div>
          </div>

          {/* Agreement */}
          <label className="flex items-start gap-2.5 text-sm cursor-pointer">
            <UiChoiceInput
              type="checkbox"
              className="mt-0.5 w-4 h-4 rounded border-[var(--color-border)] bg-[var(--color-bg-elevated)] accent-[var(--color-primary)] cursor-pointer"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span className="text-xs text-[var(--color-text-body)] leading-relaxed">
              {localizedText('ui_d7ce794d0b865b')}<Link href="/terms" className="mx-1 text-[var(--color-text-body)] hover:underline">{localizedText('ui_9303687a9ccf13')}</Link>
              {localizedText('ui_de1d5dd076fb7a')}<Link href="/privacy" className="ml-1 text-[var(--color-text-body)] hover:underline">{localizedText('ui_e464b41fd5c45b')}</Link>
            </span>
          </label>

          {/* Submit */}
          <UiButton variant="plain"
            type="submit"
            disabled={!canSubmit}
            className={styles.primary}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {localizedText('ui_0debc065262a03')}</>
            ) : (
              <>
                {localizedText('ui_863e5f57e99764')}</>
            )}
          </UiButton>

        </form>
        <div className={styles.footer}>
          <Link href={redirectTarget ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'} className={styles.link}>{localizedText('ui_352df91bd6570f')}</Link>
          <Link href={redirectTarget ? `/login?method=email&redirect=${encodeURIComponent(redirectTarget)}` : '/login?method=email'} className={styles.link}>{localizedText('ui_e86923cf70bf18')}</Link>
        </div>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-bg)]" />}>
      <RegisterPageContent />
    </Suspense>
  );
}
