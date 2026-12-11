'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, DialogSurface as UiDialogSurface, Input as UiInput } from '@/app/components/ui';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { historyApi, type ConversationListItem, type HistoryType, type HistoryClearType } from '@/app/lib/history/api';
import { trackEvent } from '@/app/lib/analytics/track';
import HistoryRecord from './HistoryRecord';
import styles from './history.module.css';

const PAGE_SIZE = 20;
export default function HistoryList() {
  const router = useRouter();
  const loading = useRouteGuard(true, false);
  const [type, setType] = useState<HistoryType>('bazi');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<ConversationListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [mutating, setMutating] = useState(false);
  const mutationRef = useRef(false);
  const [confirmation, setConfirmation] = useState<{ id?: number; type?: HistoryClearType; title: string } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (confirmation && dialog && !dialog.open) { dialog.showModal(); cancelRef.current?.focus(); }
    else if (!confirmation && dialog?.open) dialog.close();
  }, [confirmation]);
  useEffect(() => {
    if (loading) return;
    const controller = new AbortController();
    setFetching(true); setError('');
    historyApi.list(type, offset, PAGE_SIZE, search, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      if (offset > 0 && data.items.length === 0) { setOffset(Math.max(0, offset - PAGE_SIZE)); return; }
      setItems(data.items); setTotal(data.total);
    }).catch((reason) => {
      if (!controller.signal.aborted) { setError(reason instanceof Error ? reason.message : localizedText('ui_d1d044826a45ef')); setItems([]); }
    }).finally(() => { if (!controller.signal.aborted) setFetching(false); });
    return () => controller.abort();
  }, [loading, type, offset, search, revision]);
  useEffect(() => {
    if (!loading) trackEvent('history_view', { payload: { active_tab: type } });
  }, [loading, type]);
  async function remove() {
    if (!confirmation || mutationRef.current) return;
    mutationRef.current = true; setMutating(true); setError('');
    try {
      if (confirmation.id !== undefined) await historyApi.delete(confirmation.id);
      else if (confirmation.type) await historyApi.clear(confirmation.type);
      trackEvent('history_record_deleted', { payload: { type, bulk: confirmation.id === undefined } });
      setConfirmation(null); setRevision((value) => value + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : localizedText('ui_c228558cf257fc')); setConfirmation(null); }
    finally { mutationRef.current = false; setMutating(false); }
  }
  function continueConversation(item: ConversationListItem) {
    trackEvent('conversation_continue_click', { payload: { type, conversation_id: item.id, source: 'history_list' } });
    router.push(`${type === 'bazi' ? '/chat' : '/liuyao'}?conv_id=${item.id}`);
  }
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/dashboard" className={styles.back}><ArrowLeft size={16} aria-hidden="true" />{localizedText('ui_b4ea48a4345d6f')}</Link>
        <header className={styles.heading}>
          <div><p className={styles.eyebrow}>{localizedText('ui_daa1d2923828df')}</p><h1>{localizedText('ui_1bab1fbf3bb322')}</h1><p>{localizedText('ui_ccfdfe266fa1b1')}</p></div>
          <Link className={styles.newLink} href={type === 'bazi' ? '/panel' : '/liuyao'}>{localizedText('ui_0080c17380e790')}<ArrowRight size={16} aria-hidden="true" /></Link>
        </header>
        <div className={styles.toolbar}>
          <nav aria-label={localizedText('ui_8f636322057539')} className={styles.tabs}>
            {(['bazi', 'liuyao'] as const).map((value) => <UiButton variant="plain" key={value} aria-pressed={type === value} disabled={mutating} onClick={() => { setType(value); setOffset(0); setItems([]); }}>{displayLabel(value === 'bazi' ? localizedText('ui_dd5eba6daec5f1') : localizedText('ui_eef01bc41827d6'))}</UiButton>)}
          </nav>
          <form className={styles.search} onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); setOffset(0); }}>
            <label htmlFor="history-search" className="sr-only">{localizedText('ui_217f14fb7c80b3')}</label>
            <Search size={17} aria-hidden="true" /><UiInput id="history-search" value={query} maxLength={80} onChange={(event) => setQuery(event.target.value)} placeholder={localizedText('ui_84aba3e94e89e8')} /><UiButton variant="plain" type="submit">{localizedText('ui_44ce7ae909bbb2')}</UiButton>
          </form>
        </div>
        <div className={styles.listInfo}>
          <p>{displayLabel(fetching || loading ? localizedText('ui_90b27efe694966') : error ? localizedText('ui_c6c153f2917271') : localizedFormat('ui_9414850a730e42', { value0: search ? localizedText('ui_0ccc285138ce07') : localizedText('ui_76e547a8fa5463'), value1: total }))}{search && <UiButton variant="plain" className={styles.textButton} onClick={() => { setQuery(''); setSearch(''); setOffset(0); }}>{localizedText('ui_ee32f25f70508f')}</UiButton>}</p>
          <details className={styles.bulkMenu}><summary>{localizedText('ui_4fa013b0771f47')}</summary><div>
            <UiButton variant="plain" disabled={mutating || loading} onClick={() => setConfirmation({ type, title: localizedFormat('ui_906f004b2d8340', { value0: type === 'bazi' ? localizedText('ui_912da9f3862679') : localizedText('ui_58199a8d6bb069') }) })}>{localizedText('ui_1ef3de06b32e52')}{displayLabel(type === 'bazi' ? localizedText('ui_912da9f3862679') : localizedText('ui_58199a8d6bb069'))}{localizedText('ui_9fad24e2c377ee')}</UiButton>
            <UiButton variant="plain" disabled={mutating || loading} onClick={() => setConfirmation({ type: 'all', title: localizedText('ui_04ae539404c7ec') })}>{localizedText('ui_24e69b00e693d2')}</UiButton>
          </div></details>
        </div>
        {error && <div className={styles.error} role="alert">{displayLabel(error)}<UiButton variant="plain" className={styles.textButton} onClick={() => setRevision((value) => value + 1)}>{localizedText('ui_7bdd5ce1e298a9')}</UiButton></div>}
        {loading || fetching ? <div className={styles.skeletons} role="status" aria-label={localizedText('ui_553fa67a204b51')}>{[0, 1, 2].map((n) => <div key={n}><span /><span /><span /></div>)}</div>
          : items.length ? <div className={styles.records}>{items.map((item) => <HistoryRecord key={`${type}-${item.id}`} item={item} type={type} disabled={mutating} onContinue={() => continueConversation(item)} onChange={(next) => setItems((rows) => rows.map((row) => row.id === next.id ? next : row))} onDelete={() => setConfirmation({ id: item.id, title: localizedText('ui_60ec53fdfa5f9b') })} />)}</div>
          : !error && <section className={styles.empty}><BookOpen size={32} strokeWidth={1.3} aria-hidden="true" /><h2>{displayLabel(search ? localizedText('ui_a1942ad6063a08') : localizedText('ui_b37c4bb497d27b'))}</h2><p>{displayLabel(search ? localizedText('ui_2ee04f41475ad8') : localizedText('ui_3dee72b2e80b1d'))}</p>{!search && <Link className={styles.newLink} href={type === 'bazi' ? '/panel' : '/liuyao'}>{localizedText('ui_d2bb025a2e51c4')}{displayLabel(type === 'bazi' ? localizedText('ui_dd5eba6daec5f1') : localizedText('ui_eef01bc41827d6'))}<ArrowRight size={16} aria-hidden="true" /></Link>}</section>}
        {total > PAGE_SIZE && !fetching && !error && <nav className={styles.pagination} aria-label={localizedText('ui_4dcd2befe35985')}><UiButton variant="plain" disabled={offset === 0} onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}><ChevronLeft size={16} aria-hidden="true" />{localizedText('ui_c9b9ae7a61444a')}</UiButton><span>{Math.floor(offset / PAGE_SIZE) + 1} / {Math.ceil(total / PAGE_SIZE)}</span><UiButton variant="plain" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset((value) => value + PAGE_SIZE)}>{localizedText('ui_8a8542f6964852')}<ChevronRight size={16} aria-hidden="true" /></UiButton></nav>}
        <p className={styles.footnote}>{localizedText('ui_a8a656d8920e99')}</p>
      </div>
      <UiDialogSurface ref={dialogRef} className={styles.dialog} aria-labelledby="delete-title" onCancel={(event) => { event.preventDefault(); if (!mutating) setConfirmation(null); }}>
        <h2 id="delete-title">{displayLabel(confirmation?.title)}</h2><p>{localizedText('ui_41a8cf1f2fba8f')}{displayLabel(confirmation?.type && '此操作包含搜索结果以外的记录。')}</p><div><UiButton variant="plain" ref={cancelRef} onClick={() => setConfirmation(null)} disabled={mutating}>{localizedText('ui_d0d87a818bdc0c')}</UiButton><UiButton variant="danger" className={styles.danger} onClick={remove} disabled={mutating}>{displayLabel(mutating ? localizedText('ui_4fd4f40094d408') : localizedText('ui_a3ea3c17b401bd'))}</UiButton></div>
      </UiDialogSurface>
    </div>
  );
}
