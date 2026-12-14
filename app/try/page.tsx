'use client';
import TimeCorrectionNotice from '@/app/components/chat/TimeCorrectionNotice';
import type { TimeCorrectionInfo } from '@/app/lib/chat/types';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard, Modal as UiModal } from '@/app/components/ui';


import { useEffect, useState, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  ArrowLeft,
  UserPlus,
  Info,
  ChevronRight,
} from 'lucide-react';
import { api, postJSON } from '@/app/lib/api';
import { trySSE } from '@/app/lib/chat/sse';
import Markdown from '@/app/components/Markdown';

// Types
interface FourPillars {
  year: string[];
  month: string[];
  day: string[];
  hour: string[];
}

interface DayunItem {
  age: number;
  start_year: number;
  pillar: string[];
}

interface Paipan extends TimeCorrectionInfo {
  four_pillars: FourPillars;
  dayun: DayunItem[];
}

// 五行映射
const WUXING_MAP: Record<string, string> = {
  '甲': '木', '乙': '木',
  '丙': '火', '丁': '火',
  '戊': '土', '己': '土',
  '庚': '金', '辛': '金',
  '壬': '水', '癸': '水',
  '寅': '木', '卯': '木',
  '巳': '火', '午': '火',
  '辰': '土', '戌': '土', '丑': '土', '未': '土',
  '申': '金', '酉': '金',
  '亥': '水', '子': '水',
};

