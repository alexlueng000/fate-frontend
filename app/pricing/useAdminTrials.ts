'use client';

import { useEffect, useState } from 'react';
import { api, authHeaders, getJSON, postJSON } from '@/app/lib/api';
import { useUser } from '@/app/lib/auth';


type TrialRecord = { id: number; title: string; bazi: boolean; dayun: boolean };
type Options = { records: TrialRecord[]; deep_error: string | null };
const endpoint = '/consultations/admin/trials';

export function useAdminTrials() {
  const { user } = useUser();
  const admin = user?.is_admin ? user.id : null;
  const [data, setData] = useState<Options & { owner: number }>();

  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!admin) return;
    let alive = true;
    getJSON<Options>(api(endpoint), { headers: authHeaders() }).then(options => {
      if (alive && Array.isArray(options.records)) {
        setData({ ...options, owner: admin });
      }
    }).catch(() => { if (alive) setData(undefined); });
    return () => { alive = false; };
  }, [admin]);

  if (!admin || data?.owner !== admin) return null;
  async function run() {
    if (busy) return;
    setBusy('repair');
    setError('');
    try {
      await postJSON(api(endpoint + '/repair-deep'), {}, { headers: authHeaders() });
      window.location.reload();
    } catch (e) {
      setBusy('');
      setError(e instanceof Error ? e.message : '修复失败，请重试');
    }
  }
  return { deep_error: data.deep_error, busy, error, run };
}
