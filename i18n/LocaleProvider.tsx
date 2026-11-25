'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { NextIntlClientProvider, useLocale, useTranslations } from 'next-intl';
import cn from '../messages/zh-CN.json';
import tw from '../messages/zh-TW.json';
import { isLocale, type Locale } from './config';

const LocaleContext = createContext<(locale: Locale) => void>(() => {});
export default function LocaleProvider({ locale: initialLocale, children }: { locale: Locale; children: ReactNode }) {
  const [locale, setLocale] = useState(initialLocale);
  function changeLocale(next: Locale) {
    document.cookie = `fate_locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    document.documentElement.lang = next;
    setLocale(next);
  }
  return <LocaleContext.Provider value={changeLocale}>
    <NextIntlClientProvider locale={locale} messages={locale === 'zh-TW' ? tw : cn}>
      {children}
    </NextIntlClientProvider>
  </LocaleContext.Provider>;
}

export function LanguageSwitcher() {
  const locale = useLocale();
  const changeLocale = useContext(LocaleContext);
  const t = useTranslations('Locale');
  return <select aria-label={t('label')} value={locale} className="min-h-11 max-w-32 bg-transparent text-sm"
    onChange={event => { if (isLocale(event.target.value)) changeLocale(event.target.value); }}>
    <option value="zh-CN">{t('simplified')}</option>
    <option value="zh-TW">{t('traditional')}</option>
  </select>;
}
