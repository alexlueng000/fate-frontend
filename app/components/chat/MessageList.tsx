'use client';

import { Msg, Paipan } from '@/app/lib/chat/types';
import { Fragment, ComponentType, ReactNode, useState } from 'react';
import Image from 'next/image';
import './reading-messages.css';
import { Mountain, UserRound } from 'lucide-react';
import { useUser } from '@/app/lib/auth';
import { MessageRating } from './MessageRating';
import { SuggestedQuestions } from './SuggestedQuestions';
import { parseSuggestedQuestions } from '@/app/lib/chat/parser';
import { WaitingResponse } from './WaitingResponse';
import { ReadingBody } from '@/app/components/consultation/ReadingBody';
import Link from 'next/link';
import { consultationSections } from '@/app/lib/consultation/sections';
import { splitReport } from '@/app/lib/report/sections';

export function MessageList({
  scrollRef,
  messages,
  Markdown,
  paipanData,
  onRated,
  onQuestionClick,
  onRegenerate,
  regenerating,
  loading,
  emptyText = '正在准备中…',
  emptyTitle,
  emptyDescription,
  emptyAction,
  containerClassName,
  conversationId,
}: {
  scrollRef?: React.MutableRefObject<HTMLDivElement | null> | React.RefObject<HTMLDivElement | null>;
  messages: Msg[];
  Markdown: ComponentType<{ content: string }>;
  paipanData?: Paipan;
  onRated?: (messageIndex: number, rating: { ratingType: 'up' | 'down'; reason?: string }) => void;
  onSimplify?: (index: number) => void;
  onSimplifyToggle?: (index: number) => void;
  onQuestionClick?: (question: string) => void;
  onRegenerate?: () => void;
  regenerating?: boolean;
  loading?: boolean;
  emptyText?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  containerClassName?: string;
  conversationId?: string | number | null;
}) {
  const { user } = useUser();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const userAvatarUrl = user?.avatar_url;
  const baseClass = containerClassName ?? 'rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)]';
  const savedConversationId = String(conversationId ?? '').replace(/^(bazi_conv_|liuyao_conv_|conv_)/, '');
  const reportMessageIndex = messages.findIndex(message => {
    if (message.role !== 'assistant' || message.streaming || !message.meta?.messageId) return false;
    const content = parseSuggestedQuestions(message.content).cleanedContent;
    const topic = consultationSections(content);
    const report = topic ?? splitReport(content);
    return (Boolean(topic) || report.standard) && report.sections.every(section => section.body.trim());
  });

  // Last assistant message that isn't the intro and isn't streaming — the only one we offer "regenerate" on.
  let lastRegenerableIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === 'assistant' && !m.streaming && m.meta?.kind !== 'intro') {
      lastRegenerableIdx = i;
      break;
    }
  }
  if (messages.length === 0) {
    return (
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto p-6 ${baseClass}`}
      >
        <div className="flex h-full min-h-[300px] items-center justify-center">
          <div className="mx-auto max-w-md text-center">
            <Mountain className="mx-auto mb-4 text-[var(--color-primary)]" size={30} strokeWidth={1.3} aria-hidden />
            {emptyTitle && (
              <h2 className="text-[1.25rem] font-medium text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>
                {emptyTitle}
              </h2>
            )}
            <p className={`${emptyTitle ? 'mt-3' : ''} text-[0.9375rem] leading-[1.8] text-[var(--color-text-muted)]`}>
              {emptyDescription ?? emptyText}
            </p>
            {emptyAction && <div className="mt-5">{emptyAction}</div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className={`flex-1 overflow-y-auto px-3 py-4 space-y-4 ${baseClass}`}
    >
      {messages.map((m, i) => {
        const isAssistant = m.role === 'assistant';
        const isIntro = m.meta?.kind === 'intro';
        const content = m.content || '';
        // Render-time parsing is intentional. It prevents protocol markers from
        // leaking when an SSE completion update races with React state, and also
        // repairs cached messages created before suggestedQuestions was stored.
        const parsed = isAssistant && !isIntro
          ? parseSuggestedQuestions(content)
          : { questions: [], cleanedContent: content };
        const displayContent = parsed.cleanedContent;
        const suggestedQuestions = m.suggestedQuestions?.length
          ? m.suggestedQuestions
          : parsed.questions;

        const before = messages[i-1]?.meta?.passId;
        const current = m.meta?.passId;
        return (
          <Fragment key={m.meta?.messageId || 'local-' + i}>
          {before !== current && <div className="flex items-center gap-3 text-xs text-[var(--color-text-secondary)]" role="separator">
            <span className="h-px flex-1 bg-[var(--color-border)]" />
            {current ? '专业解读 · 本题' : '回到日常对话'}
            <span className="h-px flex-1 bg-[var(--color-border)]" />
          </div>}
          <div data-deep={current ? true : undefined} data-speaker={m.role} aria-label={isAssistant ? '易凡解读' : '我的问题'} role="group" className={`flex gap-2 sm:gap-3 ${isAssistant ? '' : 'flex-row-reverse'}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-bg-alt)] text-[var(--color-text-muted)] sm:h-10 sm:w-10">
              {isAssistant ? (
                <Image src="/images/yifan-assistant-avatar.webp" alt="易凡命理助手" width={40} height={40} className="h-full w-full object-cover" />
              ) : userAvatarUrl && userAvatarUrl !== failedAvatarUrl ? (
                // Account avatars can use external hosts; load them without image optimization.
                <Image src={userAvatarUrl} alt="我的头像" width={40} height={40} unoptimized className="h-full w-full object-cover" onError={() => setFailedAvatarUrl(userAvatarUrl)} />
              ) : (
                <UserRound className="h-5 w-5" role="img" aria-label="我的头像" />
              )}
            </div>
            {/* Message Bubble */}
            <div className="flex flex-col min-w-0 flex-1">
              <div
                className={`rounded-[20px] px-3 py-2.5 sm:px-4 sm:py-3 ${
                  isAssistant
                    ? 'ink-assistant-message text-[var(--color-text-primary)]'
                    : 'bg-[var(--color-bg-alt)] text-[var(--color-text-primary)] max-w-[90%] sm:max-w-[75%] ml-auto'
                }`}
              >
                {isAssistant ? (
                  <>
                  {(m.meta?.kind === 'regenerated' || (i > 0 && messages[i - 1].role === 'assistant' && messages[i - 1].meta?.kind !== 'intro')) && !isIntro
                    && <p className="mb-3 text-xs text-[var(--color-text-muted)]">重新解读 · 原回答已保留</p>}
                  {
                  m.streaming && !displayContent.trim() ? (
                    <WaitingResponse />
                  ) : isIntro ? (
                    <div className="py-2">
                      <div className="msg-md">
                        <Markdown content={displayContent} />
                      </div>
                    </div>
                  ) : (
                    <ReadingBody content={displayContent} streaming={m.streaming} Markdown={Markdown} />
                  )
                  }
                  </>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-base leading-7">{content}</p>
                )}
              </div>

              {/* 操作按钮行 - 仅在AI消息且非流式状态且非开场白时显示 */}
              {isAssistant && !m.streaming && !isIntro && (
                <div className="flex justify-end items-center gap-1 mt-1 flex-wrap">
                  {i === reportMessageIndex && /^\d+$/.test(savedConversationId) && <Link href={`/reports/${savedConversationId}`} className="reading-pill mr-auto">查看完整报告</Link>}
                  {onRegenerate && m.meta?.messageId && i === lastRegenerableIdx && (
                    <button type="button" className="reading-pill" onClick={onRegenerate}
                      aria-label="重新解读这条回复" disabled={loading || regenerating}>
                      {regenerating ? '解读中…' : '重新解读'}
                    </button>
                  )}
                  {m.meta?.messageId && (
                    <MessageRating
                      key={m.meta.messageId}
                      messageId={m.meta.messageId}
                      userRating={m.userRating}
                      paipanData={paipanData}
                      onRated={(rating) => onRated?.(i, rating)}
                    />
                  )}
                </div>
              )}

              {/* 推荐问题 */}
              {isAssistant && !isIntro && !m.streaming && i === lastRegenerableIdx && suggestedQuestions.length > 0 && onQuestionClick && (
                <SuggestedQuestions
                  questions={suggestedQuestions}
                  onQuestionClick={onQuestionClick}
                  loading={loading}
                />
              )}
            </div>
          </div>
          </Fragment>
        );
      })}
    </div>
  );
}
