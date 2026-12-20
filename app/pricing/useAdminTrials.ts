'use client';

import { useEffect, useState } from 'react';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';
import { useUser } from '@/app/lib/auth';
import type { ReadingOffer } from '@/app/lib/reading-offer';

type TrialRecord = { id: number; title: string; bazi: boolean; dayun: boolean };
type Options = { records: TrialRecord[]; deep_error: string | null };
const endpoint = '/consultations/admin/trials';

export function useAdminTrials() {
  const { user } = useUser();
  const admin = user?.is_admin ? user.id : null;
  const [data, setData] = useState<Options & { owner: number }>();
  const [cid, select] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!admin) return;
    let alive = true;
    getJSON<Options>(api(endpoint), { headers: authHeaders() }).then(options => {
      if (alive && Array.isArray(options.records)) {
        setData({ ...options, owner: admin });
        select(0);
      }
    }).catch(() => { if (alive) setData(undefined); });
    return () => { alive = false; };
  }, [admin]);

  if (!admin || data?.owner !== admin) return null;
  const record = data.records.find(row => row.id === cid);
  function reason(offer: ReadingOffer) {
    if (!record) return '请先在页首选择体验记录';
    if (offer.kind === 'report' && !record.bazi) return '报告需选择八字记录';
    if (offer.code === 'REPORT_BOOK_V1' && !record.dayun) return '请选择含大运的八字记录';
    if (offer.code === 'REPORT_PAIR_V1' && !data?.records.some(row => row.id !== cid && row.bazi))
      return '请先保存另一份已授权的八字记录';
    return '';
  }
  async function run(offer?: ReadingOffer) {
    if (busy || (offer && reason(offer))) return;
    setBusy(offer?.code || 'repair');
    setError('');
    try {
      if (!offer) {
        await postJSON(api(endpoint + '/repair-deep'), {}, { headers: authHeaders() });
        window.location.reload();
        return;
      }
      const trial = await postJSON<{ order_id: number }>(api(endpoint),
        { product_code: offer.code, conversation_id: cid }, { headers: authHeaders() });
      window.location.assign('/reading/' + cid + '?trial=' + trial.order_id);
    } catch (e) {
      setBusy('');
      setError(e instanceof Error ? e.message : '体验暂时不可用');
      document.getElementById('admin-trials')?.scrollIntoView({ block: 'center' });
    }
  }
  return { ...data, cid, select, busy, error, reason, run };
}
