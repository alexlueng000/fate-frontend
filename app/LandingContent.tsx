'use client';
import { useTranslations } from 'next-intl';
import { paymentsEnabled } from '../i18n/config';
import Link from 'next/link';
import Footer from '@/app/components/Footer';
import AuthGate from '@/app/components/landing/AuthGate';
import { PrimaryCta, SecondaryCta } from '@/app/components/landing/LandingCtas';
import ChartPreview from '@/app/components/landing/ChartPreview';
import styles from '@/app/components/landing/Homepage.module.css';
export default function LandingContent() {
    const t = useTranslations('Home');
    return <main className={styles.home}>
    <AuthGate />
    <section className={styles.hero}><div className={styles.heroInner}>
      <div>
        <p className={styles.eyebrow}>{t("text1")}</p>
        <h1 className={styles.title}>{t("text2")}<em>{t("text3")}</em>，<br />{t("text4")}<em>{t("text5")}</em>。</h1>
        <p className={styles.lead}>{t("text6")}<br />{t("text7")}<br />{t("text8")}</p>
        <div className={styles.actions}><PrimaryCta entry="hero">{t("text9")}</PrimaryCta><SecondaryCta entry="hero" event="home_liuyao_cta_click" href="/liuyao" className={styles.secondary}>{t("text10")}</SecondaryCta></div>
        <p className={styles.note}>{t("text11")}</p>
        <a href="#choose" className={styles.detailLink}>{t("text12")}</a>
      </div>
      <ChartPreview />
    </div></section>

    <section id="choose" className={styles.section} style={{ scrollMarginTop: 80 }}>
      <header className={styles.sectionHead}><p>{t("text13")}</p><h2>{t("text14")}</h2></header>
      <div className={styles.choices}>
        <article className={styles.choice}>
          <span className={styles.choiceNumber}>{t("text15")}</span><h3>{t("text16")}</h3>
          <p>{t("text17")}</p>
          <ul className={styles.questions}><li>{t("text18")}</li><li>{t("text19")}</li><li>{t("text20")}</li></ul>
          <p>{t("text21")}</p><Link href="/analysis/start">{t("text22")}</Link>
        </article>
        <article className={styles.choice}>
          <span className={styles.choiceNumber}>{t("text23")}</span><h3>{t("text24")}</h3>
          <p>{t("text25")}</p>
          <ul className={styles.questions}><li>{t("text26")}</li><li>{t("text27")}</li><li>{t("text28")}</li></ul>
          <p>{t("text29")}</p><Link href="/liuyao">{t("text30")}</Link>
        </article>
      </div>
    </section>

    <div className={styles.stepsWrap}><section className={styles.section}>
      <header className={styles.sectionHead}><p>{t("text31")}</p><h2>{t("text32")}</h2></header>
      <div className={styles.steps}>
        <div><span className={styles.stepNumber}>01</span><h3>{t("text33")}</h3><p>{t("text34")}</p></div>
        <div><span className={styles.stepNumber}>02</span><h3>{t("text35")}</h3><p>{t("text36")}</p></div>
        <div><span className={styles.stepNumber}>03</span><h3>{t("text37")}</h3><p>{t("text38")}</p></div>
      </div>
    </section></div>

    <section className={styles.section}>
      <header className={styles.sectionHead}><p>{t("text39")}</p><h2>{t("text40")}</h2></header>
      {[
            [t("text41"), t("text42")],
            [t("text43"), t("text44")],
            [t("text45"), t("text46")],
            [t("text47"), paymentsEnabled ? t("text48") : t('paymentUnavailable')],
            [t("text49"), t("text50")],
        ].map(([question, answer]) => <details key={question} className={styles.faq}><summary>{question}</summary><p>{answer}</p></details>)}
      <p className={styles.note}><Link href="/privacy" className="underline underline-offset-4">{t("text51")}</Link>{paymentsEnabled && <> · <Link href="/pricing" className="underline underline-offset-4">{t("text52")}</Link></>} · <Link href="/faq" className="underline underline-offset-4">{t("text53")}</Link></p>
    </section>
    <section className={styles.final}><h2>{t("text54")}</h2><div className={styles.actions}><PrimaryCta entry="final_cta">{t("text9")}</PrimaryCta><SecondaryCta entry="final_cta" event="home_liuyao_cta_click" href="/liuyao" className={styles.secondary}>{t("text10")}</SecondaryCta></div><p className={styles.note}>{t("text55")}</p></section>
    <Footer />
  </main>;
}
