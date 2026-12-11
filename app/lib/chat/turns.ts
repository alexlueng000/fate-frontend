import { t as localizedText } from '@/app/lib/i18n';
import { api } from '@/app/lib/api';

export type SavedTurnStatus = { state: 'pending' | 'retryable' | 'succeeded'; conversation_id?: string; reply?: string; message_id?: number };
export type ConversationTurn = SavedTurnStatus & { request_key: string; kind: 'bazi' | 'liuyao';
  request_payload: Record<string, unknown> | null; baseline_message_id: number };

export function newTurnKey(): string {
  return crypto.randomUUID().replaceAll('-', '');
}

/** This only reads state. A retry must reuse the original request key. */
export async function savedTurnStatus(requestKey: string): Promise<SavedTurnStatus> {
  const token = localStorage.getItem('auth_token');
  const response = await fetch(api(`/chat/requests/${requestKey}`), { credentials: 'include', cache: 'no-store',
    headers: token ? { Authorization: `Bearer ${token}` } : {} });
  // A delayed request may not have reserved yet; the same key still protects
  // a manual retry racing that delayed request.
  if (response.status === 404) return { state: 'retryable' };
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || localizedText('ui_c91aa07b5d256d'));
  if (!['pending', 'retryable', 'succeeded'].includes(data.state)) throw new Error(localizedText('ui_2d2363fe94faff'));
  if (data.state === 'succeeded' && (!Number.isSafeInteger(data.message_id) || typeof data.reply !== 'string' || !data.reply.trim())) {
    throw new Error(localizedText('ui_c98c02377d67c9'));
  }
  return data;
}

export async function conversationTurn(cid: string, kind: 'bazi' | 'liuyao'): Promise<ConversationTurn | null> {
  const token = localStorage.getItem('auth_token');
  const response = await fetch(api(`/chat/conversations/${encodeURIComponent(cid)}/request`), {
    credentials: 'include', cache: 'no-store', headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || localizedText('ui_ba4cc251bb95a6'));
  const numeric = (value: string) => value.replace(/^(bazi_conv_|liuyao_conv_|conv_)/, '');
  if (typeof data.conversation_id !== 'string' || numeric(data.conversation_id) !== numeric(cid)) throw new Error(localizedText('ui_992e9d17dd3159'));
  if (data.state === 'idle') return null;
  if (!['pending', 'retryable', 'succeeded'].includes(data.state) || data.kind !== kind
    || typeof data.request_key !== 'string' || !/^[a-f0-9]{32}$/.test(data.request_key)
    || !Number.isSafeInteger(data.baseline_message_id) || data.baseline_message_id < 0
    || (data.request_payload !== null && (typeof data.request_payload !== 'object' || Array.isArray(data.request_payload)))) {
    throw new Error(localizedText('ui_13dd9cf0efb213'));
  }
  return data;
}
