'use client';
import { t as localizedText } from '@/app/lib/i18n';


import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { api } from '@/app/lib/api';
import { historyApi, type ConversationDetailResp, type TaskContext } from '@/app/lib/history/api';
import { parseSuggestedQuestions, restoreStoredMessage } from './parser';
import { normalizeMarkdown, type Msg } from './types';
import { trySSE } from './sse';
import { newTurnKey, savedTurnStatus } from './turns';
import type { ConversationTurn } from './turns';
import { useTurnDiscovery } from './useTurnDiscovery';

type Draft = { requestKey: string; prompt: string; originalPrompt: string; submittedPrompt: string; display: string;
  taskContext: TaskContext | null; retryable: boolean };
const key = (owner: number, cid: string) => `bazi:pending:${owner}:${cid}`;

function readDraft(owner: number, cid: string): Draft | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key(owner, cid)) || 'null');
    if (!value || typeof value.requestKey !== 'string' || !/^[a-f0-9]{32}$/.test(value.requestKey) || typeof value.retryable !== 'boolean') return null;
    if (![value.prompt, value.originalPrompt, value.submittedPrompt, value.display].every(text => typeof text === 'string' && text.length <= 16000)) return null;
    if (value.taskContext !== null && typeof value.taskContext !== 'object') return null;
    // Migrate older quick-action drafts without exposing their internal prompt.
    if (value.originalPrompt === value.submittedPrompt && value.display !== value.submittedPrompt) {
      if (value.prompt === value.originalPrompt) value.prompt = value.display;
      value.originalPrompt = value.display;
    }
    return value;
  } catch { return null; }
}

function storeDraft(owner: number, cid: string, draft: Draft | null) {
  try {
    if (draft) sessionStorage.setItem(key(owner, cid), JSON.stringify(draft));
    else sessionStorage.removeItem(key(owner, cid));
  } catch { /* The in-memory draft remains available. */ }
}

function id(raw: string) { return Number(raw.replace(/^(bazi_conv_|conv_)/, '')); }
function sameConversation(left: string, right: string) {
  if (left === right) return true;
  const numeric = id(left);
  return Number.isSafeInteger(numeric) && numeric > 0 && numeric === id(right);
}

function remoteDraft(remote: ConversationTurn): Draft | null {
  const payload = remote.request_payload;
  if (!payload || typeof payload.message !== 'string' || !payload.message.trim() || payload.message.length > 16000) return null;
  const context = payload.task_context && typeof payload.task_context === 'object' ? payload.task_context as TaskContext : null;
  const display = typeof payload.display_message === 'string' && payload.display_message ? payload.display_message : payload.message;
  if (display.length > 16000) return null;
  const topic = context?.taskType === 'career' ? context.facts?.topic : undefined;
  const editable = context && display === context.title
    ? (typeof topic === 'string' && topic ? topic : display) : display;
  return { requestKey: remote.request_key, prompt: editable, originalPrompt: editable, submittedPrompt: payload.message,
    display, taskContext: context, retryable: remote.state === 'retryable' };
}

