'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Input as UiInput, Textarea as UiTextarea } from '@/app/components/ui';


import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Send, Loader2, Check, CheckCircle, Bug, Lightbulb, CircleHelp, MessageSquareText, Mail } from 'lucide-react';
import Footer from '@/app/components/Footer';
import { getAuthToken } from '@/app/lib/auth';
import { api, postJSON } from '@/app/lib/api';
import styles from './feedback.module.css';

const FEEDBACK_TYPES = [
  { value: 'bug', label: localizedText('ui_55a2ce1324c183'), Icon: Bug, hint: localizedText('ui_ebfbf694e0466f') },
  { value: 'feature', label: localizedText('ui_118db8121c011e'), Icon: Lightbulb, hint: localizedText('ui_0c4bfe5dc2075e') },
  { value: 'question', label: localizedText('ui_59826e82fd43b6'), Icon: CircleHelp, hint: localizedText('ui_3ee8de8aa5a770') },
  { value: 'other', label: localizedText('ui_d2909f1647e7c8'), Icon: MessageSquareText, hint: localizedText('ui_e4f2e4ecf1a65c') },
] as const;
type FeedbackType = typeof FEEDBACK_TYPES[number]['value'];

export default function FeedbackPage() {
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('bug');
  const [content, setContent] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackId, setFeedbackId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const length = content.trim().length;
  const canSubmit = length >= 10 && content.length <= 1000 && !submitting;
  const selectedType = FEEDBACK_TYPES.find((type) => type.value === feedbackType)!;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const token = getAuthToken();
      const response = await postJSON<{ id: number }>(api('/feedback'), {
        type: feedbackType,
        content: content.trim(),
        contact: contact.trim() || null,
      }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      setFeedbackId(response.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : localizedText('ui_c639de72c47c58'));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <Link href="/dashboard" className={styles.back}><ArrowLeft size={16} aria-hidden="true" />{localizedText('ui_b4ea48a4345d6f')}</Link>
        {feedbackId !== null ? (
          <section className={styles.success} aria-labelledby="feedback-success-title">
            <CheckCircle size={40} strokeWidth={1.4} className={styles.successIcon} aria-hidden="true" />
            <div role="status">
              <h1 id="feedback-success-title">{localizedText('ui_74608594f02405')}</h1>
              <p>{localizedText('ui_2f5560d506eff6')}</p>
              <p className={styles.receipt}>{localizedText('ui_d387b085bed12b')}<strong>#{feedbackId}</strong></p>
            </div>
            <div className={styles.successActions}>
              <Link href="/dashboard" className={styles.primary}>{localizedText('ui_b4ea48a4345d6f')}<ArrowRight size={17} aria-hidden="true" /></Link>
              <UiButton variant="plain" type="button" className={styles.secondary} onClick={() => {
                setFeedbackId(null); setContent(''); setContact(''); setError(null);
              }}>{localizedText('ui_5f0550dcf899bd')}</UiButton>
            </div>
          </section>
        ) : (
          <div className={styles.layout}>
            <header className={styles.intro}>
              <p className={styles.eyebrow}><MessageSquareText size={18} strokeWidth={1.5} aria-hidden="true" />{localizedText('ui_016f5e809ad6bc')}</p>
              <h1>{localizedText('ui_2745ccb884fcf6')}</h1>
              <p className={styles.lead}>{localizedText('ui_a6d406301aabc2')}<br />{localizedText('ui_54919e860e92dc')}</p>
              <p className={styles.description}>{localizedText('ui_6d2c3de38d1194')}</p>
              <div className={styles.contact}>
                <span>{localizedText('ui_e784edc55d2844')}</span>
                <a href="mailto:windy46825@163.com"><Mail size={16} aria-hidden="true" />windy46825@163.com</a>
              </div>
            </header>
            <form onSubmit={handleSubmit} className={styles.form} aria-busy={submitting}>
              <fieldset className={styles.types} disabled={submitting}>
                <legend>{localizedText('ui_31f2a3b2f22c8a')}</legend>
                <div className={styles.typeGrid}>
                  {FEEDBACK_TYPES.map(({ value, label, Icon }) => (
                    <label className={styles.typeOption} key={value}>
                      <UiChoiceInput type="radio" name="feedback-type" value={value} checked={feedbackType === value} onChange={() => setFeedbackType(value)} />
                      <span className={styles.typeLabel}><Icon size={18} strokeWidth={1.5} aria-hidden="true" /><span>{displayLabel(label)}</span><Check size={14} className={styles.selectedCheck} aria-hidden="true" /></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className={styles.field}>
                <label htmlFor="feedback-content">{localizedText('ui_034d96c7539025')}<span className={styles.required}>{localizedText('ui_11da9dc4428537')}</span></label>
                <p id="feedback-guidance" className={styles.hint}>{displayLabel(selectedType.hint)}</p>
                <UiTextarea id="feedback-content" name="content" value={content} disabled={submitting} required maxLength={1000} rows={7}
                  aria-describedby="feedback-guidance feedback-count" placeholder={localizedText('ui_7a402264d1cd77')}
                  onChange={(event) => setContent(event.target.value)} />
                <div id="feedback-count" className={styles.counter}>
                  <span>{displayLabel(length > 0 && length < 10 ? localizedFormat('ui_adb7d9bb1c1279', { value0: 10 - length }) : localizedText('ui_ac35d0855daa22'))}</span>
                  <span>{content.length} / 1000</span>
                </div>
              </div>
              <div className={styles.field}>
                <label htmlFor="feedback-contact">{localizedText('ui_323a881ebd474a')}<span className={styles.optional}>{localizedText('ui_ebdcbdcf9c998d')}</span></label>
                <UiInput id="feedback-contact" name="contact" type="text" value={contact} disabled={submitting}
                  aria-describedby="contact-help" placeholder={localizedText('ui_02eeb858dd25de')} onChange={(event) => setContact(event.target.value)} />
                <p id="contact-help" className={styles.hint}>{localizedText('ui_e5ddaf0e470f9c')}</p>
              </div>
              {error && <p className={styles.error} role="alert">{displayLabel(error)}</p>}
              <div className={styles.submitRow}>
                <p>{localizedText('ui_d537fb98dd50e2')}</p>
                <UiButton variant="plain" type="submit" className={styles.primary} disabled={!canSubmit}>
                  {submitting ? <Loader2 size={17} className={styles.spinner} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
                  {displayLabel(submitting ? localizedText('ui_26ef00b7d061c5') : localizedText('ui_228d8b711ccf3a'))}
                </UiButton>
              </div>
            </form>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
