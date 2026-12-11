'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';

import styles from './Dashboard.module.css';

import { api } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import {
  hasDisplayableConversationContent,
  historyApi,
  type ConversationListItem,
  type HistoryType,
} from '@/app/lib/history/api';
import { trackEvent } from '@/app/lib/analytics/track';
import type { TodayReminder } from './components/TodayReminderCard';
import { DailyCompanionCard } from './components/DailyCompanionCard';
import { FeedbackBar } from './components/FeedbackBar';
import { NextSteps } from './components/NextSteps';

type Profile = {
  id: number;
  gender: string;
  birth_date: string;
  birth_time: string;
  birth_location: string;
  display_info?: string;
  bazi_chart?: Record<string, unknown> | null;
};

type DashboardData = {
  profile: Profile | null;
  baziItems: ConversationListItem[];
  liuyaoItems: ConversationListItem[];
};


function latestConversation(data: DashboardData): { item: ConversationListItem; type: HistoryType } | null {
  const candidates = [
    ...data.baziItems.map((item) => ({ item, type: 'bazi' as const })),
    ...data.liuyaoItems.map((item) => ({ item, type: 'liuyao' as const })),
  ];
  if (!candidates.length) return null;
  return candidates.sort((a, b) => new Date(b.item.updated_at).getTime() - new Date(a.item.updated_at).getTime())[0];
}

function getDayMaster(profile: Profile | null): string | null {
  const chart = profile?.bazi_chart;
  if (!chart) return null;
  const mingpan = (chart.mingpan as Record<string, unknown> | undefined) ?? chart;
  const fp = mingpan.four_pillars as Record<string, unknown> | undefined;
  const day = fp?.day as Record<string, unknown> | string[] | undefined;
  if (Array.isArray(day)) return typeof day[0] === 'string' ? day[0] : null;
  return typeof day?.stem === 'string' ? day.stem : null;
}

function LoadingView() {
  return (
    <main className="min-h-full bg-[var(--color-bg)] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex min-h-[55vh] max-w-6xl items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          {localizedText('ui_cb3513255bdad2')}</div>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  const routeLoading = useRouteGuard(true, false);
  const [data, setData] = useState<DashboardData>({ profile: null, baziItems: [], liuyaoItems: [] });
  const [profileLoading, setProfileLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminderLoading, setReminderLoading] = useState(true);
  const [todayReminder, setTodayReminder] = useState<TodayReminder | null>(null);

  useEffect(() => {
    if (routeLoading) return;
    let alive = true;
    trackEvent('dashboard_view');

    async function load() {
      setError(null);
      const token = getAuthToken();
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      setProfileLoading(true);
      fetch(api('/profile/me'), { headers, credentials: 'include' })
        .then(async (profileResp) => {
          if (!profileResp.ok) throw new Error(localizedText('ui_194100fbbf446d'));
          const profile = await profileResp.json();
          if (!alive) return;
          setData((current) => ({ ...current, profile }));
        })
        .catch((e) => {
          if (alive) setError(e instanceof Error ? e.message : localizedText('ui_194100fbbf446d'));
        })
        .finally(() => {
          if (alive) setProfileLoading(false);
        });

      fetch(api('/bazi/today_reminder'), { headers, credentials: 'include' })
        .then(async (resp) => {
          if (!resp.ok) throw new Error('today reminder load failed');
          const info = await resp.json();
          if (!alive) return;
          setTodayReminder(info);
        })
        .catch(() => {
          if (alive) setTodayReminder(null);
        }).finally(() => { if (alive) setReminderLoading(false); });

      setHistoryLoading(true);
      Promise.all([
        historyApi.list('bazi', 0, 10),
        historyApi.list('liuyao', 0, 10),
      ])
        .then(([bazi, liuyao]) => {
          if (!alive) return;
          setData((current) => ({
            ...current,
            baziItems: bazi.items.filter(hasDisplayableConversationContent),
            liuyaoItems: liuyao.items.filter(hasDisplayableConversationContent),
          }));
        })
        .catch((e) => {
          if (alive) setError(e instanceof Error ? e.message : localizedText('ui_63093ffd29f782'));
        })
        .finally(() => {
          if (alive) setHistoryLoading(false);
        });
    }

    void load();
    return () => { alive = false; };
  }, [routeLoading]);

  const latest = useMemo(() => latestConversation(data), [data]);
  const dayMaster = getDayMaster(data.profile);


  if (routeLoading) return <LoadingView />;

  return (
    <div className={styles.dashboard}>
      <div className={styles.content}>
        <header className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>{localizedText('ui_ff3a6e753cb196')}</p>
            <h1 className="font-serif text-3xl sm:text-4xl">{localizedText('ui_05e539d83e7311')}</h1>
          </div>
          <details className={styles.profile}>
            <summary className="min-h-11 cursor-pointer py-3">{localizedText('ui_c843c1eaa5cdce')}</summary>
            {data.profile ? <div className="max-w-64">
              <p>{displayLabel(data.profile.display_info || [data.profile.birth_date, data.profile.birth_time?.slice(0, 5), data.profile.birth_location].filter(Boolean).join(' · '))}</p>
              {dayMaster && <p>{localizedText('ui_eff5d5313d9022')}{displayLabel(dayMaster)}</p>}
              <Link href="/profile/edit?returnTo=/dashboard" className="inline-block py-3 text-[var(--color-primary)] hover:underline">{localizedText('ui_86e0c9216faf79')}</Link>
            </div> : profileLoading ? <p>{localizedText('ui_cf5dfb6d0f2df9')}</p> : <Link href="/profile/create" className="inline-block py-3 text-[var(--color-primary)] hover:underline">{localizedText('ui_11a23aab1f3801')}</Link>}
          </details>
        </header>
        {error && <p role="status" className="mb-5 text-sm text-[var(--color-text-secondary)]">{displayLabel(error)}{localizedText('ui_88c8e8336379d2')}</p>}
        <DailyCompanionCard reminder={todayReminder} loading={reminderLoading} />
        <FeedbackBar reminder={todayReminder} />
        <NextSteps latest={latest} loading={historyLoading} hasProfile={!!data.profile} />
      </div>
    </div>
  );
}
