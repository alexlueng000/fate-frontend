import hans from './zh-Hans.json';
import hant from './zh-Hant.json';

export type Locale = 'zh-Hans' | 'zh-Hant';
export type MessageKey = keyof typeof hant;

// A build-wide locale keeps server metadata and client rendering consistent.
export const locale: Locale = process.env.NEXT_PUBLIC_LOCALE === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant';
export const ogLocale = locale === 'zh-Hant' ? 'zh_TW' : 'zh_CN';

export function t(key: MessageKey, language: Locale = locale): string {
  return (language === 'zh-Hans' ? hans : hant)[key];
}

export function formatMessage(key: MessageKey, values: Record<string, unknown>, language: Locale = locale): string {
  return t(key, language).replace(/\{(\w+)\}/g, (token, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : token);
}
