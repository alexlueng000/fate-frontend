'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard } from '@/app/components/ui';


import { useState } from 'react';

interface KnowledgeItem {
  term: string;
  explanation: string;
  category?: string;
}

interface KnowledgePanelProps {
  items?: KnowledgeItem[];
}

const defaultItems: KnowledgeItem[] = [
  { term: localizedText('ui_fe520ad4b6f767'), explanation: localizedText('ui_0ea8f16af8fcfe'), category: localizedText('ui_00e1348c6eca90') },
  { term: localizedText('ui_af06ee2ab982af'), explanation: localizedText('ui_aaa09296bdf762'), category: localizedText('ui_00e1348c6eca90') },
  { term: localizedText('ui_b74aef61016972'), explanation: localizedText('ui_67621d271b375b'), category: localizedText('ui_577aae7b3013e8') },
  { term: localizedText('ui_19ec8a44ea5b34'), explanation: localizedText('ui_ac96631346f77a'), category: localizedText('ui_577aae7b3013e8') },
];

export default function KnowledgePanel({ items = defaultItems }: KnowledgePanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const categories = [...new Set(items.map((i) => i.category || localizedText('ui_d2909f1647e7c8')))];

  return (
    <UiCard className="card p-4">
      <h3 className="text-sm font-medium text-[var(--color-gold)] mb-3">{localizedText('ui_3b41c4e96e41cb')}</h3>

      <div className="space-y-3">
        {categories.map((cat) => (
          <div key={cat}>
            <div className="text-xs text-[var(--color-text-muted)] mb-2">{displayLabel(cat)}</div>
            <div className="space-y-2">
              {items
                .filter((i) => (i.category || localizedText('ui_d2909f1647e7c8')) === cat)
                .map((item) => (
                  <div
                    key={item.term}
                    className="bg-[var(--color-bg-elevated)] rounded-lg overflow-hidden"
                  >
                    <UiButton variant="plain"
                      onClick={() => setExpanded(expanded === item.term ? null : item.term)}
                      className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[var(--color-bg-hover)] transition-colors"
                    >
                      <span className="text-sm font-medium text-[var(--color-text-primary)]">
                        {displayLabel(item.term)}
                      </span>
                      <svg
                        className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform ${expanded === item.term ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </UiButton>
                    {expanded === item.term && (
                      <div className="px-3 pb-3 text-sm text-[var(--color-text-secondary)] animate-fade-in">
                        {displayLabel(item.explanation)}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </UiCard>
  );
}
