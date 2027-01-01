import type { Metadata, Viewport } from 'next';
import './globals.css';
import './consultation.css';
import './ink-theme.css';
import './companion-theme.css';
import './yifan.css';
import ClientLayout from './ClientLayout';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fateinsight.site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '易凡文化 - AI八字排盘与性格分析',
    template: '%s | 易凡文化',
  },
  description:
    '易凡文化融合传统文化与AI技术，提供八字排盘、白话命盘解读与六爻文化参考。输入出生信息，免费生成首次分析，用东方视角重新认识自己的性格与节奏。',
  keywords: [
    '八字',
    '八字排盘',
    '八字入门',
    '四柱',
    '性格分析',
    '五行',
    '天干地支',
    '日主',
    '六爻',
    'AI解读',
    '传统文化',
    '易凡文化',
  ],
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
