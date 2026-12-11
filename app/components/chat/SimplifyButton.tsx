'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


type SimplifyStatus = 'idle' | 'loading' | 'done' | 'error';

interface Props {
  status: SimplifyStatus;
  expanded: boolean;
  onToggle: () => void;
  onRequest: () => void;
}

export function SimplifyButton({ status, expanded, onToggle, onRequest }: Props) {
  if (status === 'idle') {
    return (
      <UiButton variant="plain"
        onClick={onRequest}
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] transition-all"
        title={localizedText('ui_e6e4f37d2ea7c0')}
      >
        <span>📖</span>
        <span>{localizedText('ui_da201ff18f8368')}</span>
      </UiButton>
    );
  }

  if (status === 'loading') {
    return (
      <UiButton variant="plain"
        disabled
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-[var(--color-text-muted)] opacity-60 cursor-not-allowed"
      >
        <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[var(--color-text-muted)] border-t-[var(--color-gold)]" />
        <span>{localizedText('ui_1c5eed33cc8c1a')}</span>
      </UiButton>
    );
  }

  if (status === 'error') {
    return (
      <UiButton variant="plain"
        onClick={onRequest}
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-red-500 hover:bg-red-50 transition-all"
        title={localizedText('ui_965fb250e5fd07')}
      >
        <span>⚠️</span>
        <span>{localizedText('ui_b8784c8dd5636f')}</span>
      </UiButton>
    );
  }

  // done — toggle expand/collapse
  return (
    <UiButton variant="plain"
      onClick={onToggle}
      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all ${
        expanded
          ? 'text-[var(--color-gold)] bg-[var(--color-gold)]/10'
          : 'text-[var(--color-text-muted)] hover:text-[var(--color-gold)] hover:bg-[var(--color-gold)]/10'
      }`}
      title={displayLabel(expanded ? localizedText('ui_9be6240eb3bcf1') : localizedText('ui_f71db8bd093f40'))}
    >
      <span>📖</span>
      <span>{localizedText('ui_da201ff18f8368')}</span>
    </UiButton>
  );
}
