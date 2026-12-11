'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import styles from '@/app/profile/create/onboarding.module.css';

export default function ProfileWelcome({ onStart, leaving }: { onStart: () => void; leaving: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const sample = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!expanded) return;
    sample.current?.focus({ preventScroll: true });
    sample.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [expanded]);

  return (
    <div className={`${styles.welcome} ${leaving ? styles.leaving : ''}`} inert={leaving}>
      <section className={styles.introduction}>
        <p className={styles.eyebrow}>{localizedText('ui_c278003d9bf2f8')}</p>
        <h1 className={styles.title}>{localizedText('ui_245d98aa66ff0d')}<br />{localizedText('ui_bed19c83af79ce')}</h1>
        <p className={styles.description}>{localizedText('ui_ce1bcf49b56f94')}</p>
        <p className={styles.note}>{localizedText('ui_a4c13a0e37fbf4')}</p>
        <div className={styles.actions}>
          <UiButton variant="primary" type="button" className="btn btn-primary group" onClick={onStart} disabled={leaving}>
            {localizedText('ui_47c596e7859e20')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </UiButton>
          <UiButton variant="ghost" type="button" className="btn btn-ghost" onClick={() => setExpanded((value) => !value)} aria-controls="reading-example" aria-expanded={expanded} disabled={leaving}>
            {displayLabel(expanded ? localizedText('ui_2ea255e4ff6d83') : localizedText('ui_9e9296e149e290'))}
          </UiButton>
        </div>
        <p className={styles.alternative}>{localizedText('ui_c19eab91f0de11')}<Link href="/liuyao">{localizedText('ui_d2e9cf932b538e')}<ArrowUpRight size={14} aria-hidden /></Link></p>
      </section>
      <section ref={sample} id="reading-example" tabIndex={-1} aria-label={localizedText('ui_0eb9342d4c5c2c')} className={styles.sample}>
        <div className={styles.sampleHeader}><span>{localizedText('ui_0ae1e979856762')}</span><span>{localizedText('ui_0d53f08678d810')}</span></div>
        <p className={styles.sampleKicker}>{localizedText('ui_9c4c1f657a27f9')}</p>
        <h2>{localizedText('ui_0240a90f77a7e3')}<br />{localizedText('ui_1095b2de8a5af2')}</h2>
        <p className={styles.sampleBody}>{localizedText('ui_44f537392338ef')}</p>
        <p className={styles.sampleQuestion}>{localizedText('ui_3acee458925040')}</p>
        {expanded && <div className={styles.sampleExpanded}>
          <h3>{localizedText('ui_16f8a7defd03cc')}</h3>
          <p>{localizedText('ui_8f1098be32f372')}</p>
          <p>{localizedText('ui_a2bfe6512230af')}</p>
        </div>}
        <p className={styles.sampleDisclaimer}>{localizedText('ui_6d2c78792afd25')}</p>
      </section>
    </div>
  );
}
