'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Textarea as UiTextarea } from '@/app/components/ui';


import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, PenLine } from 'lucide-react';

import {
  recordRelationshipTaskProgress,
  scheduleRelationshipTaskReview,
  type RelationshipTaskContext,
} from '@/app/lib/tasks/relationship';
import { relationshipProgressApi } from '@/app/lib/relationship-progress/api';
import { trackEvent } from '@/app/lib/analytics/track';

type RelationshipTaskCardProps = {
  task: RelationshipTaskContext | null;
  onTaskUpdate: (task: RelationshipTaskContext) => void;
};

function formatReviewDate(iso?: string) {
  if (!iso) return null;
  try {
    const date = new Date(iso);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  } catch {
    return null;
  }
}

export function RelationshipTaskCard({ task, onTaskUpdate }: RelationshipTaskCardProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [progress, setProgress] = useState('');
  const reviewDate = useMemo(() => formatReviewDate(task?.reviewDueAt), [task?.reviewDueAt]);

  if (!task) return null;

  const saveProgress = async () => {
    if (!progress.trim() || isSaving) return;
    const next = recordRelationshipTaskProgress(task, progress);
    setProgress('');
    setIsRecording(false);
    onTaskUpdate(next);
    trackEvent('relationship_progress_save', {
      payload: {
        mode: next.mode,
        has_review_due_at: Boolean(next.reviewDueAt),
      },
    });

    setIsSaving(true);
    try {
      const saved = await relationshipProgressApi.saveProgress(next, next.lastProgress ?? progress);
      onTaskUpdate(saved.task_context);
    } catch {
      onTaskUpdate(next);
    } finally {
      setIsSaving(false);
    }
  };

  const scheduleReview = async () => {
    if (isScheduling) return;
    const next = scheduleRelationshipTaskReview(task, 3);
    onTaskUpdate(next);
    trackEvent('relationship_review_schedule', {
      payload: {
        mode: next.mode,
        days: 3,
      },
    });

    setIsScheduling(true);
    try {
      const saved = await relationshipProgressApi.scheduleReview(next);
      onTaskUpdate(saved.task_context);
    } catch {
      onTaskUpdate(next);
    } finally {
      setIsScheduling(false);
    }
  };

  return (
    <div className="border border-[var(--color-primary)]/25 bg-[var(--color-bg-elevated)] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-[0.04em] text-[var(--color-primary)]">
          {localizedText('ui_f6972cb3afc220')}</p>
        <span className="text-xs text-[var(--color-text-muted)]">
          {displayLabel(task.mode === 'bazi' ? localizedText('ui_e980c8382e318c') : localizedText('ui_a4991d97df771b'))}
        </span>
      </div>
      <h3 className="text-sm font-medium leading-6 text-[var(--color-text-primary)]">
        {displayLabel(task.title)}
      </h3>
      <p className="mt-1 text-xs leading-5 text-[var(--color-text-secondary)]">
        {displayLabel(task.nextAction)}
      </p>

      {(task.lastProgress || reviewDate) && (
        <div className="mt-3 grid gap-2 border-t border-[var(--color-border)] pt-3 text-xs leading-5 text-[var(--color-text-secondary)]">
          {task.lastProgress && (
            <p>
              <span className="font-medium text-[var(--color-text-primary)]">{localizedText('ui_68c275e4d8390e')}</span>
              {displayLabel(task.lastProgress)}
            </p>
          )}
          {reviewDate && (
            <p>
              <span className="font-medium text-[var(--color-text-primary)]">{localizedText('ui_ef2c4af928a83a')}</span>
              {displayLabel(reviewDate)} {localizedText('ui_06c6ff4b090448')}</p>
          )}
        </div>
      )}

      {isRecording && (
        <div className="mt-3 border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-[var(--color-text-primary)]">
              {localizedText('ui_88daf095c19f51')}</span>
            <UiTextarea
              value={progress}
              onChange={(event) => setProgress(event.target.value)}
              rows={3}
              placeholder={localizedText('ui_9b9f58c874d58f')}
              className="w-full resize-none rounded-[3px] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm leading-6 text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-hint)] focus:border-[var(--color-primary)] focus:ring-[3px] focus:ring-[rgba(181,68,52,0.12)]"
            />
          </label>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <UiButton variant="primary"
              type="button"
              onClick={saveProgress}
              disabled={!progress.trim() || isSaving}
              className="inline-flex min-h-10 items-center justify-center rounded-[3px] bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {displayLabel(isSaving ? localizedText('ui_a1a1720d3eb58a') : localizedText('ui_d82e60019747c0'))}
            </UiButton>
            <UiButton variant="plain"
              type="button"
              onClick={() => {
                setProgress('');
                setIsRecording(false);
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-[3px] px-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)]"
            >
              {localizedText('ui_2cd0f3be8738a8')}</UiButton>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link
          href={task.href}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
        >
          {localizedText('ui_561627faabcf97')}<ArrowRight className="h-4 w-4" strokeWidth={1.6} />
        </Link>
        <UiButton variant="plain"
          type="button"
          onClick={() => setIsRecording((current) => !current)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] px-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
        >
          <PenLine className="h-4 w-4" strokeWidth={1.6} />
          {localizedText('ui_7e3aff0610b469')}</UiButton>
        <UiButton variant="plain"
          type="button"
          onClick={scheduleReview}
          disabled={isScheduling}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] px-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
        >
          <CalendarClock className="h-4 w-4" strokeWidth={1.6} />
          {displayLabel(isScheduling ? localizedText('ui_f5ccf33df7800b') : localizedText('ui_812a9e64721f3e'))}
        </UiButton>
        <Link
          href="/relationship"
          className="inline-flex min-h-11 items-center justify-center rounded-[3px] px-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
        >
          {localizedText('ui_a17037b65df0c9')}</Link>
      </div>
    </div>
  );
}
