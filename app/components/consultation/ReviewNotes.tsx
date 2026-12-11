'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Input as UiInput, Textarea as UiTextarea } from '@/app/components/ui';

import { useCallback, useEffect, useState } from 'react';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';
import type { CareerTaskContext } from '@/app/lib/tasks/career';
import { EvidencePanel } from './primitives';

type Note = { id: number; content: string | null; created_at: string; review_due_at: string | null };
export function ReviewNotes({ conversationId, context }: { conversationId: number; context: CareerTaskContext }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const taskId = `conversation:${conversationId}`;
  const refresh = useCallback(async () => setNotes(await getJSON<Note[]>(api(`/career-progress?task_id=${encodeURIComponent(taskId)}`), { headers: authHeaders() })), [taskId]);
  useEffect(() => { void refresh().catch(() => setError(localizedText('ui_286274e2237bde'))); }, [refresh]);
  async function save() {
    if (busy || !content.trim()) return;
    setBusy(true); setError('');
    try {
      await postJSON(api('/career-progress'), { task_id: taskId, task_context: context, content: content.trim(), review_due_at: date ? new Date(`${date}T09:00:00`).toISOString() : null }, { headers: authHeaders() });
      setContent(''); setDate(''); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : localizedText('ui_f42a1238b44a48')); }
    finally { setBusy(false); }
  }
  return <EvidencePanel title={localizedText('ui_71711b9c336a21')}>
    <p className="mb-4 text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_7c579a54da3e46')}</p>
    <label className="block text-sm">{localizedText('ui_e23cbec192d580')}<UiTextarea className="consult-field mt-2" rows={3} maxLength={2000} value={content} onChange={e => setContent(e.target.value)} /></label>
    <label className="mt-4 block text-sm">{localizedText('ui_eb45302ece3276')}<UiInput className="consult-field mt-2" type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    <p className="mt-2 text-xs text-[var(--color-text-muted)]">{localizedText('ui_7817a998487457')}</p>
    <UiButton variant="plain" className="consult-primary my-4" disabled={busy || !content.trim()} onClick={() => void save()}>{displayLabel(busy ? localizedText('ui_6bdb4435095e5d') : localizedText('ui_011a381830283e'))}</UiButton>
    {error && <p role="alert" className="text-sm text-[var(--color-primary)]">{displayLabel(error)}</p>}
    <ul className="space-y-4">{notes.map(note => <li key={note.id} className="border-t border-[var(--color-border)] pt-4"><p className="whitespace-pre-wrap break-words leading-7">{displayLabel(note.content)}</p>{note.review_due_at && <p className="mt-2 text-sm text-[var(--color-text-muted)]">{localizedText('ui_4c1feed7c50790')}{displayLabel(note.review_due_at.slice(0, 10))}</p>}</li>)}</ul>
  </EvidencePanel>;
}