export function useSavedBaziTurn({ owner, cid, input, setMessages, setInput, taskContext, onRestored, onAnswer, suggestedInput }: {
  owner?: number; cid: string | null; input: string; setMessages: Dispatch<SetStateAction<Msg[]>>;
  setInput: Dispatch<SetStateAction<string>>; taskContext: TaskContext | null;
  onRestored: (detail: ConversationDetailResp) => void;
  onAnswer?: (content: string) => void;
  suggestedInput?: string;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const draftRef = useRef<Draft | null>(null);
  const lock = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const restoredCallback = useRef(onRestored);
  useEffect(() => { restoredCallback.current = onRestored; }, [onRestored]);
  const answerCallback = useRef(onAnswer);
  useEffect(() => { answerCallback.current = onAnswer; }, [onAnswer]);

  useEffect(() => {
    const version = ++generation.current;
    controller.current?.abort();
    lock.current = false;
    setBusy(false); setNotice(null);
    const saved = owner && cid ? readDraft(owner, cid) : null;
    draftRef.current = saved; setDraft(saved);
    setError(saved && !saved.retryable ? localizedText('ui_e041c23565e2df') : null);
    if (saved) setInput(saved.prompt);
    if (saved) setMessages(messages => messages.filter(message => message.meta?.kind !== `turn:${saved.requestKey}`));
    return () => { generation.current = version + 1; controller.current?.abort(); };
  }, [owner, cid, setInput, setMessages]);

  const discovery = useTurnDiscovery(owner, cid, 'bazi');
  useEffect(() => {
    if (!owner || !cid || !discovery.remote || draftRef.current) return;
    const saved = remoteDraft(discovery.remote);
    if (!saved) return;
    const adopted = { ...saved, prompt: input && input !== suggestedInput ? input : saved.prompt };
    draftRef.current = adopted; setDraft(adopted); storeDraft(owner, cid, adopted);
    setInput(adopted.prompt);
    if (!saved.retryable) setError(localizedText('ui_1ba8f7053ba55c'));
    else setNotice(localizedText('ui_a70e6dbd5bf3dd'));
  }, [owner, cid, discovery.remote, input, setInput, suggestedInput]);

  const update = (value: Draft | null) => {
    draftRef.current = value; setDraft(value);
    if (owner && cid) storeDraft(owner, cid, value);
  };

  const onInputChange = (value: string) => {
    setInput(value);
    if (draftRef.current) update({ ...draftRef.current, prompt: value });
  };

  const run = async (content: string, displayMessage?: string) => {
    if (!owner || !cid) throw new Error(localizedText('ui_0e7289ea89db9a'));
    if (lock.current || discovery.checking || discovery.error || discovery.remote?.state === 'pending'
      || (draftRef.current && !draftRef.current.retryable)) return;
    lock.current = true; setBusy(true); setNotice(null); setError(null);
    const version = generation.current;
    const previous = draftRef.current;
    // A manual retry preserves the original hidden prompt/display/facts. An
    // edited question gets a fresh key only after the old attempt is retryable.
    const retry = previous?.retryable && previous.prompt === previous.originalPrompt && content === previous.originalPrompt;
    const editablePrompt = taskContext && displayMessage === taskContext.title
      ? (taskContext.taskType === 'career' ? taskContext.facts?.topic : undefined) || displayMessage : displayMessage || content;
    const attempt: Draft = retry ? { ...previous, retryable: false } : { requestKey: newTurnKey(), prompt: editablePrompt,
      originalPrompt: editablePrompt, submittedPrompt: content, display: displayMessage || content, taskContext, retryable: false };
    update(attempt); // Persist before the network request, including page-close cases.
    const marker = `turn:${attempt.requestKey}`;
    const current = () => version === generation.current;
    setMessages(messages => [...messages, { role: 'user', content: attempt.display, meta: { kind: marker } },
      { role: 'assistant', content: '', streaming: true, meta: { kind: marker } }]);
    controller.current = new AbortController();
    let mismatchedConversation = false;
    let completedText = '';
    try {
      await trySSE(api('/chat'), { conversation_id: cid, request_key: attempt.requestKey,
        message: attempt.submittedPrompt, display_message: attempt.display, task_context: attempt.taskContext },
        text => { if (current()) { completedText = text; setMessages(messages => messages.map(message => message.role === 'assistant' && message.meta?.kind === marker ? { ...message, content: text } : message)); } },
        meta => {
          if (!current() || typeof meta !== 'object' || !meta) return;
          const value = meta as { message_id?: number; conversation_id?: string };
          if (value.conversation_id && !sameConversation(value.conversation_id, cid)) mismatchedConversation = true;
          if (value.message_id) setMessages(messages => messages.map(message => message.role === 'assistant' && message.meta?.kind === marker
            ? { ...message, meta: { ...message.meta, messageId: value.message_id } } : message));
        }, { mobilePacing: true, signal: controller.current.signal });
      if (!current()) return;
      if (mismatchedConversation) throw new Error(localizedText('ui_ab9498111e5e10'));
      setMessages(messages => messages.map(message => {
        if (message.meta?.kind !== marker) return message;
        if (message.role === 'user') return { ...message, meta: undefined };
        const parsed = parseSuggestedQuestions(message.content);
        return { ...message, streaming: false, content: normalizeMarkdown(parsed.cleanedContent), suggestedQuestions: parsed.questions,
          meta: message.meta?.messageId ? { messageId: message.meta.messageId } : undefined };
      }));
      update(null);
      discovery.clear();
      answerCallback.current?.(normalizeMarkdown(parseSuggestedQuestions(completedText).cleanedContent));
      return true;
    } catch (failure) {
      if (!current()) return;
      setMessages(messages => messages.filter(message => message.meta?.kind !== marker));
      const saved = draftRef.current || attempt;
      setInput(saved.prompt);
      setError(localizedText('ui_4833b2ce5a6ea4'));
      throw failure;
    } finally {
      if (current()) { lock.current = false; setBusy(false); controller.current = null; }
    }
  };

  const recover = async () => {
    let pending = draftRef.current;
    if (!owner || !cid || lock.current) return;
    lock.current = true; setBusy(true);
    const version = generation.current;
    const current = () => version === generation.current;
    try {
      const remote = await discovery.refresh();
      if (!current()) return;
      if (remote?.state === 'pending' && (!pending || remote.request_key !== pending.requestKey)) {
        setError(localizedText('ui_a5809e8aea865f')); return;
      }
      if (!pending && remote) pending = remoteDraft(remote);
      if (!pending) {
        const detail = await historyApi.detail(id(cid));
        if (!current()) return;
        if (detail.type !== 'bazi' || detail.id !== id(cid)) throw new Error(localizedText('ui_516e66875b29f6'));
        const restored = detail.messages.filter((message, index) => (message.role === 'user' || message.role === 'assistant')
          && !(index === 0 && message.role === 'user' && message.content.startsWith('我的命盘信息如下'))).map(restoreStoredMessage);
        setMessages(messages => restored.length ? restored : messages.filter(message => message.meta?.kind === 'intro'));
        restoredCallback.current(detail); setError(null); setNotice(localizedText('ui_61beeb22e81562'));
        return;
      }
      const status = await savedTurnStatus(pending.requestKey);
      if (!current()) return;
      if (status.conversation_id && !sameConversation(status.conversation_id, cid)) throw new Error(localizedText('ui_992e9d17dd3159'));
      if (status.state === 'pending') { setError(localizedText('ui_aca6c96f996832')); return; }
      const detail = await historyApi.detail(id(cid));
      if (!current()) return;
      if (detail.type !== 'bazi' || detail.id !== id(cid)) throw new Error(localizedText('ui_516e66875b29f6'));
      const restored = detail.messages.filter((message, index) => (message.role === 'user' || message.role === 'assistant')
        && !(index === 0 && message.role === 'user' && message.content.startsWith('我的命盘信息如下'))).map(restoreStoredMessage);
      const savedAnswer = detail.messages.find(message => message.role === 'assistant' && message.id === status.message_id);
      if (status.state === 'succeeded' && (!savedAnswer || savedAnswer.content !== status.reply)) {
        throw new Error(localizedText('ui_8da13cdfc6510c'));
      }
      setMessages(messages => restored.length ? restored : messages.filter(message => message.meta?.kind === 'intro'));
      restoredCallback.current(detail);
      const edited = draftRef.current || pending;
      if (status.state === 'succeeded') {
        update(null);
        setInput(edited.prompt === edited.originalPrompt ? '' : edited.prompt);
        answerCallback.current?.(normalizeMarkdown(parseSuggestedQuestions(status.reply!).cleanedContent));
        setNotice(localizedText('ui_6f8d0d0c4d147f'));
      } else {
        update({ ...edited, retryable: true }); setInput(edited.prompt);
        setNotice(localizedText('ui_96ec84fabaa383'));
      }
      setError(null);
    } catch (failure) {
      if (current()) setError(failure instanceof Error ? failure.message : localizedText('ui_48b361ef70d9b6'));
    } finally { if (current()) { lock.current = false; setBusy(false); } }
  };

  const foreignPending = discovery.remote?.state === 'pending' && discovery.remote.request_key !== draft?.requestKey;
  return { run, recover, onInputChange, stop: () => controller.current?.abort(),
    blocked: (!!draft && !draft.retryable) || !!discovery.error || discovery.remote?.state === 'pending',
    busy: busy || discovery.checking,
    error: discovery.error || (foreignPending ? '另一个页面的问题仍在生成，请先检查保存结果。当前草稿已保留。' : error)
      || (discovery.remote?.state === 'pending' ? '这个问题仍在生成，请稍后重新加载。原解读与草稿已保留。' : null),
    notice: discovery.remote?.state === 'retryable' && !draft && !remoteDraft(discovery.remote)
      ? '旧请求没有保存原问题草稿，可查看已有记录后自行填写新问题。' : notice,
    hasDraft: !!draft || !!discovery.error || discovery.remote?.state === 'pending' };
}
