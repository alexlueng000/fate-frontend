'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { getRating, submitRating, type RatingReason } from '@/app/lib/chat/rating';
import { DownvoteReasonModal } from './DownvoteReasonModal';

interface Props {
  messageId: number;
  userRating?: { ratingType: 'up' | 'down'; reason?: string };
  paipanData?: any;
  onRated: (rating: { ratingType: 'up' | 'down'; reason?: string }) => void;
}

export function MessageRating({ messageId, userRating, paipanData, onRated }: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [savedRating, setSavedRating] = useState(userRating);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const currentRating = savedRating?.ratingType;

  useEffect(() => {
    let active = true;
    getRating(messageId).then(data => {
      if (!active) return;
      const rating = data.user_rating;
      setSavedRating(rating && (rating.rating_type === 'up' || rating.rating_type === 'down')
        ? { ratingType: rating.rating_type, reason: rating.reason } : undefined);
    }).catch(() => {
      if (active) setError(localizedText('ui_6226b3f564dc21'));
    }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [messageId]);

  const handleUpvote = async () => {
    if (isSubmitting || isLoading || currentRating === 'up') return;
    setError('');
    // 如果已经点赞，取消点赞（通过提交相同评价来更新，或者可以添加取消逻辑）
    // 这里简化处理：点击即提交/更新评价
    setIsSubmitting(true);
    try {
      await submitRating(messageId, 'up');
      setSavedRating({ ratingType: 'up' });
      onRated({ ratingType: 'up' });
    } catch (error) {
      console.error('点赞失败:', error);
      setError(localizedText('ui_8a28b519addf8c'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownvote = async (reason: RatingReason, customReason?: string) => {
    setIsSubmitting(true);
    try {
      await submitRating(messageId, 'down', reason, paipanData, customReason);
      setSavedRating({ ratingType: 'down', reason: customReason || reason });
      setError('');
      onRated({ ratingType: 'down', reason: customReason || reason });
    } catch (error) {
      console.error('点踩失败:', error);
      throw error;  // 重新抛出错误，让 Modal 处理
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownvoteClick = () => {
    // 如果已经点踩，不允许再次点击
    if (currentRating === 'down') {
      return;
    }
    setIsModalOpen(true);
  };

  return (
    <>
      <div className="flex items-center gap-1">
        {/* 点赞按钮 */}
        <UiButton variant="plain"
          onClick={handleUpvote}
          disabled={isSubmitting || isLoading || currentRating === 'down'}
          aria-pressed={currentRating === 'up'}
          className={`p-1.5 rounded-lg transition-all ${
            currentRating === 'up'
              ? 'text-[var(--color-gold)] bg-[var(--color-gold)]/20 shadow-sm'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-gold)] hover:bg-[var(--color-bg-hover)]'
          } ${currentRating === 'down' ? 'opacity-40 cursor-not-allowed' : ''} ${isSubmitting ? 'opacity-50' : ''}`}
          aria-label={localizedText('ui_aced5d7f9fc9be')}
          title={displayLabel(currentRating === 'up' ? localizedText('ui_c903960ea17423') : localizedText('ui_aced5d7f9fc9be'))}
        >
          <ThumbsUp className={`w-4 h-4 ${currentRating === 'up' ? 'fill-current' : ''}`} />
        </UiButton>

        {/* 点踩按钮 */}
        <UiButton variant="plain"
          onClick={handleDownvoteClick}
          disabled={isSubmitting || isLoading || currentRating === 'up' || currentRating === 'down'}
          aria-pressed={currentRating === 'down'}
          className={`p-1.5 rounded-lg transition-all ${
            currentRating === 'down'
              ? 'text-[var(--color-primary)] bg-[var(--color-primary)]/20 shadow-sm'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-hover)]'
          } ${currentRating === 'up' || currentRating === 'down' ? 'opacity-40 cursor-not-allowed' : ''} ${isSubmitting ? 'opacity-50' : ''}`}
          aria-label={localizedText('ui_85b73b139d61bc')}
          title={displayLabel(currentRating === 'down' ? localizedText('ui_f03e2f46ddaebc') : localizedText('ui_85b73b139d61bc'))}
        >
          <ThumbsDown className={`w-4 h-4 ${currentRating === 'down' ? 'fill-current' : ''}`} />
        </UiButton>
      </div>
      <span role="status" className="text-xs text-[var(--color-text-secondary)]">
        {displayLabel(error || (isSubmitting ? localizedText('ui_6bdb4435095e5d') : currentRating === 'up' ? localizedText('ui_c903960ea17423') : currentRating === 'down' ? localizedText('ui_f824947b0404c1') : ''))}
      </span>

      {/* 点踩原因弹窗 */}
      <DownvoteReasonModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleDownvote}
      />
    </>
  );
}
