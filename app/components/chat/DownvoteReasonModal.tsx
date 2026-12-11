'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Modal as UiModal, Textarea as UiTextarea } from '@/app/components/ui';


import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { DOWNVOTE_REASONS, type RatingReason } from '@/app/lib/chat/rating';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: RatingReason, customReason?: string) => Promise<void>;
}

export function DownvoteReasonModal({ isOpen, onClose, onSubmit }: Props) {
  const [selectedReason, setSelectedReason] = useState<RatingReason | null>(null);
  const [customReason, setCustomReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedReason || isSubmitting) return;

    // 如果选择了"其他"，验证自定义理由
    if (selectedReason === 'other') {
      const trimmed = customReason.trim();
      if (trimmed.length < 15) {
        setError(localizedText('ui_e8f4bd6615c715'));
        return;
      }
    }

    setIsSubmitting(true);
    setError('');
    try {
      // 传递自定义理由（如果有）
      await onSubmit(selectedReason, selectedReason === 'other' ? customReason.trim() : undefined);
      setSubmitted(true);
      // 提交成功后重置状态
      setSelectedReason(null);
      setCustomReason('');
    } catch {
      setError(localizedText('ui_a7dbb0a80a7a5d'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setSelectedReason(null);
    setCustomReason('');
    setError('');
    setSubmitted(false);
    onClose();
  };

  if (submitted) {
    return (
      <UiModal open onClose={handleClose} title={localizedText('ui_89d6d39ec11db0')} size="md">
        <div className="space-y-5 py-3">
          <div role="status" className="space-y-3">
            <Check className="h-7 w-7 text-[var(--color-primary)]" aria-hidden="true" />
            <p className="text-lg leading-relaxed text-[var(--color-text-primary)]">{localizedText('ui_144fdd982dd76f')}</p>
            <p className="text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_2fde9572196123')}</p>
          </div>
          <UiButton variant="primary" onClick={handleClose} className="min-h-11 px-5">{localizedText('ui_2511bc6729d5f4')}</UiButton>
        </div>
      </UiModal>
    );
  }

  return (
    <UiModal open bare onClose={handleClose} title={localizedText('ui_50d082fdf2320a')} size="md" dismissible={!isSubmitting}>
      <div className="bg-[var(--color-bg-elevated)] rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
          <h3 className="text-lg font-medium text-[var(--color-text-primary)]">
            {localizedText('ui_50d082fdf2320a')}</h3>
          <UiButton variant="icon"
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg hover:bg-[var(--color-bg-hover)] transition-colors"
            aria-label={localizedText('ui_3fd47edce45b36')}
          >
            <X className="w-5 h-5 text-[var(--color-text-secondary)]" />
          </UiButton>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            {localizedText('ui_ebd58ab188df30')}</p>

          <div className="space-y-2">
            {DOWNVOTE_REASONS.map((reason) => (
              <label
                key={reason.value}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  selectedReason === reason.value
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-bg-hover)]'
                }`}
              >
                <UiChoiceInput
                  type="radio"
                  name="downvote-reason"
                  value={reason.value}
                  checked={selectedReason === reason.value}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setSelectedReason(e.target.value as RatingReason);
                    setError('');
                  }}
                  className="mt-0.5 w-4 h-4 text-[var(--color-primary)] border-[var(--color-border)] focus:ring-[var(--color-primary)]"
                />
                <div className="flex-1">
                  <div className="font-medium text-[var(--color-text-primary)]">
                    {displayLabel(reason.label)}
                  </div>
                  {reason.description && (
                    <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      {displayLabel(reason.description)}
                    </div>
                  )}
                </div>
              </label>
            ))}
          </div>

          {/* 自定义理由输入框（选择"其他"时显示） */}
          {selectedReason === 'other' && (
            <div className="mt-4">
              <UiTextarea
                value={customReason}
                disabled={isSubmitting}
                maxLength={500}
                aria-label={localizedText('ui_93cd6ce8768aeb')}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setError('');
                }}
                placeholder={localizedText('ui_bfeaec15cb766d')}
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 outline-none transition-all resize-none"
                rows={3}
              />
              <div className="flex items-center justify-between mt-1">
                <span className={`text-xs ${
                  customReason.trim().length < 15
                    ? 'text-red-500 font-medium'
                    : 'text-[var(--color-gold)] font-medium'
                }`}>
                  {displayLabel(customReason.trim().length < 15
                    ? localizedFormat('ui_ac21cd8bbbdec6', { value0: 15 - customReason.trim().length })
                    : localizedText('ui_e0846fe77cec6a'))}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {customReason.trim().length} {localizedText('ui_d3df947beabb58')}</span>
              </div>
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div role="alert" className="mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {displayLabel(error)}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-bg-card)]">
          <UiButton variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] transition-colors disabled:opacity-50"
          >
            {localizedText('ui_a839a547eedea3')}</UiButton>
          <UiButton variant="primary"
            onClick={handleSubmit}
            disabled={!selectedReason || isSubmitting || (selectedReason === 'other' && customReason.trim().length < 15)}
            className="text-sm"
          >
            {displayLabel(isSubmitting ? localizedText('ui_a628727ddade10') : localizedText('ui_16df7c1965e9cc'))}
          </UiButton>
        </div>
      </div>
    </UiModal>
  );
}
