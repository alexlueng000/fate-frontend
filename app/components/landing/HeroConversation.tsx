"use client";
import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from "react";
import { RotateCcw } from "lucide-react";
import MotionScene, { motionDelay } from "@/app/components/landing/MotionScene";
import styles from "@/app/components/landing/LandingMotion.module.css";

/** A fixed example, never a live request or a personalized reading. */
export default function HeroConversation() {
  const [playback, setPlayback] = useState(0);

  return (
    <section aria-label={localizedText('ui_708821f6b4657d')} className={styles.conversation}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[0.6875rem] tracking-[0.1em] text-[var(--color-text-muted)]">{localizedText('ui_434313d95f994f')}</p>
        <UiButton variant="plain" type="button" className={styles.replay} onClick={() => setPlayback((value) => value + 1)} aria-label={localizedText('ui_149eb1e4d52f63')}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {localizedText('ui_4c5a69acca79ce')}</UiButton>
      </div>
      <MotionScene key={playback}>
        <p data-reveal className={styles.question} style={motionDelay(100)}>
          {localizedText('ui_ccf85d5018726a')}</p>
        <div className={styles.reply}>
          <div className="mb-2 flex items-center gap-2 text-[0.6875rem] tracking-[0.08em] text-[var(--color-text-muted)]">
            {localizedText('ui_3a9c1e1e49a4e5')}<span className={styles.thinking} aria-hidden="true"><i /><i /><i /></span>
          </div>
          <p data-reveal style={motionDelay(1100)}>{localizedText('ui_fe6f3c1dc1c7e4')}</p>
          <p data-reveal className="mt-2" style={motionDelay(1750)}>{localizedText('ui_a5fb5c3fb98147')}</p>
        </div>
      </MotionScene>
    </section>
  );
}
