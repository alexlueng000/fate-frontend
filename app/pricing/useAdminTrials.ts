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
        const requested = Number(new URLSearchParams(window.location.search).get('cid'));
        select(options.records.some(row => row.id === requested) ? requested : 0);
        if (requested) requestAnimationFrame(() => document.getElementById('admin-trials')?.scrollIntoView());
      }
    }).catch(() => { if (alive) setData(undefined); });
    return () => { alive = false; };
  }, [admin]);

  if (!admin || data?.owner !== admin) return null;
  const records = data.records;
  function eligible(offer: ReadingOffer) {
    return records.filter(row => (offer.kind !== 'report' || row.bazi)
      && (offer.code !== 'REPORT_BOOK_V1' || row.dayun));
  }
  async function run(offer?: ReadingOffer, selectedId = cid) {
    if (busy || (offer && !eligible(offer).some(row => row.id === selectedId))) return;
    if (offer?.requires_partner && eligible(offer).length < 2) return;
    select(selectedId);
    setBusy(offer?.code || 'repair');
    setError('');
    try {
      if (!offer) {
        await postJSON(api(endpoint + '/repair-deep'), {}, { headers: authHeaders() });
        window.location.reload();
        return;
      }
      const trial = await postJSON<{ order_id: number }>(api(endpoint),
        { product_code: offer.code, conversation_id: selectedId }, { headers: authHeaders() });
      window.location.assign('/reading/' + selectedId + '?trial=' + trial.order_id);
    } catch (e) {
      setBusy('');
      setError(e instanceof Error ? e.message : '体验暂时不可用');
      document.getElementById('admin-trials')?.scrollIntoView({ block: 'center' });
    }
  }
  return { ...data, cid, select, busy, error, eligible, run };
}
