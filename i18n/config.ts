export const locales = ['zh-CN', 'zh-TW'] as const;
export type Locale = typeof locales[number];
export const overseas = process.env.NEXT_PUBLIC_REGION === 'overseas';
export const paymentsEnabled = !overseas && process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== 'false';
export const defaultLocale: Locale = process.env.NEXT_PUBLIC_DEFAULT_LOCALE === 'zh-TW'
  ? 'zh-TW' : process.env.NEXT_PUBLIC_DEFAULT_LOCALE === 'zh-CN' ? 'zh-CN' : overseas ? 'zh-TW' : 'zh-CN';
export function isLocale(value: unknown): value is Locale {
  return value === 'zh-CN' || value === 'zh-TW';
}
export function browserLocale(): Locale {
  if (typeof document === 'undefined') return defaultLocale;
  return isLocale(document.documentElement.lang) ? document.documentElement.lang : defaultLocale;
}
export function languageHeaders(): Record<string, string> {
  return { 'Accept-Language': browserLocale() };
}
