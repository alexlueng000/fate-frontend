'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';


import { ComponentType } from 'react';

interface Props {
  status: 'idle' | 'loading' | 'done' | 'error';
  content: string;
  expanded: boolean;
  error?: string;
  Markdown: ComponentType<{ content: string }>;
}

export function SimplifyPanel({ status, content, expanded, error, Markdown }: Props) {
  if (!expanded) return null;

  return (
    <div className="mt-2 rounded-xl border border-[var(--color-gold)]/30 bg-[var(--color-gold)]/5 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-[var(--color-gold)]/20">
        <span className="text-xs font-medium text-[var(--color-gold)]">{localizedText('ui_da201ff18f8368')}</span>
      </div>
      <div className="px-3 py-2">
        {status === 'loading' && !content && (
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[var(--color-text-muted)] border-t-[var(--color-gold)]" />
            <span>{localizedText('ui_41aa8321241bad')}</span>
          </div>
        )}
        {status === 'error' && !content && (
          <p className="text-sm text-red-500">{displayLabel(error ? localizedFormat('ui_12d09e27a769d1', { value0: error }) : localizedText('ui_750e947b26fdc9'))}</p>
        )}
        {content && (
          <div className="msg-md text-sm">
            <Markdown content={content} />
          </div>
        )}
      </div>
    </div>
  );
}
