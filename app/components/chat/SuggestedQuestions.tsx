'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';
import { ArrowUpRight } from 'lucide-react';
import styles from './SuggestedQuestions.module.css';


interface SuggestedQuestionsProps {
  questions: string[];
  onQuestionClick: (question: string) => void;
  loading?: boolean;
}

export function SuggestedQuestions({
  questions,
  onQuestionClick,
  loading = false,
}: SuggestedQuestionsProps) {
  if (questions.length === 0) return null;

  return (
    <div className={styles.suggestions}>
      <div className={styles.label}>
        {localizedText('ui_9b9bed36823aba')}</div>
      <div className={styles.list}>
        {questions.map((q, idx) => (
          <UiButton variant="plain"
            key={`${idx}-${q}`}
            onClick={() => onQuestionClick(q)}
            disabled={loading}
            className={styles.question}
            style={{ animationDelay: `${Math.min(idx, 5) * 55}ms` }}
          >
            <span>{displayLabel(q)}</span>
            <ArrowUpRight className={styles.arrow} size={16} aria-hidden="true" />
          </UiButton>
        ))}
      </div>
    </div>
  );
}
