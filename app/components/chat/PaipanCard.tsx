'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { Paipan, Wuxing } from '@/app/lib/chat/types';
import { ComponentType } from 'react';

export function PaipanCard({
  paipan,
  WuxingBadge,
  WuxingBar,
  getWuxing,
  colorClasses,
}: {
  paipan: Paipan;
  WuxingBadge: ComponentType<{ char: string }>;
  WuxingBar: ComponentType<{ name: Wuxing; percent: number }>;
  getWuxing: (char: string) => Wuxing | null;
  colorClasses: (el: Wuxing, type: 'text' | 'border') => string;
}) {
  return (
    <div className="rounded-3xl border border-[rgba(142,129,116,0.15)] bg-[#fffbf7] p-6 space-y-6 shadow-sm">
      {/* 四柱表格 */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-[#c93b3a]">{localizedText('ui_1b9f2241133aa7')}</h4>
        <div className="grid grid-cols-5 text-center text-sm font-semibold text-neutral-900">
          <div className="text-left text-neutral-700">{localizedText('ui_ab033612a2daa6')}</div>
          <div>{localizedText('ui_62ef900a8f5d5b')}</div>
          <div>{localizedText('ui_1625179badc027')}</div>
          <div>{localizedText('ui_85217f7aff7784')}</div>
          <div>{localizedText('ui_7d58b6422caced')}</div>
        </div>
        <div className="grid grid-cols-5 gap-y-2 rounded-2xl border border-[rgba(142,129,116,0.15)] p-3">
          <div className="flex items-center text-sm font-medium text-neutral-700">{localizedText('ui_3a26f883db0d25')}</div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.year?.[0] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.month?.[0] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.day?.[0] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.hour?.[0] || ''} /></div>

          <div className="flex items-center text-sm font-medium text-neutral-700">{localizedText('ui_dad984de906398')}</div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.year?.[1] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.month?.[1] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.day?.[1] || ''} /></div>
          <div className="flex items-center justify-center"><WuxingBadge char={paipan.four_pillars.hour?.[1] || ''} /></div>
        </div>
        <p className="text-xs text-neutral-600">
          {localizedText('ui_4c243cde329dd1')}</p>
      </div>

      {/* 五行概览 */}
      {/* <div className="space-y-3">
        <h4 className="text-sm font-bold text-red-900">五行概览</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['木', '火', '土', '金', '水'] as Wuxing[]).map((el) => (
            <WuxingBar key={el} name={el} percent={guessPercent(el)} />
          ))}
        </div>
      </div> */}

      {/* 大运 */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-[#c93b3a]">{localizedText('ui_b74aef61016972')}</h4>
        <div className="mt-1 flex gap-3 overflow-x-auto pb-2">
          {paipan.dayun.map((d, i) => {
            const pillar = d.pillar?.join('') || '';
            const gan = pillar?.[0] || '';
            const el = getWuxing(gan) || '火';
            return (
              <div
                key={i}
                className={`shrink-0 rounded-2xl border ${colorClasses(el, 'border')} bg-white px-4 py-3 text-xs text-neutral-900 min-w-[180px] shadow-sm`}
              >
                <div>{localizedText('ui_0efe261604943c')}<span className={`${colorClasses(el, 'text')} font-semibold`}>{d.age}</span></div>
                <div className="mt-0.5">{localizedText('ui_03e538115e5cb3')}<span className={`${colorClasses(el, 'text')} font-semibold`}>{d.start_year}</span></div>
                <div className="mt-1">{localizedText('ui_0a7ef49ab4d912')}<span className={`font-bold ${colorClasses(el, 'text')}`}>{displayLabel(pillar || '—')}</span></div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
