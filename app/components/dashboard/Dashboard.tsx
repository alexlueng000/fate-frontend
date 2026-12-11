'use client';
import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';

import { Card as UiCard } from '@/app/components/ui';


import { ReactNode } from 'react';
import { WuxingRadar, DayunTimeline, MetricCard } from '@/app/components/charts';
import { PillarCard } from '@/app/components/cultural';

interface Pillar {
  gan: string;
  zhi: string;
  gan_wuxing: string;
  zhi_wuxing: string;
}

interface FourPillars {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar;
}

interface DayunItem {
  age_start: number;
  age_end: number;
  ganzhi: string;
  start_year: number;
  end_year: number;
}

interface Paipan {
  four_pillars: FourPillars;
  dayun?: DayunItem[];
  wuxing_count?: Record<string, number>;
  day_master?: string;
  day_master_strength?: string;
}

interface DashboardProps {
  paipan: Paipan | null;
  currentAge?: number;
  children?: ReactNode;
}

export default function Dashboard({ paipan, currentAge = 30, children }: DashboardProps) {
  if (!paipan) {
    return (
      <UiCard className="card p-8 text-center">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[var(--color-bg-elevated)] flex items-center justify-center text-2xl">
          🔮
        </div>
        <p className="text-[var(--color-text-secondary)]">{localizedText('ui_d0467c27b829e4')}</p>
      </UiCard>
    );
  }

  const { four_pillars, dayun, wuxing_count, day_master, day_master_strength } = paipan;

  const wuxingData = wuxing_count
    ? Object.entries(wuxing_count).map(([element, value]) => ({
        element,
        value: Math.round((value / Object.values(wuxing_count).reduce((a, b) => a + b, 0)) * 100),
        fullMark: 100,
      }))
    : [
        { element: '木', value: 20, fullMark: 100 },
        { element: '火', value: 25, fullMark: 100 },
        { element: '土', value: 20, fullMark: 100 },
        { element: '金', value: 15, fullMark: 100 },
        { element: '水', value: 20, fullMark: 100 },
      ];

  return (
    <div className="space-y-6">
      {/* 四柱命盘 */}
      <UiCard className="card p-4">
        <h3 className="text-sm font-medium text-[var(--color-gold)] mb-4">{localizedText('ui_e96ea823dbd3ec')}</h3>
        <div className="grid grid-cols-4 gap-3">
          <PillarCard pillar={four_pillars.year} label={localizedText('ui_a414cdfcb7ca1b')} />
          <PillarCard pillar={four_pillars.month} label={localizedText('ui_d52437338764c8')} />
          <PillarCard pillar={four_pillars.day} label={localizedText('ui_c8b5087177c36f')} highlight />
          <PillarCard pillar={four_pillars.hour} label={localizedText('ui_c46edd1dbd7f56')} />
        </div>
      </UiCard>

      {/* 指标卡片 + 五行雷达图 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <MetricCard
            title={localizedText('ui_fe520ad4b6f767')}
            value={day_master || four_pillars.day.gan}
            subtitle={localizedFormat('ui_f38b8c66f84dc0', { value0: four_pillars.day.gan_wuxing })}
            color={four_pillars.day.gan_wuxing as 'wood' | 'fire' | 'earth' | 'metal' | 'water'}
          />
          <MetricCard
            title={localizedText('ui_c5c0c52152cb5e')}
            value={day_master_strength || localizedText('ui_e0f44a593dc4ff')}
            subtitle={localizedText('ui_7685b40474a810')}
            color="gold"
          />
        </div>
        <UiCard className="card p-4">
          <h3 className="text-sm font-medium text-[var(--color-gold)] mb-2">{localizedText('ui_3de59c6f63889b')}</h3>
          <WuxingRadar data={wuxingData} />
        </UiCard>
      </div>

      {/* 大运时间轴 */}
      {dayun && dayun.length > 0 && (
        <UiCard className="card p-4">
          <h3 className="text-sm font-medium text-[var(--color-gold)] mb-4">{localizedText('ui_553cab2a2f1f77')}</h3>
          <DayunTimeline data={dayun} currentAge={currentAge} />
        </UiCard>
      )}

      {children}
    </div>
  );
}
