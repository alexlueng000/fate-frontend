'use client';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import cn from '../messages/zh-CN.json';

const keys = new Map<string, string>(Object.entries(cn.Conversation).map(([key, value]) => [value, key]));

/** Translate only reviewed UI copy, never calculation IDs or arbitrary user text. */
export function useConversationText() {
  const t = useTranslations('Conversation');
  return useCallback((text: string): string => {
    const key = keys.get(text);
    return key ? t(key) : text;
  }, [t]);
}
