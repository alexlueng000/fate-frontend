// lib/chat/rating.ts
import { api, authHeaders, postJSON } from '@/app/lib/api';
import type { Paipan } from './types';

export type { Paipan } from './types';
export type RatingType = 'up' | 'down';
export type RatingReason = 'inaccurate' | 'irrelevant' | 'unclear' | 'inappropriate' | 'other';

export interface MessageRatingCreate {
  rating_type: RatingType;
  reason?: RatingReason;
  custom_reason?: string;  // 自定义理由（当reason=other时）
  paipan_data?: Paipan;
}

export interface MessageRatingResp {
  id: number;
  rating_type: string;
  reason?: string;
  created_at: string;
}

export interface UserRatingResp {
  message_id: number;
  user_rating?: MessageRatingResp;
}

export interface MessageRatingOkResp {
  ok: boolean;
}

/**
 * 提交消息评价（点赞/点踩）
 * @param messageId 消息ID
 * @param ratingType 评价类型：up=点赞, down=点踩
 * @param reason 点踩原因（仅在ratingType=down时需要）
 * @param paipanData 命盘数据（点踩时保存用于后续分析）
 * @param customReason 自定义理由（当reason=other时提供）
 */
export async function submitRating(
  messageId: number,
  ratingType: RatingType,
  reason?: RatingReason,
  paipanData?: Paipan,
  customReason?: string
): Promise<MessageRatingOkResp> {
  const body: MessageRatingCreate = {
    rating_type: ratingType,
  };

  if (reason) {
    body.reason = reason;
  }

  if (customReason) {
    body.custom_reason = customReason;
  }

  if (paipanData) {
    body.paipan_data = paipanData;
  }

  return postJSON<MessageRatingOkResp>(
    api(`/chat/messages/${messageId}/rating`),
    body,
    { headers: authHeaders() }
  );
}

/**
 * 获取当前用户对指定消息的评价状态
 * @param messageId 消息ID
 */
export async function getRating(messageId: number): Promise<UserRatingResp> {
  const r = await fetch(api(`/chat/messages/${messageId}/rating`), {
    headers: authHeaders(),
    cache: 'no-store',
    credentials: 'include',
  });

  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(text || `HTTP ${r.status}`);
  }

  return r.json() as Promise<UserRatingResp>;
}

/**
 * 点踩原因选项配置
 */
export const DOWNVOTE_REASONS: Array<{ value: RatingReason; label: string; description: string }> = [
  { value: 'inaccurate', label: '和我的情况不太一样', description: '有些理解偏了，或信息不准确' },
  { value: 'irrelevant', label: '还没聊到我在意的地方', description: '我想问的事，没有得到回应' },
  { value: 'unclear', label: '有些地方没听明白', description: '希望少一点术语，说得更清楚些' },
  { value: 'inappropriate', label: '有些话让我不太舒服', description: '语气或内容让我感到不安、有压力' },
  { value: 'other', label: '还有些话想告诉小易', description: '用自己的话说说就好' },
];
