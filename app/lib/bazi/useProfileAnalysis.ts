'use client';
import { t as localizedText } from '@/app/lib/i18n';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import type { Wuxing } from '@/app/lib/chat/types';

type Finding = { label: string; basis: string[]; uncertain: boolean };
type Advice = { elements: Wuxing[]; basis: string[]; uncertain: boolean };
export type Interpretation = { strength: Finding; pattern: Finding; useful: Advice; unfavorable: Advice; climate: Advice; summary: string; report: string };
export type Analysis = { state: 'idle' | 'pending' | 'failed' | 'succeeded'; version: string; result: Interpretation | null; facts: { shensha: { name: string; position: string; basis: string }[]; method: string } };

export function useProfileAnalysis(profileId?: number) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!profileId) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const response = await fetch(api('/profile/analysis'), { headers: { Authorization: `Bearer ${getAuthToken()}` }, signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || localizedText('ui_adf5db6e7f2df4'));
        setAnalysis(data); setError('');
        if (data.state === 'pending') timer = setTimeout(load, 3000);
      } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : localizedText('ui_6aa27f14bff16f')); }
    };
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [profileId, revision]);
  const generate = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch(api('/profile/analysis'), { method: 'POST', headers: { Authorization: `Bearer ${getAuthToken()}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || localizedText('ui_470f92db3d64db'));
      setAnalysis(data); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : localizedText('ui_470f92db3d64db')); }
    finally { setBusy(false); }
  }, []);
  return { analysis, error, busy, generate, reload: () => setRevision(n => n + 1) };
}
