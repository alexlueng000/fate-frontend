import { publicMetadata } from '@/app/lib/publicMetadata';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AuthGate from '@/app/components/landing/AuthGate';
import { SecondaryCta } from '@/app/components/landing/LandingCtas';
import Ask from './components/yifan/Ask';
import { Example, FAQ, HomeTiers } from './components/yifan/Public';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fateinsight.site';

export const metadata = publicMetadata(
  '/',
  '八字与六爻，陪你慢慢认识自己 | 易凡文化',
  '用八字理解自己的底色，用六爻看一件具体的事。每天一句轻提醒，想说话时随时可以聊。',
);

/** Structured data: Organization + WebSite. */
function StructuredData() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: '易凡文化',
        url: SITE_URL,
        description:
          '融合传统文化与 AI 技术的八字排盘、性格分析与六爻文化参考平台。',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: '易凡文化',
        inLanguage: 'zh-CN',
        publisher: { '@id': `${SITE_URL}/#organization` },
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

export default function LandingPage() {
  return (
    <div className="yf site">
      <StructuredData />
      <AuthGate />
      <section className="hero">
        <h1>
          看清自己，<span>看清下一步</span>
        </h1>
        <p>从八字到六爻，和易凡 AI 聊聊你的性格、关系与选择。</p>
        <Ask />
      </section>
      <div className="frame">
        <section className="band">
          <div className="introlabel">易凡能帮你什么</div>
          <h2>你想了解自己，还是想问一件事？</h2>
          <div className="toolsgrid">
            <div className="tool">
              <small>八字</small>
              <h3>看清你是谁</h3>
              <p>结合出生资料，看看工作和关系中，那些反复出现的习惯。</p>
              <Link className="accent" href="/analysis/start">
                免费八字分析 <ArrowRight />
              </Link>
            </div>
            <div className="tool">
              <small>六爻</small>
              <h3>看清下一步</h3>
              <p>围绕一件具体的事，理清不同选择的利弊。无需出生资料。</p>
              <SecondaryCta
                entry="hero"
                event="home_liuyao_cta_click"
                href="/liuyao"
                className="accent"
              >
                六爻问事
              </SecondaryCta>
            </div>
          </div>
        </section>
        <Example />
        <section className="band">
          <div className="row">
            <h2>服务与价格</h2>
            <Link className="accent" href="/pricing">
              查看问答与报告样例 <ArrowRight />
            </Link>
          </div>
          <HomeTiers />
        </section>
        <section className="band split">
          <div>
            <h2>常见问题</h2>
            <Link className="accent" href="/faq">
              更多问题 <ArrowRight />
            </Link>
          </div>
          <FAQ />
        </section>
        <section className="band split">
          <h2>关于易凡</h2>
          <div>
            易凡把传统文化中的八字与六爻带进日常对话，陪你从不同角度看看自己，找到下一步愿意尝试的事。
            <br />
            <Link className="accent" href="/about">
              了解易凡 <ArrowRight />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
