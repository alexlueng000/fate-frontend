import { displayLabel } from '@/app/lib/i18n/display';
import { t, locale } from '@/app/lib/i18n';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import Footer from '@/app/components/Footer';
import AuthGate from '@/app/components/landing/AuthGate';
import { PrimaryCta, SecondaryCta } from '@/app/components/landing/LandingCtas';
import DailyReminderPreview from '@/app/components/landing/DailyReminderPreview';
import styles from '@/app/components/landing/Homepage.module.css';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://fateinsight.site";

export const metadata: Metadata = {
  title: t('home_001'),
  description:
    t('home_002'),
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
        name: t('home_003'),
        url: SITE_URL,
        description:
          t('home_004'),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: t('home_003'),
        inLanguage: locale,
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

export default function LandingPage() {
  return <div className={styles.home + ' ink-landing'}>
    <StructuredData /><AuthGate />
    <section className={styles.hero}><div className={styles.heroInner}>
      <div>
        <p className={styles.eyebrow}>{t('home_005')}</p>
        <h1 className={styles.title}><span>{t('home_006')}</span><span>{t('home_007')}</span></h1>
        <p className={styles.lead}><span>{t('home_008')}</span><span>{t('home_009')}</span></p>
        <div className={styles.landscape}><Image src="/images/companion/lake.png" alt="" fill priority sizes="100vw" className={styles.heroArt} /></div>
        <div className={styles.actions}><PrimaryCta entry="hero">{t('home_010')}</PrimaryCta><SecondaryCta entry="hero" event="home_liuyao_cta_click" href="/liuyao" className={styles.secondary}>{t('home_011')}</SecondaryCta></div>
        <p className={styles.note}>{t('home_012')}</p>
      </div>
    </div></section>

    <DailyReminderPreview />

    <section className={`${styles.section} ${styles.companionSection}`} aria-labelledby="companion-heading">
      <div className={styles.companionArt}><Image src="/images/companion/window.png" alt={t('home_013')} fill sizes="(max-width: 767px) 100vw, 44vw" /></div>
      <div className={styles.companionCopy}>
      <header className={styles.sectionHead}><h2 id="companion-heading">{t('home_014')}</h2></header>
      <div className={styles.companionship}>
        <div><h3><span>01</span>{t('home_015')}</h3><p>{t('home_016')}</p></div>
        <div><h3><span>02</span>{t('home_017')}</h3><p>{t('home_018')}</p></div>
        <div><h3><span>03</span>{t('home_019')}</h3><p>{t('home_020')}</p></div>
      </div>
      </div>
    </section>

    <section id="choose" className={styles.section} style={{ scrollMarginTop: 80 }}>
      <header className={styles.sectionHead}><p>{t('home_021')}</p><h2>{t('home_022')}</h2></header>
      <div className={styles.choices}>
        <article className={styles.choice}>
          <span className={styles.choiceNumber}>{t('home_023')}</span><h3>{t('home_024')}</h3>
          <p>{t('home_025')}</p>
          <ul className={styles.questions}><li>{t('home_026')}</li><li>{t('home_027')}</li><li>{t('home_028')}</li></ul>
          <p>{t('home_029')}</p><Link href="/analysis/start">{t('home_030')}</Link>
        </article>
        <article className={styles.choice}>
          <span className={styles.choiceNumber}>{t('home_031')}</span><h3>{t('home_032')}</h3>
          <p>{t('home_033')}</p>
          <ul className={styles.questions}><li>{t('home_034')}</li><li>{t('home_035')}</li><li>{t('home_036')}</li></ul>
          <p>{t('home_037')}</p><Link href="/liuyao">{t('home_038')}</Link>
        </article>
      </div>
    </section>

    <div className={styles.stepsWrap}><section className={styles.section}>
      <header className={styles.sectionHead}><p>{t('home_039')}</p><h2>{t('home_040')}</h2></header>
      <div className={styles.steps}>
        <div><span className={styles.stepNumber}>01</span><h3>{t('home_041')}</h3><p>{t('home_042')}</p></div>
        <div><span className={styles.stepNumber}>02</span><h3>{t('home_043')}</h3><p>{t('home_044')}</p></div>
        <div><span className={styles.stepNumber}>03</span><h3>{t('home_045')}</h3><p>{t('home_046')}</p></div>
      </div>
    </section></div>

    <section className={styles.section}>
      <header className={styles.sectionHead}><p>{t('home_047')}</p><h2>{t('home_048')}</h2></header>
      {[
        [t('home_049'), t('home_050')],
        [t('home_051'), t('home_052')],
        [t('home_053'), t('home_054')],
        [t('home_055'), t('home_056')],
        [t('home_057'), t('home_058')],
      ].map(([question, answer]) => <details key={question} className={styles.faq}><summary>{displayLabel(question)}</summary><p>{displayLabel(answer)}</p></details>)}
      <p className={styles.note}><Link href="/privacy" className="underline underline-offset-4">{t('home_059')}</Link> · <Link href="/pricing" className="underline underline-offset-4">{t('home_060')}</Link> · <Link href="/faq" className="underline underline-offset-4">{t('home_061')}</Link></p>
    </section>
    <section className={styles.final}><Image src="/images/companion/landscape.png" alt="" fill sizes="100vw" className={styles.finalArt} /><div className={styles.finalInner}><h2>{t('home_062')}</h2><div className={styles.actions}><PrimaryCta entry="final_cta">{t('home_010')}</PrimaryCta><SecondaryCta entry="final_cta" event="home_liuyao_cta_click" href="/liuyao" className={styles.secondary}>{t('home_063')}</SecondaryCta></div><p className={styles.note}>{t('home_064')}</p></div></section>
    <Footer />
  </div>;
}
