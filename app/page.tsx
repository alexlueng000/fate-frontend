import type { Metadata } from 'next';
import LandingContent from './LandingContent';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://fateinsight.site";

export const metadata: Metadata = {
  title: "AI八字分析与六爻起卦平台 | 易凡文化",
  description:
    "易凡文化用传统方法结合 AI 分析，提供在线八字分析、八字排盘、六爻起卦与六爻解卦，帮你把性格、关系、选择和当下的问题整理得更清楚。",
  alternates: {
    canonical: '/',
  },
};

/** Structured data: Organization + WebSite. */
function StructuredData() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "易凡文化",
        url: SITE_URL,
        description:
          "融合传统文化与 AI 技术的八字排盘、性格分析与情绪记录平台。",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "易凡文化",
        inLanguage: "zh-CN",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}


export default function LandingPage() { return <><StructuredData /><LandingContent /></>; }
