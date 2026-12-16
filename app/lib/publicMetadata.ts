import type { Metadata } from 'next';

export function publicMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: 'zh_CN',
      siteName: '易凡文化',
      url: path,
      title,
      description,
    },
    twitter: { card: 'summary', title, description },
  };
}
