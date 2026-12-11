'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from 'react';
import { invokeWeChatPay, type WeChatPayParams } from '@/app/lib/wechat-payment';

export default function WeChatPaymentAction({ params }: { params: WeChatPayParams }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(localizedText('payment_wechat_confirm'));
  async function pay() {
    setBusy(true);
    try {
      const result = await invokeWeChatPay(params);
      setMessage(result === 'cancel' ? localizedText('ui_68a6bb376d5dbf') : localizedText('ui_e0da73a2ce85b7'));
      // Entitlements and success UI remain driven by the server's order status.
    } catch (error) {
      setMessage(error instanceof Error ? error.message : localizedText('ui_42fc677101fd1f'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-4 text-center">
      <UiButton variant="plain" type="button" disabled={busy} onClick={() => void pay()}
        className="min-h-12 w-full rounded-xl bg-[#238653] transition-colors hover:bg-[#1b7044] px-5 text-[15px] font-medium text-white disabled:opacity-50">
        {displayLabel(busy ? localizedText('ui_b890c0a21f0a81') : localizedText('ui_064464bf647781'))}
      </UiButton>
      <p role="status" className="mt-3 text-xs leading-6 text-[var(--color-text-secondary)]">{displayLabel(message)}</p>
    </div>
  );
}
