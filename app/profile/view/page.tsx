'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { api } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';
import Link from 'next/link';
import { historyApi, type ConversationListItem } from '@/app/lib/history/api';
import styles from './profile.module.css';
import PaipanResult, { type ResultChart } from '@/app/components/charts/PaipanResult';




interface UserProfile {
  id: number;
  user_id: number;
  gender: string;
  calendar_type: string;
  birth_date: string;
  birth_time: string;
  birth_location: string;
  bazi_chart: (Partial<ResultChart> & { mingpan?: Partial<ResultChart> }) | null;
  created_at: string;
  updated_at: string;
  display_info: string;
}

export default function ViewProfilePage() {
  const router = useRouter();
  const loading = useRouteGuard(true, true); // 需要登录和档案

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<ConversationListItem[]>([]);

  useEffect(() => {
    if (loading) return;
    const controller = new AbortController();
    historyApi.list('bazi', 0, 2, '', controller.signal)
      .then(data => { if (!controller.signal.aborted) setRecent(data.items); })
      .catch(() => { /* Optional history must not block the profile. */ });
    return () => controller.abort();
  }, [loading]);

  useEffect(() => {
    if (loading) return;

    const fetchProfile = async () => {
      try {
        const token = getAuthToken();
        if (!token) {
          setError(localizedText('ui_c1f65837307903'));
          return;
        }

        const response = await fetch(api('/profile/me'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(localizedText('ui_5f8433105910f0'));
        }

        const data = await response.json();
        setProfile(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : localizedText('ui_5f8433105910f0'));
      } finally {
        setFetching(false);
      }
    };

    fetchProfile();
  }, [loading]);

  if (loading || fetching) {
    return (
      <div className="min-h-full bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-neutral-600">{localizedText('ui_9dc0825fba5422')}</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-full bg-[var(--color-bg)] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="text-red-600 mb-4">{displayLabel(error || localizedText('ui_3bc9fd424b0e77'))}</div>
          <UiButton variant="plain"
            onClick={() => router.push('/chat')}
            className="px-6 py-2 rounded-xl bg-[var(--color-primary)] text-white hover:bg-[#8c2b2b] transition-colors"
          >
            {localizedText('ui_572cf45ba43634')}</UiButton>
        </div>
      </div>
    );
  }

  const pillars = profile.bazi_chart?.mingpan?.four_pillars ?? profile.bazi_chart?.four_pillars;
  const chart = profile.bazi_chart?.mingpan ?? profile.bazi_chart;
  const complete = pillars && [pillars.year, pillars.month, pillars.day, pillars.hour].every(p => p?.length === 2 && p.every(Boolean));
  const paipan: ResultChart | null = complete ? { ...chart, four_pillars: pillars, dayun: chart?.dayun ?? [] } : null;
  return (
    <main className={`${styles.page} min-h-full px-4 py-8 sm:px-8`}>
      <div className={styles.content}>
        {/* Header */}
        <div className={styles.hero}>
          <div><p className="mb-2 text-sm text-[var(--color-text-secondary)]">{localizedText('ui_c11487f2c0a7f5')}</p><h1 className="font-serif text-3xl font-medium text-[var(--color-text-primary)]">{localizedText('ui_b1028ab1e6701f')}</h1><p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">{localizedText('ui_5dbdb984b6a243')}</p></div>
          <div className="flex flex-wrap gap-2">
            <UiButton variant="plain"
              onClick={() => router.push('/profile/edit?returnTo=/profile/view')}
              className="px-5 py-2.5 rounded-xl border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 transition-colors font-medium"
            >
              {localizedText('ui_dfbb2360c7d084')}</UiButton>
            <UiButton variant="plain"
              onClick={() => router.push('/chat')}
              className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] text-white hover:bg-[#8c2b2b] transition-colors font-medium"
            >
              {localizedText('ui_af1c188c2e302b')}</UiButton>
          </div>
        </div>

        {paipan ? <PaipanResult
          key={JSON.stringify(paipan)}
          chart={paipan}
          profileId={profile.id}
          compact
          birth={{ gender: profile.gender === 'male' ? '男' : '女', calendar: profile.calendar_type === 'solar' ? 'gregorian' : 'lunar', birthDate: String(profile.birth_date), birthTime: String(profile.birth_time), birthplace: profile.birth_location }}
          reportLabel={localizedText('ui_97b2f0c41188b0')}
          onReport={() => router.push('/report')}
        /> : <section className="border border-[var(--color-border)] p-4">
          <h2>{localizedText('ui_e8df058725699a')}</h2>
          <p className="my-3 text-sm">{displayLabel(profile.gender === 'male' ? localizedText('ui_4e79758a990062') : localizedText('ui_0ab4610b9257c2'))} · {displayLabel(profile.calendar_type === 'solar' ? localizedText('ui_a2f0d7d9b4e3cd') : localizedText('ui_f74db49d3d4652'))} {displayLabel(profile.birth_date)} {displayLabel(profile.birth_time)} · {displayLabel(profile.birth_location)}</p>
          <p className="text-sm">{localizedText('ui_b42485d6a2c8d0')}</p>
        </section>}

        <section className={styles.report}>
          <div><h2>{localizedText('ui_df5d5a2b8d79a5')}</h2><p>{localizedText('ui_71cf050c709524')}</p><p className={styles.caption}>{localizedText('ui_a7d3ea211992e4')}</p></div>
          <Link href="/report" className={styles.link}>{localizedText('ui_4c3872df06ce44')}</Link>
        </section>

        {recent.length > 0 && <section className={styles.recent}>
          <header><h2>{localizedText('ui_fd61a945a0fd2d')}</h2><Link href="/history">{localizedText('ui_c9bc7105d99f78')}</Link></header>
          <p className={styles.caption}>{localizedText('ui_73a4cc46e35416')}</p>
          <ul>{recent.map(item => <li key={item.id}><Link href={`/chat?conv_id=${item.id}`}><span><strong>{displayLabel(item.digest?.custom_title || item.digest?.title || item.title || localizedText('ui_de4a89afe0702d'))}</strong><small>{displayLabel(item.digest?.question || item.last_user_message || localizedText('ui_5bce9183313126'))}</small></span><span className={styles.continue}>{localizedText('ui_41e2f6b281539c')}</span></Link></li>)}</ul>
        </section>}

        {/* 更新时间 */}
        <div className="mt-6 text-center text-sm text-neutral-500">
          {localizedText('ui_04089089ec575a')}{displayLabel(new Date(profile.updated_at).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }))} {localizedText('ui_9cfd41a5cbabe9')}</div>
      </div>
    </main>
  );
}
