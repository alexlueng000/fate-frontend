'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

export function QuickActions({
  disabled,
  buttons,
  onClick,
  primary = false,
}: {
  disabled: boolean;
  buttons: Array<{ label: string; prompt: string }>;
  onClick: (label: string, prompt: string) => void;
  primary?: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-card)]">
      {/* 标题栏 - 移动端可点击折叠 */}
      <UiButton variant="plain"
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 sm:cursor-default"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--color-gold)] flex-shrink-0" />
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">{localizedText('ui_b5bdb08f1fd0f7')}</span>
        </div>
        {/* 折叠图标 - 仅移动端显示 */}
        <div className="sm:hidden">
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-[var(--color-text-muted)]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)]" />
          )}
        </div>
      </UiButton>

      {/* 按钮区域 - 移动端可折叠，桌面端始终显示 */}
      <div
        className={`px-4 pb-3 transition-all duration-200 ${
          isExpanded ? 'block' : 'hidden'
        } sm:block`}
      >
        <div className="flex flex-wrap gap-2">
          {buttons.map((b) => (
            <UiButton variant="plain"
              key={b.label}
              type="button"
              disabled={disabled}
              onClick={() => onClick(b.label, b.prompt)}
              className={`min-h-11 px-3 py-2 rounded-[var(--radius-md)] border text-left text-sm font-medium leading-5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                primary
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white hover:opacity-90'
                  : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/35 hover:text-[var(--color-text-primary)]'
              }`}
              title={displayLabel(b.label)}
            >
              {displayLabel(b.label)}
            </UiButton>
          ))}
        </div>
      </div>
    </div>
  );
}
