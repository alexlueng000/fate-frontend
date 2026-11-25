'use client';
import { useTranslations } from 'next-intl';
import { Button as UiButton } from '@/app/components/ui';
import { useState } from 'react';
import { getWuxing, wuxingColor } from '@/app/components/WuXing';
import styles from './Homepage.module.css';
export default function ChartPreview() {
    const t = useTranslations('Home');
    const [mode, setMode] = useState<'bazi' | 'liuyao'>('bazi');
    return <section className={styles.preview} aria-label={t("text56")}>
    <div className={styles.previewTop}><span>{t("text57")}</span><span className={styles.example}>{t("text58")}</span></div>
    <div className={styles.switcher} aria-label={t("text59")}>
      <UiButton variant="plain" type="button" aria-pressed={mode === 'bazi'} onClick={() => setMode('bazi')}>{t("text60")}</UiButton>
      <UiButton variant="plain" type="button" aria-pressed={mode === 'liuyao'} onClick={() => setMode('liuyao')}>{t("text61")}</UiButton>
    </div>
    <div className={styles.previewBody} key={mode}>
      {mode === 'bazi' ? <>
        <div className={styles.previewHeading}><h2>{t("text62")}</h2><p>{t("text63")}</p></div>
        <div className={styles.pillars}>
          {['庚午', '壬午', '甲寅', '己巳'].map((pair, i) => <div key={pair} className={i === 2 ? styles.day : ''}>
            <span className={styles.pillarLabel}>{[t("text64"), t("text65"), t("text66"), t("text67")][i]}</span>
            {Array.from(pair).map(char => <span key={char} className={styles.character} style={{ color: wuxingColor(getWuxing(char)) }}>{char}<small>{getWuxing(char)}</small></span>)}
          </div>)}
        </div>
        <div className={styles.interpretation}><span>{t("text68")}</span><p>{t("text69")}</p></div>
      </> : <>
        <div className={styles.previewHeading}><h2>{t("text70")}</h2><p>{t("text71")}</p></div>
        <div className={styles.hexagram} aria-label={t("text72")}>
          <div className={styles.lines}>{[false, false, false, true, true, true].map((yang, i) => <div className={styles.lineRow} key={i}><span>{[t("text73"), t("text74"), t("text75"), t("text76"), t("text77"), t("text78")][i]}</span><div className={yang ? styles.yang : styles.yin}><i /><i /></div></div>)}</div>
          <div className={styles.guaName}><span>{t("text79")}</span><strong>{t("text80")}</strong><p>{t("text81")}<br />{t("text82")}</p></div>
        </div>
        <div className={styles.interpretation}><span>{t("text68")}</span><p>{t("text83")}</p></div>
      </>}
    </div>
    <p className={styles.previewNote}>{t("text84")}</p>
  </section>;
}
