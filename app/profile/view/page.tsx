'use client';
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
          setError('未登录');
          return;
        }

        const response = await fetch(api('/profile/me'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('获取档案失败');
        }

        const data = await response.json();
        setProfile(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '获取档案失败');
      } finally {
        setFetching(false);
      }
    };

    fetchProfile();
  }, [loading]);

  if (loading || fetching) {
    return (
      <div className="min-h-full bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-neutral-600">加载中...</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-full bg-[var(--color-bg)] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error || '档案不存在'}</div>
          <UiButton variant="plain"
            onClick={() => router.push('/chat')}
            className="px-6 py-2 rounded-xl bg-[var(--color-primary)] text-white hover:bg-[#8c2b2b] transition-colors"
          >
            返回
          </UiButton>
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
          <div><p className="mb-2 text-sm text-[var(--color-text-secondary)]">关于你，从这里慢慢了解</p><h1 className="font-serif text-3xl font-medium text-[var(--color-text-primary)]">我的命盘</h1><p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">你的出生资料、命盘与聊过的话，都可以从这里找回。</p></div>
          <div className="flex flex-wrap gap-2">
            <UiButton variant="plain"
              onClick={() => router.push('/profile/edit?returnTo=/profile/view')}
              className="px-5 py-2.5 rounded-xl border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 transition-colors font-medium"
            >
              修改资料
            </UiButton>
            <UiButton variant="plain"
              onClick={() => router.push('/chat')}
              className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] text-white hover:bg-[#8c2b2b] transition-colors font-medium"
            >
              继续聊
            </UiButton>
          </div>
        </div>

        {paipan ? <PaipanResult
          key={JSON.stringify(paipan)}
          chart={paipan}
          profileId={profile.id}
          compact
          birth={{ gender: profile.gender === 'male' ? '男' : '女', calendar: profile.calendar_type === 'solar' ? 'gregorian' : 'lunar', birthDate: String(profile.birth_date), birthTime: String(profile.birth_time), birthplace: profile.birth_location }}
          reportLabel="查看完整命理报告"
          onReport={() => router.push('/report')}
        /> : <section className="border border-[var(--color-border)] p-4">
          <h2>基本信息</h2>
          <p className="my-3 text-sm">{profile.gender === 'male' ? '男' : '女'} · {profile.calendar_type === 'solar' ? '公历' : '农历'} {profile.birth_date} {profile.birth_time} · {profile.birth_location}</p>
          <p className="text-sm">这份档案的四柱信息不完整，请通过“修改资料”核对出生信息。</p>
        </section>}

        <section className={styles.report}>
          <div><h2>完整命理报告</h2><p>查看详细的性格、事业、感情与阶段分析</p><p className={styles.caption}>把解读放回生活里，看看哪些地方与你的经历相呼应。</p></div>
          <Link href="/report" className={styles.link}>查看报告 ↗</Link>
        </section>

        {recent.length > 0 && <section className={styles.recent}>
          <header><h2>最近对话</h2><Link href="/history">查看全部 ↗</Link></header>
          <p className={styles.caption}>不必每次从头说起，找到上次的话题，接着聊。</p>
          <ul>{recent.map(item => <li key={item.id}><Link href={`/chat?conv_id=${item.id}`}><span><strong>{item.digest?.custom_title || item.digest?.title || item.title || '上次的对话'}</strong><small>{item.digest?.question || item.last_user_message || '回到这段对话，看看上次聊到了哪里。'}</small></span><span className={styles.continue}>继续聊 ↗</span></Link></li>)}</ul>
        </section>}

        {/* 更新时间 */}
        <div className="mt-6 text-center text-sm text-neutral-500">
          资料更新于 {new Date(profile.updated_at).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })} · 传统文化参考，不替代现实判断
        </div>
      </div>
    </main>
  );
}
