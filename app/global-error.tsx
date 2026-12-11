'use client';
import { displayLabel } from '@/app/lib/i18n/display';


import { t, locale } from '@/app/lib/i18n';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang={locale}><body>
    <main role="alert" style={{maxWidth:560,margin:'80px auto',padding:24,fontFamily:'sans-serif'}}>
      <h1>{t('error_title')}</h1>
      <p>{t('error_body')}</p>
      <button type="button" onClick={reset}>{t('retry')}</button>
      {displayLabel(' · ')}<a href="/">{t('back_home')}</a>
    </main>
  </body></html>;
}
