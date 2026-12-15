'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput } from '@/app/components/ui';


import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { digestRequest, type ConversationListItem } from '@/app/lib/history/api';
import { trackEvent } from '@/app/lib/analytics/track';
import styles from './history.module.css';
import { ReadingLink } from '@/app/components/consultation/ReadingLink';
import Link from 'next/link';

const TOPICS: Record<string, string> = { CAREER: '事业', WEALTH: '财富', RELATIONSHIP: '关系', SELF: '自我', FAMILY: '家庭', STUDY: '学业', HEALTH: '健康', OTHER: '其他' };

export default function HistoryRecord({ item, type, onContinue, onChange, onDelete, disabled }: {
  item: ConversationListItem; type: 'bazi' | 'liuyao'; onContinue: () => void;
  onChange: (item: ConversationListItem) => void; onDelete: () => void; disabled: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const itemRef = useRef(item);
  const changeRef = useRef(onChange);
  const abortRef = useRef<AbortController | null>(null);
  const requestRef = useRef(false);
  itemRef.current = item;
  changeRef.current = onChange;
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!expanded || item.digest?.status !== 'pending') return;
    const controller = new AbortController();
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const digest = await digestRequest(item.id, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const current = itemRef.current;
        changeRef.current({ ...current, title: digest.custom_title || digest.title || current.title, digest });
        if (digest.status === 'pending' && ++attempts < 30) timer = setTimeout(poll, 2500);
        else if (digest.status === 'pending') setError(localizedText('ui_5d177aec0fa138'));
      } catch {
        if (!controller.signal.aborted) setError(localizedText('ui_9d14585f06c89e'));
      }
    };
    timer = setTimeout(poll, 2500);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [expanded, item.id, item.digest?.status]);

  async function generate(refresh = false) {
    if (requestRef.current) return;
    requestRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true); setError('');
    try {
      const digest = await digestRequest(item.id, { generate: true, refresh, signal: controller.signal });
      if (!controller.signal.aborted) {
        const current = itemRef.current;
        onChange({ ...current, digest, title: digest.custom_title || digest.title || current.title });
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : localizedText('ui_6f1acb19fbd1d2'));
    } finally { requestRef.current = false; if (!controller.signal.aborted) setBusy(false); }
  }

  async function saveTitle(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || requestRef.current) return;
    requestRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true); setError('');
    try {
      const digest = await digestRequest(item.id, { title: title.trim(), signal: controller.signal });
      if (!controller.signal.aborted) {
        onChange({ ...itemRef.current, title: title.trim(), digest });
        setEditing(false);
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : localizedText('ui_6309a3bb5ba4c7'));
    } finally { requestRef.current = false; if (!controller.signal.aborted) setBusy(false); }
  }

  const digest = item.digest;
  const pending = busy || digest?.status === 'pending';
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(item.updated_at) ? item.updated_at : `${item.updated_at}Z`);
  return (
    <article className={styles.record}>
      <div className={styles.meta}>
        <span>{displayLabel(type === 'bazi' ? localizedText('ui_912da9f3862679') : localizedText('ui_58199a8d6bb069'))}{displayLabel(digest?.topic ? ` · ${TOPICS[digest.topic] || localizedText('ui_d2909f1647e7c8')}` : '')}</span>
        <time dateTime={item.updated_at}>{displayLabel(Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('zh-CN'))}</time>
      </div>
      {editing ? (
        <form onSubmit={saveTitle} className={styles.rename}>
          <label className="sr-only" htmlFor={`title-${item.id}`}>{localizedText('ui_5c5b104ee7e467')}</label>
          <UiInput id={`title-${item.id}`} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} autoFocus disabled={busy} />
          <UiButton variant="plain" type="submit" className={styles.textButton} disabled={busy || !title.trim()}>{localizedText('ui_a3030bf8f16dc6')}</UiButton>
          <UiButton variant="plain" type="button" className={styles.textButton} onClick={() => setEditing(false)} disabled={busy}>{localizedText('ui_2cd0f3be8738a8')}</UiButton>
        </form>
      ) : <h2>{displayLabel(item.title)}</h2>}
      <p className={styles.preview}>{displayLabel(digest?.question || item.hexagram?.question || digest?.summary || item.last_assistant_preview || item.last_user_message || localizedText('ui_77fa361115a966'))}</p>
      <div className={styles.actions}>
        {item.report_source_message_id && <Link className={styles.continue} href={`/reports/${item.id}`}>{localizedText('ui_a08bfa0c50e289')}<ArrowRight size={16} aria-hidden="true" /></Link>}
        <ReadingLink conversationId={item.id} />
        <UiButton variant="plain" className={styles.textButton} aria-expanded={expanded} aria-controls={`digest-${item.id}`} onClick={() => {
          const opening = !expanded; setExpanded(opening); setError('');
          if (opening) {
            trackEvent('history_summary_expand', { payload: { conversation_id: item.id, type } });
            if (!digest || digest.status === 'empty') void generate();
          }
        }}><ChevronDown size={16} className={expanded ? styles.rotated : ''} aria-hidden="true" />{displayLabel(expanded ? localizedText('ui_fcd57ae6f6a67e') : localizedText('ui_60d4cbf2fff423'))}</UiButton>
        <UiButton variant="plain" className={styles.continue} onClick={onContinue} disabled={disabled}>{localizedText('ui_5d44af892c1b18')}<ArrowRight size={16} aria-hidden="true" /></UiButton>
        <details className={styles.recordMenu}>
          <summary>{localizedText('ui_bb6d995724f49a')}</summary>
          <div>
            <UiButton variant="plain" onClick={() => { setTitle(item.title); setEditing(true); }} disabled={busy || disabled}><Pencil size={15} aria-hidden="true" />{localizedText('ui_db73958d757359')}</UiButton>
            <UiButton variant="plain" onClick={onDelete} disabled={busy || disabled}><Trash2 size={15} aria-hidden="true" />{localizedText('ui_f2cf9101bb2d88')}</UiButton>
          </div>
        </details>
      </div>
      {expanded && <section id={`digest-${item.id}`} className={styles.digest} aria-label={localizedText('ui_4cac6fc01f8633')} aria-busy={pending}>
        {digest?.summary ? <>
          <h3>{localizedText('ui_8e4141cd5cbeff')}</h3><p>{displayLabel(digest.question)}</p>
          <h3>{localizedText('ui_4707bd1725b5b3')}</h3><p>{displayLabel(digest.summary)}</p>
          <p className={styles.note}>{localizedText('ui_a8526884d6e431')}</p>
          {digest.stale && <div className={styles.stale}><span>{localizedText('ui_bacad6939959d0')}</span><UiButton variant="plain" onClick={() => generate(true)} disabled={pending} className={styles.textButton}><RefreshCw size={14} aria-hidden="true" />{localizedText('ui_bd977cb6d63840')}</UiButton></div>}
        </> : <p className={styles.note}>{displayLabel(pending ? localizedText('ui_485d9ebfc23939') : localizedText('ui_6e1770f5bcbc8e'))}</p>}
        {digest?.status === 'failed' && <UiButton variant="plain" className={styles.textButton} disabled={busy} onClick={() => generate(true)}>{localizedText('ui_74058df7ed6d0d')}</UiButton>}
        {error && !digest?.summary && <UiButton variant="plain" className={styles.textButton} disabled={busy} onClick={() => generate()}>{localizedText('ui_b8784c8dd5636f')}</UiButton>}
      </section>}
      {error && <p className={styles.error} role="alert">{displayLabel(error)}</p>}
    </article>
  );
}
