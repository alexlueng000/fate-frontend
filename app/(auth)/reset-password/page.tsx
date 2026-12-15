'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard, Input as UiInput } from '@/app/components/ui';


import { useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { postJSON, api } from '@/app/lib/api';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowLeft, KeyRound, Check } from 'lucide-react';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get('email') || '';

  const [email, setEmail] = useState(emailFromQuery);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // 验证
  function validateEmail(v: string): boolean {
    const re = /^(?:[a-zA-Z0-9_!#$%&'*+/=?`{|}~^.-]+)@(?:[a-zA-Z0-9.-]+)\.[a-zA-Z]{2,}$/;
    return re.test(v);
  }

  const emailOk = useMemo(() => validateEmail(email), [email]);
  const codeOk = useMemo(() => /^\d{6}$/.test(code), [code]);
  const pwOk = useMemo(() => Array.from(password).length >= 12 && Array.from(password).length <= 128, [password]);
  const confirmOk = useMemo(
    () => confirmPassword === password && confirmPassword.length > 0,
    [password, confirmPassword]
  );

  const canSubmit = useMemo(
    () => emailOk && codeOk && pwOk && confirmOk && !submitting,
    [emailOk, codeOk, pwOk, confirmOk, submitting]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!codeOk) {
      setErr(localizedText('ui_658d68450034c3'));
      return;
    }
    if (!pwOk) {
      setErr(localizedText('auth_password_rule'));
      return;
    }
    if (!confirmOk) {
      setErr(localizedText('ui_58807745708ed7'));
      return;
    }

    setSubmitting(true);
    try {
      await postJSON<{ success: boolean; message: string }>(
        api('/auth/password-reset/reset'),
        { email, code, new_password: password }
      );
      setSuccess(true);
      // 3秒后跳转到登录页
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } catch (e: unknown) {
      setErr((e as Error)?.message || localizedText('ui_365e362e8a3e9b'));
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4 py-16">
        <UiCard className="relative w-full max-w-[26rem] card px-6 py-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[color-mix(in_oklch,var(--color-wuxing-wood)_28%,var(--color-border))] bg-[color-mix(in_oklch,var(--color-wuxing-wood)_8%,var(--color-bg-elevated))]">
            <Check className="h-6 w-6 text-[var(--color-wuxing-wood)]" />
          </div>
          <h1
            className="mb-2 text-xl font-medium text-[var(--color-text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_b2b756749e193d')}</h1>
          <p className="mb-5 text-sm leading-6 text-[var(--color-text-muted)]">
            {localizedText('ui_1edc9c30a91825')}</p>
          <Link
            href="/login"
            className="btn btn-secondary w-full"
          >
            {localizedText('ui_19e976b023c8f8')}</Link>
        </UiCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] px-4 py-16 sm:py-20">
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[28rem] items-center">
        <UiCard className="relative w-full card px-6 py-7 animate-scale-in sm:px-7 sm:py-8">
          {/* Header */}
          <div className="mb-6 text-center">
            <p className="mb-2 text-[0.8125rem] font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
              {localizedText('ui_025ce9384760db')}</p>
            <h1
              className="mb-2 text-xl font-medium text-[var(--color-text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {localizedText('ui_d70928debc2e80')}</h1>
            <p className="text-sm leading-6 text-[var(--color-text-muted)]">
              {localizedText('ui_b051e2cbb9621a')}</p>
          </div>

        {/* Error Alert */}
          {err && (
            <div className="mb-4 border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-3 text-sm leading-6 text-[var(--color-primary)]">
              {displayLabel(err)}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email (readonly if from query) */}
          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">
              {localizedText('ui_73075237fd0f05')}</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-hint)]" />
              <UiInput
                className="input !pl-12"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
                readOnly={!!emailFromQuery}
              />
            </div>
          </div>

          {/* Verification Code */}
          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">
              {localizedText('ui_bb015c60bafc8a')}</label>
            <div className="relative">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-hint)]" />
              <UiInput
                className="input !pl-12 text-center font-mono tracking-[0.5em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </div>
            {code.length > 0 && !codeOk && (
              <p className="mt-1 text-xs text-[var(--color-primary)]">{localizedText('ui_658d68450034c3')}</p>
            )}
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">
              {localizedText('ui_515e9c7cf7b29c')}</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-hint)]" />
              <UiInput
                className="input !pl-12 pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPw ? 'text' : 'password'}
                placeholder={localizedText('auth_password_rule')}
                autoComplete="new-password"
              />
              <UiButton variant="icon"
                type="button"
                aria-label={displayLabel(showPw ? localizedText('ui_dd1d07bd9ceb7f') : localizedText('ui_ffe21a67119032'))}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-text-hint)] hover:text-[var(--color-text-secondary)] transition-colors"
                onClick={() => setShowPw((v) => !v)}
              >
                {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </UiButton>
            </div>
            {password.length > 0 && !pwOk && (
              <p className="mt-1 text-xs text-[var(--color-primary)]">{localizedText('auth_password_rule')}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">
              {localizedText('ui_81b17bc0c362df')}</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-hint)]" />
              <UiInput
                className="input !pl-12"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                type={showPw ? 'text' : 'password'}
                placeholder={localizedText('ui_b3c58fe4d450cf')}
                autoComplete="new-password"
              />
            </div>
            {confirmPassword.length > 0 && !confirmOk && (
              <p className="mt-1 text-xs text-[var(--color-primary)]">{localizedText('ui_58807745708ed7')}</p>
            )}
          </div>

          {/* Submit */}
          <UiButton variant="primary"
            type="submit"
            disabled={!canSubmit}
            className="w-full btn btn-primary py-3 text-base font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {localizedText('ui_6e6b50724e0d54')}</>
            ) : (
              localizedText('ui_d70928debc2e80')
            )}
          </UiButton>

          {/* Back to forgot password */}
          <Link
            href="/forgot-password"
            className="flex min-h-11 items-center justify-center gap-2 text-sm text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="w-4 h-4" />
            {localizedText('ui_3143756c386d99')}</Link>
          </form>
        </UiCard>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--color-gold)]" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
