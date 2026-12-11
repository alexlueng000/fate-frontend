'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Users,
  MessageSquare,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  UserCheck,
  Target,
  Repeat,
  Activity
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { api } from '@/app/lib/api';

interface OverviewData {
  users: {
    total: number;
    today: number;
    this_week: number;
    this_month: number;
    active_7d: number;
  };
  conversations: {
    total: number;
    today: number;
  };
  messages: {
    total: number;
    tokens_used: number;
  };
  feedbacks: {
    pending: number;
  };
  rates: {
    new_user_activation: number;
    first_read_followup: number;
    retention_7d: number;
    paid_conversion: number;
    samples: {
      new_users: number;
      interpreted_conversations: number;
      retention_cohort: number;
      paid_users: number;
    };
  };
}

interface TrendData {
  date: string;
  count: number;
}

interface SourceData {
  source: string;
  label: string;
  count: number;
  [key: string]: string | number;
}

// Use design system colors for pie chart
const PIE_COLORS = [
  'var(--color-primary)',
  'var(--color-gold)',
  'var(--color-mist-deep)',
  'var(--color-text-secondary)',
  'var(--color-text-muted)'
];

// Primary metric card - larger, more prominent
function PrimaryMetric({
  title,
  value,
  subValue,
  icon: Icon
}: {
  title: string;
  value: number | string;
  subValue?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-gold)] opacity-80" />
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)]">
          <Icon className="w-5 h-5 text-[var(--color-primary)]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[var(--color-text-muted)] mb-1">{displayLabel(title)}</p>
          <p
            className="text-4xl font-medium text-[var(--color-text-primary)] mb-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {displayLabel(typeof value === 'number' ? value.toLocaleString() : value)}
          </p>
          {subValue && (
            <p className="text-sm text-[var(--color-text-secondary)]">{displayLabel(subValue)}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Secondary metric - compact, list-style
function SecondaryMetric({
  label,
  value,
  icon: Icon,
  hint
}: {
  label: string;
  value: number | string;
  icon?: React.ElementType;
  hint?: string;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-[var(--color-bg-alt)]">
      {Icon && (
        <div className="w-8 h-8 rounded flex items-center justify-center bg-[var(--color-bg-alt)] flex-shrink-0">
          <Icon className="w-4 h-4 text-[var(--color-text-muted)]" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[var(--color-text-secondary)]">{displayLabel(label)}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-[var(--color-text-hint)]">{displayLabel(hint)}</p>}
      </div>
      <p className="text-lg font-medium text-[var(--color-text-primary)] tabular-nums">
        {displayLabel(typeof value === 'number' ? value.toLocaleString() : value)}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [usersTrend, setUsersTrend] = useState<TrendData[]>([]);
  const [usersSource, setUsersSource] = useState<SourceData[]>([]);
  const [convTrend, setConvTrend] = useState<TrendData[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    setError(null);

    try {
      const token = localStorage.getItem('auth_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const [overviewRes, trendRes, sourceRes, convRes] = await Promise.all([
        fetch(api('/admin/stats/overview'), { headers }),
        fetch(api('/admin/stats/users/trend?period=30d'), { headers }),
        fetch(api('/admin/stats/users/source'), { headers }),
        fetch(api('/admin/stats/conversations/trend?period=7d'), { headers }),
      ]);

      if (!overviewRes.ok) {
        if (overviewRes.status === 401 || overviewRes.status === 403) {
          router.push('/login?redirect=/admin/dashboard');
          return;
        }
        throw new Error(localizedText('ui_200d3e4e0e6d7f'));
      }

      const [overviewData, trendData, sourceData, convData] = await Promise.all([
        overviewRes.json(),
        trendRes.json(),
        sourceRes.json(),
        convRes.json(),
      ]);

      setOverview(overviewData);
      setUsersTrend(trendData.data || []);
      setUsersSource(sourceData.data || []);
      setConvTrend(convData.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : localizedText('ui_d1d044826a45ef'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // Check admin permission
    try {
      const raw = sessionStorage.getItem('me');
      if (!raw) {
        router.push('/login?redirect=/admin/dashboard');
        return;
      }
      const user = JSON.parse(raw);
      if (!user || !user.is_admin) {
        router.push('/login?redirect=/admin/dashboard');
        return;
      }
    } catch {
      router.push('/login?redirect=/admin/dashboard');
      return;
    }

    fetchData();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div
          className="w-8 h-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin"
          role="status"
          aria-label={localizedText('ui_d04fcbda737fc0')}
        />
        <span className="sr-only">{localizedText('ui_9dc0825fba5422')}</span>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--color-primary)_7%,transparent),transparent_34%)] pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 rounded-2xl border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_88%,transparent)] p-5 shadow-sm backdrop-blur">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {localizedText('ui_572cf45ba43634')}</Link>
            <div>
              <h1
                className="text-2xl font-medium text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {localizedText('ui_91aaf184cfc17f')}</h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                {localizedText('ui_b89cd8c967fd5b')}</p>
            </div>
          </div>
          <UiButton variant="secondary"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2 rounded-xl px-4 py-2"
            aria-live="polite"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {displayLabel(refreshing ? localizedText('ui_3af7e5489e61ea') : localizedText('ui_aee88743413144'))}
          </UiButton>
        </div>

        {error && (
          <UiCard
            className="card p-4 mb-6 border border-[var(--color-primary)] bg-[var(--color-bg-elevated)]"
            role="alert"
            aria-live="assertive"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[var(--color-primary)] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[var(--color-text-primary)] mb-1">{localizedText('ui_e37421ff5c9e9d')}</p>
                <p className="text-sm text-[var(--color-text-secondary)]">{displayLabel(error)}</p>
              </div>
            </div>
          </UiCard>
        )}

        {overview && (
          <>
            {/* Primary Metrics - 2 column grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <PrimaryMetric
                title={localizedText('ui_cff721b434fe80')}
                value={overview.users.total}
                subValue={localizedFormat('ui_9a7f54ba3fc227', { value0: overview.users.today })}
                icon={Users}
              />
              <PrimaryMetric
                title={localizedText('ui_f81ca0d077c006')}
                value={overview.conversations.total}
                subValue={localizedFormat('ui_9a7f54ba3fc227', { value0: overview.conversations.today })}
                icon={MessageSquare}
              />
            </div>

            <p className="mb-4 text-sm text-[var(--color-text-secondary)]">{localizedText('ui_8383b5d5c4cca5')}</p>

            {/* Secondary Metrics - Compact list in card */}
            <UiCard className="card rounded-2xl p-6 mb-6 border border-[var(--color-border)] shadow-sm">
              <h3
                className="text-base font-medium text-[var(--color-text-primary)] mb-4"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {localizedText('ui_5c9071894b0964')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
                <SecondaryMetric
                  label={localizedText('ui_0bc0522123c0a7')}
                  value={overview.users.active_7d}
                  icon={TrendingUp}
                />
                <SecondaryMetric
                  label={localizedText('ui_55c71e2d003b69')}
                  value={overview.feedbacks.pending}
                  icon={AlertCircle}
                />
                <SecondaryMetric
                  label={localizedText('ui_850abdc8202731')}
                  value={overview.rates.samples.new_users ? `${overview.rates.new_user_activation.toFixed(2)}%` : localizedText('ui_85393669631015')}
                  icon={UserCheck}
                  hint={localizedFormat('ui_f04518715c8e71', { value0: overview.rates.samples.new_users })}
                />
                <SecondaryMetric
                  label={localizedText('ui_869682b5713bb5')}
                  value={overview.rates.samples.interpreted_conversations ? `${overview.rates.first_read_followup.toFixed(2)}%` : localizedText('ui_85393669631015')}
                  icon={Target}
                  hint={localizedFormat('ui_73974e50918387', { value0: overview.rates.samples.interpreted_conversations })}
                />
                <SecondaryMetric
                  label={localizedText('ui_0a8c80915e4fbb')}
                  value={overview.rates.samples.retention_cohort ? `${overview.rates.retention_7d.toFixed(2)}%` : localizedText('ui_85393669631015')}
                  icon={Repeat}
                  hint={localizedFormat('ui_1154aac85af185', { value0: overview.rates.samples.retention_cohort })}
                />
                <SecondaryMetric
                  label={localizedText('ui_ccf8f782a1ab4d')}
                  value={overview.users.total ? `${overview.rates.paid_conversion.toFixed(2)}%` : localizedText('ui_85393669631015')}
                  icon={Activity}
                  hint={localizedFormat('ui_325526dae49637', { value0: overview.rates.samples.paid_users })}
                />
                <SecondaryMetric
                  label={localizedText('ui_83a68fafcd5e62')}
                  value={overview.users.this_week}
                />
                <SecondaryMetric
                  label={localizedText('ui_dc13eebe5e87c8')}
                  value={overview.users.this_month}
                />
                <SecondaryMetric
                  label={localizedText('ui_ed7b6446190010')}
                  value={overview.messages.total}
                />
              </div>
            </UiCard>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* User Registration Trend */}
              <UiCard className="card rounded-2xl p-6 border border-[var(--color-border)] shadow-sm">
                <h3
                  className="text-base font-medium text-[var(--color-text-primary)] mb-4"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {localizedText('ui_03a042aeb3bc1f')}</h3>
                <div className="h-64" role="img" aria-label={localizedText('ui_a1b35be30ecc6c')}>
                  {usersTrend.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={usersTrend}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--color-border)"
                          strokeOpacity={0.5}
                        />
                        <XAxis
                          dataKey="date"
                          tick={{
                            fontSize: 12,
                            fill: 'var(--color-text-muted)'
                          }}
                          tickFormatter={(value) => value.slice(5)}
                          stroke="var(--color-border)"
                        />
                        <YAxis
                          tick={{
                            fontSize: 12,
                            fill: 'var(--color-text-muted)'
                          }}
                          stroke="var(--color-border)"
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--color-bg-elevated)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: 'var(--shadow-md)',
                            color: 'var(--color-text-primary)'
                          }}
                          labelStyle={{
                            color: 'var(--color-text-secondary)',
                            fontSize: '12px'
                          }}
                          labelFormatter={(value) => localizedFormat('ui_f3f5748eba93e1', { value0: value })}
                        />
                        <Line
                          type="monotone"
                          dataKey="count"
                          stroke="var(--color-primary)"
                          strokeWidth={2}
                          dot={{
                            fill: 'var(--color-primary)',
                            strokeWidth: 0,
                            r: 3
                          }}
                          activeDot={{ r: 5 }}
                          name="新增用户"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-[var(--color-text-hint)]">
                      {localizedText('ui_497c85690c4cc0')}</div>
                  )}
                </div>
              </UiCard>

              {/* User Source Distribution */}
              <UiCard className="card rounded-2xl p-6 border border-[var(--color-border)] shadow-sm">
                <h3
                  className="text-base font-medium text-[var(--color-text-primary)] mb-4"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {localizedText('ui_8f1f9f69ab9e43')}</h3>
                <div className="h-64" role="img" aria-label={localizedText('ui_7c6856337632e9')}>
                  {usersSource.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={usersSource}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          innerRadius={58}
                          outerRadius={88}
                          paddingAngle={2}
                          fill="var(--color-primary)"
                          dataKey="count"
                        >
                          {usersSource.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={PIE_COLORS[index % PIE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--color-bg-elevated)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: 'var(--shadow-md)',
                            color: 'var(--color-text-primary)'
                          }}
                          formatter={(value, _name, props) => {
                            const data = props.payload as SourceData;
                            return [value, data.label];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-[var(--color-text-hint)]">
                      {localizedText('ui_497c85690c4cc0')}</div>
                  )}
                </div>
                {usersSource.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
                    {usersSource.map((item, index) => {
                      const total = usersSource.reduce((sum, row) => sum + row.count, 0);
                      return (
                        <div key={item.source} className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                          <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[index % PIE_COLORS.length] }} />
                          <span>{displayLabel(item.label)}</span>
                          <span className="font-medium text-[var(--color-text-primary)]">{displayLabel(total ? ((item.count / total) * 100).toFixed(1) : '0.0')}%</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </UiCard>
            </div>

            {/* Charts Row 2 */}
            <UiCard className="card rounded-2xl p-6 border border-[var(--color-border)] shadow-sm">
              <h3
                className="text-base font-medium text-[var(--color-text-primary)] mb-4"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {localizedText('ui_7b4d6b46b2448a')}</h3>
              <div className="h-64" role="img" aria-label={localizedText('ui_cd6f925c696849')}>
                {convTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={convTrend}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                        strokeOpacity={0.5}
                      />
                      <XAxis
                        dataKey="date"
                        tick={{
                          fontSize: 12,
                          fill: 'var(--color-text-muted)'
                        }}
                        tickFormatter={(value) => value.slice(5)}
                        stroke="var(--color-border)"
                      />
                      <YAxis
                        tick={{
                          fontSize: 12,
                          fill: 'var(--color-text-muted)'
                        }}
                        stroke="var(--color-border)"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--color-bg-elevated)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          boxShadow: 'var(--shadow-md)',
                          color: 'var(--color-text-primary)'
                        }}
                        labelStyle={{
                          color: 'var(--color-text-secondary)',
                          fontSize: '12px'
                        }}
                        labelFormatter={(value) => localizedFormat('ui_f3f5748eba93e1', { value0: value })}
                      />
                      <Bar
                        dataKey="count"
                        fill="var(--color-gold)"
                        radius={[2, 2, 0, 0]}
                        name="对话数"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-[var(--color-text-hint)]">
                    {localizedText('ui_497c85690c4cc0')}</div>
                )}
              </div>
            </UiCard>
          </>
        )}
      </div>
    </main>
  );
}
