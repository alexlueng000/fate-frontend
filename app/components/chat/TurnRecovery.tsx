'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


export function TurnRecovery({ error, notice, hasDraft, busy, recover }: {
  error: string | null; notice: string | null; hasDraft: boolean; busy: boolean; recover: () => Promise<void>;
}) {
  return <>
    {error && <div role="alert" className="rounded-[24px] border border-[var(--color-primary)]/25 bg-[var(--color-bg-card)] p-5 text-sm text-[var(--color-text-secondary)]">
      <p className="font-medium text-[var(--color-text-primary)]">{localizedText('ui_04d1aec13e4662')}</p>
      <p className="mt-2 leading-7">{displayLabel(error)}</p>
      <p className="mt-2 text-xs leading-6">{localizedText('ui_78ee5fd5cfce2a')}</p>
      {hasDraft && <UiButton variant="secondary" type="button" className="btn btn-secondary mt-3" disabled={busy} onClick={() => void recover()}>
        {displayLabel(busy ? localizedText('ui_a1d122a5285430') : localizedText('ui_57d5953a2f73c7'))}</UiButton>}
    </div>}
    {notice && <p role="status" className="text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(notice)}</p>}
  </>;
}
