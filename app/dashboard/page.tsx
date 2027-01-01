'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Loader2,
  Sun,
  ChevronRight,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';

import { Modal } from '../components/yifan/QuickView';

import { useUser, getAuthToken } from '@/app/lib/auth';
import { api } from '@/app/lib/api';
import { useHydrated } from '@/app/lib/useHydrated';
import {
  hasDisplayableConversationContent,
  historyApi,
  type ConversationListItem,
} from '@/app/lib/history/api';
import { trackEvent } from '@/app/lib/analytics/track';
import type { TodayReminder } from './components/TodayReminderCard';
import { DEFAULT_REMINDER } from './components/DailyCompanionCard';
import { FeedbackBar } from './components/FeedbackBar';
import {
  conversationHref,
  displayTitle,
  formatRelative,
} from './components/helpers';
import Ask from '../components/yifan/Ask';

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

function recentConversations(data: DashboardData) {
  const candidates = [
    ...data.baziItems.map((item) => ({ item, type: 'bazi' as const })),
    ...data.liuyaoItems.map((item) => ({ item, type: 'liuyao' as const })),
  ];

  return candidates
    .sort(
      (a, b) =>
        new Date(b.item.updated_at).getTime() -
        new Date(a.item.updated_at).getTime(),
    )
    .slice(0, 5);
}

function getDayMaster(profile: Profile | null): string | null {
  const chart = profile?.bazi_chart;
  if (!chart) return null;
  const mingpan =
    (chart.mingpan as Record<string, unknown> | undefined) ?? chart;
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
          正在准备今天的陪伴
        </div>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  if (!useHydrated()) return <LoadingView />;
  return <Dashboard key={user?.id ?? 'guest'} />;
}

function Dashboard() {
  const { user } = useUser();
  const signedIn = Boolean(user);
  const [data, setData] = useState<DashboardData>({
    profile: null,
    baziItems: [],
    liuyaoItems: [],
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminderLoading, setReminderLoading] = useState(signedIn);
  const [todayReminder, setTodayReminder] = useState<TodayReminder | null>(
    null,
  );

  useEffect(() => {
    let alive = true;
    trackEvent('dashboard_view');
    if (!signedIn) return;

    async function load() {
      setError(null);
      const token = getAuthToken();
      const headers: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      setProfileLoading(true);
      fetch(api('/profile/me'), { headers, credentials: 'include' })
        .then(async (profileResp) => {
          if (!profileResp.ok) throw new Error('档案加载失败');
          const profile = await profileResp.json();
          if (!alive) return;
          setData((current) => ({ ...current, profile }));
        })
        .catch((e) => {
          if (alive) setError(e instanceof Error ? e.message : '档案加载失败');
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
        })
        .finally(() => {
          if (alive) setReminderLoading(false);
        });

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
          if (alive) setError(e instanceof Error ? e.message : '记录加载失败');
        })
        .finally(() => {
          if (alive) setHistoryLoading(false);
        });
    }

    void load();
    return () => {
      alive = false;
    };
  }, [signedIn]);
  const recent = useMemo(() => recentConversations(data), [data]);
  const [expanded, expand] = useState(false);
  const today = todayReminder ?? DEFAULT_REMINDER;
  const time = new Date();
  const greeting =
    time.getHours() < 12
      ? '上午好'
      : time.getHours() < 18
        ? '下午好'
        : '晚上好';
  const dayMaster = getDayMaster(data.profile);

  return (
    <>
      <div className="yf">
        <div className="yf-screen">
          <div className="intro">
            <div className="hello">
              {greeting}，{user?.nickname || user?.username || '朋友'}
            </div>
            <h1>今天想聊点什么？</h1>
          </div>
          <Ask app profile={!!data.profile} />
          <button
            className="daily"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            <span>
              <Sun />
              {signedIn ? '今日提醒' : '今日提醒 · 通用'}　
              {new Intl.DateTimeFormat('zh-CN', {
                timeZone: 'Asia/Shanghai',
                month: 'long',
                day: 'numeric',
                weekday: 'long',
              }).format(time)}
            </span>
            <h2>
              {reminderLoading ? '正在准备提醒…' : today.theme || today.title}
            </h2>
            {!reminderLoading && (
              <em>
                {todayReminder || !signedIn
                  ? today.reminder?.match(/^[^。！？]+[。！？]?/)?.[0] ||
                    today.title
                  : '通用提醒 · 暂未获取个人解读'}
              </em>
            )}
            <b>
              {expanded ? '收起详情' : '查看今日详情'} <ArrowRight />
            </b>
          </button>
          {error && (
            <p role="status" className="muted">
              {error}
            </p>
          )}
          {signedIn ? (
            <>
              {' '}
              <div className="row section">
                <h2>继续上次的对话</h2>
                <Link className="muted" href="/history">
                  全部记录 <ChevronRight />
                </Link>
              </div>
              {recent.map(({ item, type }) => (
                <Link
                  key={type + item.id}
                  className="line"
                  href={conversationHref(item, type)}
                >
                  <MessageCircle />
                  <strong>{displayTitle(item, type)}</strong>
                  <span>{formatRelative(item.updated_at)}</span>
                  <ChevronRight />
                </Link>
              ))}
              {!recent.length && (
                <p className="muted">
                  {historyLoading
                    ? '正在载入记录…'
                    : '还没有对话，写下第一个问题吧。'}
                </p>
              )}
            </>
          ) : (
            <div className="row section">
              <h2>继续上次的对话</h2>
              <Link className="muted" href="/login?redirect=%2Fdashboard">
                登录查看记录 <ChevronRight />
              </Link>
            </div>
          )}
        </div>
      </div>
      {expanded && (
        <Modal title={today.theme || today.title} close={() => expand(false)}>
          <div className="yf-today">
            <p>{today.reminder}</p>
            <p>{today.closing_sentence}</p>
            {!!today.suitable_actions?.length && (
              <p>宜　{today.suitable_actions.join('、')}</p>
            )}
            {!!today.caution_actions?.length && (
              <p>留意　{today.caution_actions.join('、')}</p>
            )}
            {today.basis && (
              <details>
                <summary>提醒依据</summary>
                {today.basis}
              </details>
            )}
            {signedIn && !reminderLoading && (
              <FeedbackBar reminder={todayReminder} />
            )}
          </div>
        </Modal>
      )}
      {signedIn && (
        <div className="yf-screen">
          <details>
            <summary className="cursor-pointer">你的出生信息</summary>
            {data.profile ? (
              <>
                <p>
                  {data.profile.display_info ||
                    [
                      data.profile.birth_date,
                      data.profile.birth_time?.slice(0, 5),
                      data.profile.birth_location,
                    ].join(' · ')}{' '}
                  {dayMaster && '日主 ' + dayMaster}
                </p>
                <Link href="/profile/edit?returnTo=/dashboard">
                  查看与编辑档案
                </Link>
              </>
            ) : profileLoading ? (
              '正在读取档案…'
            ) : (
              <Link href="/profile/create">添一份出生档案</Link>
            )}
          </details>
          <nav className="yf-service-links" aria-label="解读服务">
            <Link href="/pricing">查看问答与报告样例</Link>
            <Link href="/history">继续已有问答</Link>
            <Link href="/membership">专项报告与我的权益</Link>
          </nav>
        </div>
      )}
    </>
  );
}
