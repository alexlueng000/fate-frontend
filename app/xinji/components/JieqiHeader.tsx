'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { getSolarTermSentence, getTimeOfDaySentence } from '@/app/lib/xinji/calendar';

export default function JieqiHeader() {
  const solarTerm = getSolarTermSentence();
  const tod = getTimeOfDaySentence();

  return (
    <div className="text-center">
      <p className="text-[11px] tracking-[0.3em] text-[var(--color-text-hint)] mb-8">
        {localizedText('ui_00da70d45ed6ad')}</p>

      <div className="space-y-3">
        <p className="text-xl sm:text-2xl font-[var(--font-display)] text-[var(--color-text-primary)] leading-relaxed">
          {displayLabel(solarTerm.sentence)}
        </p>
        <p className="text-base sm:text-lg font-light text-[var(--color-text-secondary)] leading-relaxed">
          {displayLabel(tod.sentence)}
        </p>
      </div>

      <div className="mt-7 inline-flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
        <span>{displayLabel(solarTerm.label)}</span>
        <span className="w-1 h-1 rounded-full bg-[var(--color-border)]" />
        <span>{displayLabel(tod.label)}</span>
      </div>
    </div>
  );
}