function TryPageContent() {
  const searchParams = useSearchParams();

  const [paipan, setPaipan] = useState<Paipan | null>(null);
  const [aiContent, setAiContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const hasStartedRef = useRef(false);

  const startAnalysis = useCallback(async () => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    const gender = searchParams.get('gender') || '男';
    const calendar = searchParams.get('calendar') || 'gregorian';
    const birthDate = searchParams.get('birth_date');
    const birthTime = searchParams.get('birth_time')?.slice(0, 5);
    const birthplace = searchParams.get('birthplace') || '';

    if (!birthDate || !birthTime) {
      setError(localizedText('ui_55badd6c726ebc'));
      return;
    }

    try {
      // 1. Calculate Paipan
      const paipanRes = await postJSON<{ mingpan: Paipan; error?: string }>(api('/bazi/calc_paipan'), {
        gender,
        calendar,
        birth_date: birthDate,
        birth_time: birthTime,
        birthplace,
        city_id: searchParams.get('city_id') || undefined,
        fold: searchParams.get('fold') === '0' ? 0 : searchParams.get('fold') === '1' ? 1 : undefined,
        equation_of_time: searchParams.get('equation_of_time') === 'true',
        use_true_solar: searchParams.get('use_true_solar') !== 'false',
        leap_month: searchParams.get('leap_month') === 'true',
      });

      if (paipanRes?.error) throw new Error(paipanRes.error);
      if (!paipanRes?.mingpan) {
        throw new Error(localizedText('ui_f2d72cb517c859'));
      }

      setPaipan(paipanRes.mingpan);

      // 2. Start AI Analysis
      setIsStreaming(true);
      abortRef.current = new AbortController();

      await trySSE(
        api('/chat/start'),
        {
          paipan: {
            gender,
            solar_date: paipanRes.mingpan.solar_date,
            four_pillars: paipanRes.mingpan.four_pillars,
            dayun: paipanRes.mingpan.dayun,
          },
        },
        (text) => {
          setAiContent(text);
        },
        undefined,
        { signal: abortRef.current.signal }
      );

      setIsStreaming(false);
      // Show register modal after streaming completes
      setTimeout(() => setShowRegisterModal(true), 2000);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError((err as Error).message || localizedText('ui_4393ad2ee3e386'));
      }
      setIsStreaming(false);
    }
  }, [searchParams]);

  useEffect(() => {
    startAnalysis();

    return () => {
      abortRef.current?.abort();
    };
  }, [startAnalysis]);

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <UiCard className="card p-8 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center mx-auto mb-4">
            <Info className="w-8 h-8 text-[var(--color-primary)]" />
          </div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            {localizedText('ui_3f6c407778bda3')}</h2>
          <p className="text-[var(--color-text-secondary)] mb-6">{displayLabel(error)}</p>
          <Link href="/" className="btn btn-primary">
            {localizedText('ui_d66f4359dae371')}</Link>
        </UiCard>
      </main>
    );
  }

  return (
    <main className="min-h-screen relative">
      {/* Noise Overlay */}
      <div className="noise-overlay" />

      {/* Top Banner */}
      <div className="sticky top-0 z-50 glass border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-1 sm:gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">{localizedText('ui_d66f4359dae371')}</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
            <Sparkles className="w-4 h-4 text-[var(--color-gold)] flex-shrink-0" />
            <span className="text-[var(--color-text-muted)]">{localizedText('ui_6b45d20972a3a8')}</span>
          </div>
          <Link
            href="/register"
            className="btn btn-secondary text-xs sm:text-sm py-1 sm:py-1.5 px-2 sm:px-4"
          >
            <UserPlus className="w-4 h-4" />
            <span className="hidden sm:inline">{localizedText('ui_679e917b16ef72')}</span>
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {/* Dashboard Section */}
        <section className="mb-6 sm:mb-8">
          {/* Four Pillars Card */}
          <UiCard className="card p-3 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-[var(--color-gold)] mb-3 sm:mb-4 flex items-center gap-2 whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
              <span className="w-1 h-5 bg-[var(--color-gold)] rounded-full flex-shrink-0" />
              {localizedText('ui_e96ea823dbd3ec')}</h2>

            <TimeCorrectionNotice info={paipan} />
            {paipan ? (
              <div className="grid grid-cols-4 gap-1 sm:gap-4">
                {(['year', 'month', 'day', 'hour'] as const).map((key, idx) => {
                  const labels = [localizedText('ui_a414cdfcb7ca1b'), localizedText('ui_d52437338764c8'), localizedText('ui_c8b5087177c36f'), localizedText('ui_c46edd1dbd7f56')];
                  const pillar = paipan.four_pillars[key];
                  return (
                    <div key={key} className="text-center">
                      <div className="text-[10px] sm:text-xs text-[var(--color-text-muted)] mb-1 sm:mb-2">{displayLabel(labels[idx])}</div>
                      <div className="space-y-1 sm:space-y-2">
                        <PillarChar char={pillar[0]} />
                        <PillarChar char={pillar[1]} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 sm:gap-4">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="text-center">
                    <div className="h-3 w-6 sm:h-4 sm:w-8 mx-auto mb-1 sm:mb-2 bg-[var(--color-bg-hover)] rounded animate-pulse" />
                    <div className="space-y-1 sm:space-y-2">
                      <div className="h-10 w-10 sm:h-16 sm:w-16 mx-auto bg-[var(--color-bg-hover)] rounded-lg sm:rounded-xl animate-pulse" />
                      <div className="h-10 w-10 sm:h-16 sm:w-16 mx-auto bg-[var(--color-bg-hover)] rounded-lg sm:rounded-xl animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Dayun Timeline */}
            {paipan && paipan.dayun && paipan.dayun.length > 0 && (
              <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-[var(--color-border)]">
                <h3 className="text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] mb-2 sm:mb-4 whitespace-nowrap">{localizedText('ui_553cab2a2f1f77')}</h3>
                <div className="flex gap-1.5 sm:gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                  {paipan.dayun.slice(0, 8).map((dy, idx) => (
                    <div
                      key={idx}
                      className="flex-shrink-0 text-center p-1.5 sm:p-3 rounded-lg sm:rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] min-w-[50px] sm:min-w-[80px]"
                    >
                      <div className="text-[10px] sm:text-xs text-[var(--color-text-hint)] mb-0.5 sm:mb-1">{dy.age}{localizedText('ui_477edfd0bd570f')}</div>
                      <div className="text-sm sm:text-lg font-semibold text-[var(--color-text-primary)]">
                        {displayLabel(dy.pillar[0])}{displayLabel(dy.pillar[1])}
                      </div>
                      <div className="text-[10px] sm:text-xs text-[var(--color-text-muted)] mt-0.5 sm:mt-1">{dy.start_year}{localizedText('ui_62ef900a8f5d5b')}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </UiCard>
        </section>

        {/* AI Analysis Section */}
        <section className="card p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold text-[var(--color-gold)] mb-3 sm:mb-4 flex items-center gap-2 whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
            <span className="w-1 h-5 bg-[var(--color-gold)] rounded-full flex-shrink-0" />
            {localizedText('ui_a0d64fda9fee17')}{isStreaming && (
              <span className="ml-2 flex items-center gap-1 text-sm font-normal text-[var(--color-text-muted)]">
                <span className="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-pulse" />
                {localizedText('ui_0406d4e6daa5ad')}</span>
            )}
          </h2>

          <div className="msg-md min-h-[150px] sm:min-h-[200px]">
            {aiContent ? (
              <Markdown content={aiContent} />
            ) : (
              <div className="space-y-3">
                <div className="h-4 bg-[var(--color-bg-hover)] rounded w-3/4 animate-pulse" />
                <div className="h-4 bg-[var(--color-bg-hover)] rounded w-full animate-pulse" />
                <div className="h-4 bg-[var(--color-bg-hover)] rounded w-5/6 animate-pulse" />
                <div className="h-4 bg-[var(--color-bg-hover)] rounded w-2/3 animate-pulse" />
              </div>
            )}
          </div>

          {/* CTA after content */}
          {!isStreaming && aiContent && (
            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-[var(--color-border)]">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left">
                  <p className="text-sm sm:text-base text-[var(--color-text-secondary)]">
                    {localizedText('ui_de54c5be7bc807')}</p>
                  <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
                    {localizedText('ui_04d22920847e75')}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                  <Link href="/register" className="btn btn-primary text-sm sm:text-base">
                    <UserPlus className="w-4 h-4" />
                    {localizedText('ui_679e917b16ef72')}</Link>
                  <Link href="/login" className="btn btn-secondary text-sm sm:text-base">
                    {localizedText('ui_3886120346cc43')}</Link>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Register Modal */}
      {showRegisterModal && (
        <UiModal open bare onClose={() => setShowRegisterModal(false)} title={localizedText('ui_edffa0507d12dd')} size="md">

          <UiCard className="relative card p-6 sm:p-8 max-w-md w-full animate-scale-in">
            <div className="text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-gold)] flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)] mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                {localizedText('ui_d9c1d7b33d78c0')}</h3>
              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-4 sm:mb-6">
                {localizedText('ui_34f983750c81eb')}</p>
              <div className="space-y-2 sm:space-y-3">
                <Link href="/register" className="btn btn-primary w-full py-2.5 sm:py-3 text-sm sm:text-base">
                  <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                  {localizedText('ui_c26a270aa648f8')}<ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </Link>
                <Link href="/login" className="btn btn-ghost w-full py-2.5 sm:py-3 text-sm sm:text-base">
                  {localizedText('ui_fa458119ee69a9')}</Link>
                <UiButton variant="plain"
                  onClick={() => setShowRegisterModal(false)}
                  className="text-xs sm:text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors"
                >
                  {localizedText('ui_99845832ed7f16')}</UiButton>
              </div>
            </div>
          </UiCard>
        </UiModal>
      )}
    </main>
  );
}

// Pillar Character Component
function PillarChar({ char }: { char: string }) {
  const wuxing = WUXING_MAP[char];
  const colorClass = wuxing === '木' ? 'wuxing-wood'
    : wuxing === '火' ? 'wuxing-fire'
    : wuxing === '土' ? 'wuxing-earth'
    : wuxing === '金' ? 'wuxing-metal'
    : wuxing === '水' ? 'wuxing-water'
    : '';

  return (
    <div className={`w-10 h-10 sm:w-16 sm:h-16 mx-auto rounded-lg sm:rounded-xl flex flex-col items-center justify-center ${colorClass}`}>
      <span className="text-lg sm:text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
        {displayLabel(char)}
      </span>
      {wuxing && (
        <span className="text-[10px] sm:text-xs opacity-70">{displayLabel(wuxing)}</span>
      )}
    </div>
  );
}

export default function TryPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-2 border-[var(--color-gold)] border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-[var(--color-text-secondary)]">{localizedText('ui_9dc0825fba5422')}</p>
        </div>
      </main>
    }>
      <TryPageContent />
    </Suspense>
  );
}
