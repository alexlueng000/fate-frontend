'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, DialogSurface as UiDialogSurface } from '@/app/components/ui';


import { useEffect, useId, useRef } from 'react';
import { Check, LoaderCircle, MessageCircle, ScanLine, ShieldCheck, X } from 'lucide-react';
import type { WeChatCheckout } from '@/app/lib/wechat-payment';
import WeChatPaymentAction from './WeChatPaymentAction';

type Props = {
  checkout: WeChatCheckout;
  productName: string;
  qrDataUrl: string | null;
  error?: string | null;
  success?: { title: string; description: string; actionLabel: string };
  onClose: () => void;
  onComplete: () => void;
};

export default function PaymentDialog({ checkout, productName, qrDataUrl, error, success, onClose, onComplete }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    element?.showModal();
    return () => {
      element?.close();
      previousFocus?.focus();
    };
  }, []);

  const amount = (checkout.order.amount_cents / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

  return (
    <UiDialogSurface ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); closeRef.current(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
      className="max-w-[400px] p-0">
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-3">
        <span className="text-xs tracking-[0.12em] text-[var(--color-text-secondary)]">{localizedText('ui_f8763c0384aea9')}</span>
        <UiButton variant="icon" type="button" onClick={onClose} aria-label={localizedText('ui_7594d9aeacd356')}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-text-muted)] transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]">
          <X size={20} strokeWidth={1.5} />
        </UiButton>
      </div>

      <div className="px-6 pb-7 pt-6 text-center sm:px-8">
        {success ? (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf3ed] text-[#26734b]"><Check size={28} /></div>
            <h2 id={titleId} className="text-xl font-medium">{displayLabel(success.title)}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(success.description)}</p>
            <p className="mt-5 text-2xl font-semibold tabular-nums">¥{displayLabel(amount)}</p>
            <UiButton variant="primary" type="button" onClick={onComplete} className="mt-6 min-h-12 w-full rounded-xl bg-[var(--color-primary)] px-4 text-sm font-medium text-white">{displayLabel(success.actionLabel)}</UiButton>
          </>
        ) : (
          <>
            <h2 id={titleId} className="text-base font-medium">{displayLabel(productName)}</h2>
            <p className="mt-4 flex items-baseline justify-center gap-1.5 font-sans tabular-nums">
              <span className="text-xl">¥</span><span className="text-[44px] font-semibold leading-none tracking-tight">{displayLabel(amount)}</span>
            </p>
            <p className="mt-3 text-xs text-[var(--color-text-muted)]">{localizedText('ui_ce33d10e1139af')}</p>

            <div className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-[#26734b]">
              <MessageCircle size={18} />{localizedText('ui_064464bf647781')}</div>
            {checkout.pay_params ? (
              <WeChatPaymentAction params={checkout.pay_params} />
            ) : (
              <>
                <div className="mx-auto mt-4 flex h-[200px] w-[200px] items-center justify-center rounded-2xl border border-[#e9e3db] bg-white p-3 shadow-sm">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qrDataUrl} alt={localizedText('ui_011b929580e298')} width={176} height={176} className="h-full w-full" />
                  ) : <LoaderCircle aria-label={localizedText('ui_15e74b0f191682')} size={28} className="animate-spin text-[var(--color-text-muted)]" />}
                </div>
                <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[var(--color-text-body)]"><ScanLine size={16} /><span className="sm:hidden">{localizedText('ui_9cee848becb18f')}</span><span className="hidden sm:inline">{localizedText('ui_1e12844425e72d')}</span></p>
                <p className="mt-2 text-xs leading-5 text-[var(--color-text-muted)] sm:hidden">{localizedText('ui_39744f46ad4715')}</p>
              </>
            )}
            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-5 text-red-700">{displayLabel(error)}</p>}
            <div className="mt-6 border-t border-dashed border-[var(--color-border)] pt-4">
              <p className="flex items-center justify-center gap-1.5 text-xs text-[var(--color-text-secondary)]"><ShieldCheck size={14} />{localizedText('ui_71c5d5e86bdd82')}</p>
            </div>
          </>
        )}
      </div>
    </UiDialogSurface>
  );
}
