import { t, locale, ogLocale } from '@/app/lib/i18n';
import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Noto_Serif_TC } from 'next/font/google';
import './globals.css';
import './consultation.css';
import './ink-theme.css';
import './companion-theme.css';
import ClientLayout from './ClientLayout';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const notoSerifTC = Noto_Serif_TC({
  variable: '--font-noto-serif-sc',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fateinsight.site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: t('shell_1587ca6d8678'),
    template: t('shell_56e5b190588e'),
  },
  description:
    t('shell_81db5e748479'),
  keywords: [
    t('shell_912da9f38626'),
    t('shell_c011bb396bdc'),
    t('shell_8c7715b86a64'),
    t('shell_1b9f2241133a'),
    t('shell_f05ddb0babec'),
    t('shell_af06ee2ab982'),
    t('shell_0cc3f0436515'),
    t('shell_fe520ad4b6f7'),
    t('shell_58199a8d6bb0'),
    t('shell_cf4d8cbff911'),
    t('shell_3858775a4ef6'),
    t('shell_7b42288ebd25'),
    t('shell_da69aa1b1d50'),
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: ogLocale,
    url: SITE_URL,
    siteName: t('shell_da69aa1b1d50'),
    title: t('shell_1587ca6d8678'),
    description:
      t('shell_49b0b7930095'),
  },
  twitter: {
    card: 'summary_large_image',
    title: t('shell_1587ca6d8678'),
    description:
      t('shell_49b0b7930095'),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={locale}>
      <body className={`${geistSans.variable} ${geistMono.variable} ${notoSerifTC.variable} antialiased`}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
