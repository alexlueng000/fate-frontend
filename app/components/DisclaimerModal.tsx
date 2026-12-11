'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Modal as UiModal } from '@/app/components/ui';


import Link from 'next/link';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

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
    <UiModal open bare onClose={onAccept} title={localizedText('ui_8b66cc084c6230')} size="xl" dismissible={false} aria-labelledby="disclaimer-title">
      {/* 弹窗内容 */}
      <div
        aria-labelledby="disclaimer-title"
        className="relative flex h-[78dvh] max-h-[680px] min-h-0 w-full max-w-3xl animate-scale-in flex-col overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-card)] shadow-[var(--shadow-lg)] sm:h-auto sm:max-h-[min(760px,calc(100dvh-3rem))]"
      >
        {/* 标题 */}
        <div className="flex-shrink-0 border-b border-[var(--color-border)] px-4 py-3 sm:px-8 sm:py-7">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-bg)] sm:h-9 sm:w-9">
              <AlertTriangle className="h-4 w-4 text-[var(--color-primary)] sm:h-5 sm:w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1.5 sm:space-y-2">
              <p className="hidden text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)] sm:block">
                Before You Continue
              </p>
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

        {/* 可滚动声明内容 */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-8 sm:py-6">
          <ol className="space-y-4 sm:space-y-5">
            {DECLARATION_ITEMS.map((item, index) => (
              <li
                key={item.title}
                className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-t border-[var(--color-border)] pt-4 first:border-t-0 first:pt-0 sm:gap-x-4 sm:pt-5"
              >
                <span className="pt-1 font-mono text-[0.75rem] text-[var(--color-primary)] tabular-nums">
                  {displayLabel(String(index + 1).padStart(2, '0'))}
                </span>
                <div className="space-y-2">
                  <h3 className="text-[1rem] font-medium text-[var(--color-text-primary)]">
                    {displayLabel(item.title)}
                  </h3>
                  <p className="text-[0.9375rem] leading-[1.7] text-[var(--color-text-secondary)] sm:leading-[1.8]">
                    {displayLabel(item.body)}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:mt-6 sm:p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--color-mist-deep)]" aria-hidden="true" />
              <p className="text-[0.875rem] leading-[1.75] text-[var(--color-text-secondary)]">
                {localizedText('ui_40921839e5ad02')}<Link href="/terms" className="mx-1 text-[var(--color-primary)] underline-offset-2 hover:underline">
                  {localizedText('ui_9303687a9ccf13')}</Link>
                {localizedText('ui_3d7114281f5b59')}<Link href="/privacy" className="mx-1 text-[var(--color-primary)] underline-offset-2 hover:underline">
                  {localizedText('ui_e464b41fd5c45b')}</Link>
                {localizedText('ui_648f8daca66a05')}</p>
            </div>
          </div>
        </div>

        {/* 同意按钮 */}
        <div className="flex-shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-card)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-5">
          <UiButton variant="primary"
            onClick={onAccept}
            className="btn btn-primary min-h-11 w-full text-[1rem] font-medium"
          >
            {localizedText('ui_d7ce794d0b865b')}</UiButton>
          <p className="mt-2 text-center text-[0.75rem] leading-5 text-[var(--color-text-hint)] sm:mt-3">
            {localizedText('ui_a0dbf57804e62b')}</p>
        </div>
      </div>
    </UiModal>
  );
}
