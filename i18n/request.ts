import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from './config';

export default getRequestConfig(async () => {
  const preferred = (await cookies()).get('fate_locale')?.value;
  const locale = isLocale(preferred) ? preferred : defaultLocale;
  return { locale, messages: (await import(`../messages/${locale}.json`)).default };
});
