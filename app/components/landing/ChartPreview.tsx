'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from 'react';
import { getWuxing, wuxingColor } from '@/app/components/WuXing';
import styles from './Homepage.module.css';

export default function ChartPreview() {
  const [mode, setMode] = useState<'bazi' | 'liuyao'>('bazi');
  return <section className={styles.preview} aria-label={localizedText('ui_64db23db94d9d0')}>
    <div className={styles.previewTop}><span>{localizedText('ui_64579945393941')}</span><span className={styles.example}>{localizedText('ui_1af299e3dd2ce9')}</span></div>
    <div className={styles.switcher} aria-label={localizedText('ui_dc525ea8915eaf')}>
      <UiButton variant="plain" type="button" aria-pressed={mode === 'bazi'} onClick={() => setMode('bazi')}>{localizedText('ui_b930142bd5a9a2')}</UiButton>
      <UiButton variant="plain" type="button" aria-pressed={mode === 'liuyao'} onClick={() => setMode('liuyao')}>{localizedText('ui_465de54e9b3aa3')}</UiButton>
    </div>
    <div className={styles.previewBody} key={mode}>
      {mode === 'bazi' ? <>
        <div className={styles.previewHeading}><h2>{localizedText('ui_ded469e6fda74c')}</h2><p>{localizedText('ui_ed75ee5081f6fa')}</p></div>
        <div className={styles.pillars}>
          {['庚午', '壬午', '甲寅', '己巳'].map((pair, i) => <div key={pair} className={i === 2 ? styles.day : ''}>
            <span className={styles.pillarLabel}>{displayLabel([localizedText('ui_a414cdfcb7ca1b'), localizedText('ui_d52437338764c8'), localizedText('ui_c8b5087177c36f'), localizedText('ui_c46edd1dbd7f56')][i])}</span>
            {Array.from(pair).map(char => <span key={char} className={styles.character} style={{ color: wuxingColor(getWuxing(char)) }}>{displayLabel(char)}<small>{displayLabel(getWuxing(char))}</small></span>)}
          </div>)}
        </div>
        <div className={styles.interpretation}><span>{localizedText('ui_2f64b829fe9f17')}</span><p>{localizedText('ui_93af2675b3474e')}</p></div>
      </> : <>
        <div className={styles.previewHeading}><h2>{localizedText('ui_644dc74e4e751b')}</h2><p>{localizedText('ui_e33f1a5c82d3be')}</p></div>
        <div className={styles.hexagram} aria-label={localizedText('ui_e19afee16cd8cc')}>
          <div className={styles.lines}>{[false, false, false, true, true, true].map((yang, i) => <div className={styles.lineRow} key={i}><span>{displayLabel(['上爻', '五爻', '四爻', '三爻', '二爻', '初爻'][i])}</span><div className={yang ? styles.yang : styles.yin}><i /><i /></div></div>)}</div>
          <div className={styles.guaName}><span>{localizedText('ui_34aedadb6ace83')}</span><strong>{localizedText('ui_c176136a5ee3aa')}</strong><p>{localizedText('ui_53aac6b1bbd689')}<br />{localizedText('ui_774e0892d63462')}</p></div>
        </div>
        <div className={styles.interpretation}><span>{localizedText('ui_2f64b829fe9f17')}</span><p>{localizedText('ui_dbe5544addd39f')}</p></div>
      </>}
    </div>
    <p className={styles.previewNote}>{localizedText('ui_cb6396bf363d85')}</p>
  </section>;
}
