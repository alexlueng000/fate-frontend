'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { locale, t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Modal as UiModal } from '@/app/components/ui';

import Link from 'next/link';

interface DisclaimerModalProps {
  open: boolean;
  onAccept: () => void;
}

const DECLARATION_ITEMS = [
  {
    title: localizedText('ui_f2f23ac7f0cba7'),
    body: localizedText('ui_d536f6660ce13f'),
  },
  {
    title: localizedText('ui_b0ddf9f4ced603'),
    body: localizedText('ui_95db7f0a4a7beb'),
  },
  {
    title: localizedText('ui_31cc224fe83b7b'),
    body: localizedText('ui_3da31f1828ae63'),
  },
  {
    title: localizedText('ui_fd3d09f7c4c413'),
    body: localizedText('ui_37dc0426b13311'),
  },
  {
    title: localizedText('ui_367267d22cc3ea'),
    body: localizedText('ui_a39913502f10a2'),
  },
  {
    title: localizedText('ui_5b92ba24fd02f6'),
    body: localizedText('ui_20638a6b9ce220'),
  },
] as const;

export function DisclaimerModal({ open, onAccept }: DisclaimerModalProps) {
  if (!open) return null;

  return (
    <UiModal open bare className="ink-consent" onClose={() => undefined} title={localizedText('ui_8b66cc084c6230')} size="md" dismissible={false} aria-labelledby="disclaimer-title">
      {/* 弹窗内容 */}
      <div
        aria-labelledby="disclaimer-title"
        className="relative flex max-h-[calc(100dvh-3rem)] min-h-0 w-full max-w-3xl animate-scale-in flex-col overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-card)] shadow-[var(--shadow-lg)] sm:h-auto sm:max-h-[min(660px,calc(100dvh-3rem))]"
      >
        {/* 标题 */}
        <div className="flex-shrink-0 border-b border-[var(--color-border)] px-4 py-3 sm:px-8 sm:py-5">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="min-w-0 space-y-2">
              <h2
                id="disclaimer-title"
                className="text-[1.375rem] font-medium leading-[1.25] text-[var(--color-text-primary)] sm:text-[1.875rem]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {localizedText('ui_8b66cc084c6230')}</h2>
              <p className="max-w-2xl text-[0.875rem] leading-[1.55] text-[var(--color-text-secondary)] sm:text-[0.9375rem] sm:leading-[1.75]">
                {localizedText('ui_51fdb58badc9b8')}</p>
            </div>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-8">
          <p className="mb-3 text-sm leading-6 text-[var(--color-text-secondary)]">
            {localizedText('consent_summary')}
          </p>
          {DECLARATION_ITEMS.map(item => (
            <details key={item.title} className="border-t border-[var(--color-border)]">
              <summary className="cursor-pointer py-3 text-sm font-medium">{displayLabel(item.title)}</summary>
              <p className="pb-4 text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(item.body)}</p>
            </details>
          ))}
          <div className="flex gap-6 border-t border-[var(--color-border)] text-sm text-[var(--color-primary)] underline underline-offset-4">
            <Link href="/terms" className="pt-4 pb-2">{localizedText('ui_9303687a9ccf13')}</Link>
            <Link href="/privacy" className="pt-4 pb-2">{localizedText('ui_e464b41fd5c45b')}</Link>
          </div>
        </div>

        {/* 同意按钮 */}
        <div className="flex-shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-card)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-5">
          <div className="flex items-center gap-4">
            {locale === 'zh-Hant' && <Link href="/" className="shrink-0 px-2 py-3 text-sm text-[var(--color-text-secondary)] hover:underline">{localizedText('consent_leave')}</Link>}
            <UiButton variant="primary" onClick={onAccept} className="btn btn-primary min-h-11 flex-1 text-base font-medium">
              {localizedText('ui_d7ce794d0b865b')}
            </UiButton>
          </div>
          <p className="mt-2 text-center text-[0.75rem] leading-5 text-[var(--color-text-secondary)] sm:mt-3">
            {localizedText('ui_a0dbf57804e62b')}</p>
        </div>
      </div>
    </UiModal>
  );
}
