'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import Link from 'next/link';
import { ArrowRight, History, RefreshCw } from 'lucide-react';

import type { ConversationListItem, HistoryType } from '@/app/lib/history/api';
import {
  conversationHref,
  displayTitle,
  formatRelative,
  previewText,
} from './helpers';
import { trackEvent } from '@/app/lib/analytics/track';

type LatestConversation = {
  item: ConversationListItem;
  type: HistoryType;
} | null;

type ContinueLastCardProps = {
  latest: LatestConversation;
  loading: boolean;
};

function LoadingState() {
  return (
    <div className="border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[0_2px_12px_rgba(60,40,20,0.08)] sm:p-8">
      <div className="mb-4 flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)]">
        <RefreshCw className="h-4 w-4 text-[var(--color-text-muted)]" strokeWidth={1.6} />
        {localizedText('ui_22cf73fc1bba98')}</div>
      <div className="space-y-3">
        <div className="h-5 w-40 bg-[var(--color-bg-hover)]" />
        <div className="h-4 w-full max-w-xl bg-[var(--color-bg-hover)]" />
        <div className="h-4 w-3/4 bg-[var(--color-bg-hover)]" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[0_2px_12px_rgba(60,40,20,0.08)] sm:p-8">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)]">
        <History className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h2 className="font-serif text-lg font-medium text-[var(--color-text-primary)]">{localizedText('ui_3094907af5c393')}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
        {localizedText('ui_e0a93e6aa0ba6e')}</p>
    </div>
  );
}

function typeLabel(type: HistoryType) {
  return type === 'bazi' ? '八字 · 长期趋势' : '六爻 · 具体事项';
}

export function ContinueLastCard({ latest, loading }: ContinueLastCardProps) {
  if (loading) return <LoadingState />;
  if (!latest) return <EmptyState />;

  const href = conversationHref(latest.item, latest.type);
  const question = previewText(latest.item, latest.type === 'bazi' ? '上次的八字问题' : '上次的六爻问题');
  const conclusion = latest.item.digest?.summary || latest.item.last_assistant_preview || '暂无解读摘要，可打开记录查看。';

  return (
    <div className="border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[0_2px_12px_rgba(60,40,20,0.08)] sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)]">
          <RefreshCw className="h-4 w-4 text-[var(--color-text-muted)]" strokeWidth={1.6} />
          {localizedText('ui_cf3c0d41eadaae')}</div>
        <span className="text-xs text-[var(--color-text-muted)]">{displayLabel(formatRelative(latest.item.updated_at))}</span>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_220px] lg:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
            {displayLabel(typeLabel(latest.type))}
          </p>
          <h2 className="mt-2 font-serif text-[1.55rem] font-medium leading-snug text-[var(--color-text-primary)] sm:text-[1.9rem]">
            {displayLabel(displayTitle(latest.item, latest.type))}
          </h2>
          <p className="mt-3 max-w-[64ch] text-[16px] leading-7 text-[var(--color-text-body)]">
            {localizedText('ui_b9077c2299e75e')}{displayLabel(question)}
          </p>
          <div className="mt-5 grid gap-3 border-t border-[var(--color-border)] pt-4">
            <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
              <span className="font-medium text-[var(--color-text-primary)]">{localizedText('ui_fcb37c3a1f750a')}</span>
              {displayLabel(conclusion)}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            href={href}
            onClick={() => {
              trackEvent('conversation_continue_click', {
                payload: {
                  type: latest.type,
                  conversation_id: latest.item.id,
                  source: 'dashboard_continue_card',
                },
              });
            }}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] bg-[var(--color-primary)] px-5 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
          >
            {localizedText('ui_f97872382f182b')}<ArrowRight className="h-4 w-4" strokeWidth={1.6} />
          </Link>
          <Link
            href={href}
            onClick={() => {
              trackEvent('history_view', {
                payload: {
                  source: 'dashboard_continue_card',
                },
              });
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] px-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
          >
            {localizedText('ui_e3971fead38019')}</Link>
        </div>
      </div>
    </div>
  );
}
