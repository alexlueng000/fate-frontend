'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import TimeCorrectionNotice from '@/app/components/chat/TimeCorrectionNotice';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useRouteGuard } from '@/app/lib/useRouteGuard';
import { getAuthToken } from '@/app/lib/auth';
import { api } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import ReportReader from '@/app/components/report/ReportReader';
import SectionQuestion from '@/app/components/report/SectionQuestion';
import type { ReportSection } from '@/app/lib/report/sections';
import { getWuxing, wuxingColor, type Wuxing } from '@/app/components/WuXing';
import { Paipan } from '@/app/lib/chat/types';
import { parseSuggestedQuestions } from '@/app/lib/chat/parser';
import { trySSE } from '@/app/lib/chat/sse';
import { savePaipanLocal, saveConversation } from '@/app/lib/chat/storage';
import { DetailedPaipanTable } from '@/app/components/chat/DetailedPaipanTable';

interface ProfileBrief {
  id: number;
  gender: string;
  birth_date: string;
  birth_time: string;
  birth_location: string;
  display_info: string;
}

function PillarChar({ char }: { char: string }) {
  const el = getWuxing(char);
  return (
    <div className="flex flex-col items-center gap-1 leading-none">
      <span
        className="font-serif text-[28px] sm:text-3xl"
        style={{ color: wuxingColor(el) }}
      >
        {displayLabel(char || '—')}
      </span>
      {el && (
        <span className="text-[11px] text-[var(--color-text-muted)]">{displayLabel(el)}</span>
      )}
    </div>
  );
}

export default function ReportPage() {
  const router = useRouter();
  const loading = useRouteGuard(true, true);

  const [profile, setProfile] = useState<ProfileBrief | null>(null);
  const [paipan, setPaipan] = useState<Paipan | null>(null);
  const [aiReport, setAiReport] = useState<string>('');
  const [streaming, setStreaming] = useState(false);
  const [waitingForSavedReport, setWaitingForSavedReport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<ReportSection | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const reportViewTrackedRef = useRef(false);
  const summaryTrackedRef = useRef(false);

  useEffect(() => {
    if (!loading && !reportViewTrackedRef.current) {
      reportViewTrackedRef.current = true;
      trackEvent('report_view', {
        payload: { has_ai_report: Boolean(aiReport) },
      });
    }
  }, [loading, aiReport]);

  useEffect(() => {
    if (!aiReport || summaryTrackedRef.current) return;
    summaryTrackedRef.current = true;
    trackEvent('report_summary_view', {
      payload: { report_length: aiReport.length },
    });
  }, [aiReport]);

  useEffect(() => {
    if (streaming && scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [aiReport, streaming]);

  useEffect(() => {
    if (loading) return;

    const controller = new AbortController();
    const fetchData = async () => {
      setError(null);
      setWaitingForSavedReport(false);
      setSelectedSection(null);
      try {
        const token = getAuthToken();
        if (!token) {
          setError(localizedText('ui_c1f65837307903'));
          return;
        }

        const profileResp = await fetch(api('/profile/me'), {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include', signal: controller.signal,
        });

        if (!profileResp.ok) {
          throw new Error(localizedText('ui_5f8433105910f0'));
        }

        const profileData = await profileResp.json();
        if (controller.signal.aborted) return;
        if (!profileData) throw new Error(localizedText('ui_f56c42677999ce'));
        setProfile(profileData);
        setConversationId(null);
        const chart = profileData.bazi_chart;
        const mingpan = chart?.mingpan || chart;
        if (!mingpan?.four_pillars) throw new Error(localizedText('ui_406bf0cbbc3af3'));
        setPaipan(mingpan);
        savePaipanLocal(mingpan);

        if (profileData.ai_report) {
          setAiReport(profileData.ai_report);
          if (profileData.report_conversation_id) {
            setConversationId(`bazi_conv_${profileData.report_conversation_id}`);
          }
          return;
        }

        setStreaming(true);
        let convId = '';
        let finalText = '';

        try {
          await trySSE(
            api('/chat/start'),
            { personal_report: true },
            (text) => {
              finalText = text;
              setAiReport(text);
            },
            (meta) => {
              const metaObj = meta as Record<string, unknown>;
              const cid = metaObj?.conversation_id || (metaObj?.meta as Record<string, unknown>)?.conversation_id || '';
              if (cid && typeof cid === 'string') {
                convId = cid;
                setConversationId(cid);
              }
            },
            { signal: controller.signal, requireDone: true }
          );

          if (controller.signal.aborted) return;
          if (!convId || !finalText) throw new Error(localizedText('ui_25726112c5f680'));
          if (convId && finalText) {
            const savedResponse = await fetch(api('/profile/me'), {
              headers: { Authorization: `Bearer ${token}` }, credentials: 'include', signal: controller.signal,
            });
            if (!savedResponse.ok) throw new Error(localizedText('ui_36f57c0bcfbc39'));
            const saved = await savedResponse.json();
            if (controller.signal.aborted) return;
            if (!saved.ai_report || saved.report_conversation_id !== Number(convId.replace(/^bazi_conv_/, ''))) {
              throw new Error(localizedText('ui_0cd3121f2271ae'));
            }
            setAiReport(saved.ai_report);
            saveConversation(convId, [{ role: 'assistant', content: saved.ai_report }]);
          }
          setStreaming(false);
        } catch (sseError) {
          if (controller.signal.aborted) return;
          setAiReport('');
          setConversationId(null);
          // Query only: a duplicate tab waits for the existing generation;
          // an interrupted connection can recover a committed report. Never
          // send another generation request as part of automatic recovery.
          const deadline = Date.now() + 10 * 60_000;
          while (!controller.signal.aborted) {
            const statusResponse = await fetch(api('/chat/report/status'), {
              headers: { Authorization: `Bearer ${token}` }, credentials: 'include', signal: controller.signal,
            });
            if (!statusResponse.ok) break;
            const status = await statusResponse.json();
            if (status.state === 'succeeded' && status.report) {
              const freshResponse = await fetch(api('/profile/me'), {
                headers: { Authorization: `Bearer ${token}` }, credentials: 'include', signal: controller.signal,
              });
              if (!freshResponse.ok) break;
              const saved = await freshResponse.json();
              if (!saved.ai_report || saved.ai_report !== status.report) break;
              if (controller.signal.aborted) return;
              setProfile(saved);
              const savedChart = saved.bazi_chart?.mingpan || saved.bazi_chart;
              if (savedChart?.four_pillars) setPaipan(savedChart);
              setAiReport(saved.ai_report);
              const source = saved.report_conversation_id ? `bazi_conv_${saved.report_conversation_id}` : null;
              setConversationId(source);
              if (source) saveConversation(source, [{ role: 'assistant', content: saved.ai_report }]);
              setWaitingForSavedReport(false);
              setStreaming(false);
              return;
            }
            if (status.state !== 'pending' || Date.now() >= deadline) break;
            setWaitingForSavedReport(true);
            await new Promise<void>((resolve, reject) => {
              const onAbort = () => { clearTimeout(timer); reject(controller.signal.reason); };
              const timer = setTimeout(() => { controller.signal.removeEventListener('abort', onAbort); resolve(); }, 2000);
              controller.signal.addEventListener('abort', onAbort, { once: true });
            });
          }
          setWaitingForSavedReport(false);
          throw new Error(sseError instanceof Error ? sseError.message : localizedText('ui_25726112c5f680'));
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : localizedText('ui_d1d044826a45ef'));
        setStreaming(false);
      }
    };

    void fetchData();
    return () => controller.abort();
  }, [loading, retry]);

  const handleStartChat = (question?: string, source: 'primary' | 'question' = 'primary') => {
    if (!conversationId || streaming) return;
    trackEvent('report_chat_cta_click', {
      payload: { has_ai_report: Boolean(aiReport), streaming, source },
    });
    const id = conversationId.replace(/^bazi_conv_/, '');
    const query = new URLSearchParams({ conv_id: id });
    if (question) query.set('question', question);
    router.push(`/chat?${query.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-[var(--color-text-muted)] tracking-widest text-sm">{localizedText('ui_4927a53bcc886a')}</div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="text-[var(--color-primary)] mb-4">{displayLabel(error)}</div>
          <UiButton variant="primary" onClick={() => router.push('/profile/create')} className="btn btn-primary">
            {localizedText('ui_6786be6e95f655')}</UiButton>
        </div>
      </div>
    );
  }

  const pillars = paipan
    ? [
        { label: localizedText('ui_a414cdfcb7ca1b'), pillar: paipan.four_pillars.year, sublabel: localizedText('ui_f773cbdd4b7e4e') },
        { label: localizedText('ui_d52437338764c8'), pillar: paipan.four_pillars.month, sublabel: localizedText('ui_e079570c4f149f') },
        { label: localizedText('ui_c8b5087177c36f'), pillar: paipan.four_pillars.day, sublabel: localizedText('ui_c8689ca7a09d8a'), highlight: true },
        { label: localizedText('ui_c46edd1dbd7f56'), pillar: paipan.four_pillars.hour, sublabel: localizedText('ui_271452fc1d8f1d') },
      ]
    : [];
  const parsedReport = parseSuggestedQuestions(aiReport);
  const questions = parsedReport.questions.slice(0, 3);

  return (
    <div className="reading-workspace report-workspace min-h-full bg-[var(--color-bg)]" ref={scrollRef}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {/* Header */}
        <header className="mb-8 sm:mb-10">
          <h1 className="font-serif text-3xl sm:text-4xl text-[var(--color-text-primary)] mb-3 tracking-wide">
            {localizedText('ui_24faf2f821a05e')}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {displayLabel(profile?.display_info || localizedText('ui_dd3b7ab4d67fd2'))}
          </p>
        </header>

        {paipan && (
          <section aria-label={localizedText('ui_071c94ee7febfd')} className="mb-6">
            <div className="mb-3 flex items-center justify-between text-xs">
              <h2 className="font-medium tracking-widest text-[var(--color-text-secondary)]">{localizedText('ui_e96ea823dbd3ec')}</h2>
              <span className="text-[var(--color-text-muted)]">{localizedText('ui_fff4421eb873b8')}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {pillars.map(({ label, pillar, highlight }) => {
                const accent = wuxingColor(getWuxing(pillar?.[0] || ''));
                return (
                  <div
                    key={label}
                    className="relative overflow-hidden rounded-xl border px-1 py-4 text-center sm:px-3 sm:py-5"
                    style={{
                      background: `linear-gradient(155deg, color-mix(in srgb, ${accent} 12%, var(--color-bg-card)), var(--color-bg-card))`,
                      borderColor: highlight ? 'var(--color-primary)' : `color-mix(in srgb, ${accent} 25%, var(--color-border))`,
                      boxShadow: highlight ? '0 4px 18px var(--color-primary-glow)' : undefined,
                    }}
                  >
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5" style={{ background: highlight ? 'var(--color-primary)' : accent }} />
                    <p className={`mb-4 text-xs font-medium tracking-widest ${highlight ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}`}>{displayLabel(label)}</p>
                    <div className="flex justify-center gap-2 sm:gap-4">
                      {[0, 1].map(index => {
                        const char = pillar?.[index] || '';
                        const element = getWuxing(char);
                        return (
                          <div key={index} className="flex flex-col items-center gap-2">
                            <span className="font-serif text-[28px] leading-none sm:text-4xl" style={{ color: wuxingColor(element) }}>{displayLabel(char || '—')}</span>
                            <span className="rounded-full px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px]" style={{ color: wuxingColor(element), background: `color-mix(in srgb, ${wuxingColor(element)} 9%, transparent)` }}>{displayLabel(element || '—')}</span>
                          </div>
                        );
                      })}
                    </div>
                    <p className={`mt-3 text-[10px] sm:text-xs ${highlight ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}>{displayLabel(highlight ? localizedText('ui_fd87daa35eb550') : localizedText('ui_e937d7f4250761'))}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <TimeCorrectionNotice info={paipan} />

        {/* 命理解读 */}
        <section className="mb-12" aria-labelledby="reading-heading">
          <h2
            id="reading-heading"
            className="font-serif text-base font-semibold text-[var(--color-text-primary)] mb-5 tracking-wide"
          >
            {localizedText('ui_9b98b7da207671')}</h2>
          {streaming && !aiReport && (
            <div role="status" aria-live="polite" className="py-12 text-center">
              <div
                aria-hidden="true"
                className="inline-block w-7 h-7 border-[3px] border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mb-3"
              />
              <p className="text-sm text-[var(--color-text-secondary)]">
                {displayLabel(waitingForSavedReport ? localizedText('ui_725460f6d8693f') : localizedText('ui_7879991f23a9b1'))}
              </p>
            </div>
          )}
          {aiReport && <ReportReader content={aiReport} streaming={streaming} onAsk={section => {
            setSelectedSection(section);
            requestAnimationFrame(() => questionRef.current?.scrollIntoView({ block: 'center' }));
          }} />}
          <div ref={questionRef}>
            {selectedSection && <SectionQuestion key={selectedSection.id} section={selectedSection} conversationId={conversationId} onClose={() => setSelectedSection(null)} />}
          </div>
          {streaming && aiReport && (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 pt-4 border-t border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)] flex items-center gap-2"
            >
              <span
                aria-hidden="true"
                className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]"
              />
              {localizedText('ui_8e4f7e1c0b0a1b')}</div>
          )}
          {error && !aiReport && (
            <div className="py-12 text-center text-[var(--color-primary)]" role="alert">
              <p>{displayLabel(error)}</p><p className="mt-3 text-sm text-[var(--color-text-muted)]">{localizedText('ui_43699d58cf31c4')}</p>
              <UiButton variant="plain" className="reading-pill mt-4" onClick={() => setRetry(value => value + 1)}>{localizedText('ui_8ffa6cb8698188')}</UiButton>
            </div>
          )}
        </section>

        {/* CTA */}
        <div className="mb-12 border-t border-b border-[var(--color-border)] py-7">
          <h2 className="font-serif text-base font-semibold text-[var(--color-text-primary)] tracking-wide">
            {localizedText('ui_694fea96ae0e14')}</h2>
          <div className="mt-5 space-y-3">
            {questions.map((question, index) => (
              <UiButton variant="plain"
                key={question}
                type="button"
                onClick={() => handleStartChat(question, 'question')}
                disabled={streaming || !conversationId}
                className="group flex w-full min-h-12 items-start gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-card)] px-4 py-3 text-left transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/24"
              >
                <span className="font-mono text-xs leading-6 text-[var(--color-primary)] tabular-nums">
                  {displayLabel(String(index + 1).padStart(2, '0'))}
                </span>
                <span className="text-sm leading-6 text-[var(--color-text-body)]">
                  {displayLabel(question)}
                </span>
              </UiButton>
            ))}
          </div>
          <div className="mt-6 text-center">
          <UiButton variant="primary"
            onClick={() => handleStartChat()}
            disabled={streaming || !conversationId}
            className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {displayLabel(streaming ? localizedText('ui_9006dd52f23b16') : localizedText('ui_3a0925c2a8319c'))}
          </UiButton>
          <p className="mx-auto mt-3 max-w-md text-xs leading-5 text-[var(--color-text-muted)]">
            {displayLabel(aiReport && !conversationId ? localizedText('ui_00856ddb8f4f8c') : localizedText('ui_71453c2e648928'))}
          </p>
          </div>
        </div>

        {/* 专业依据 */}
        {paipan && (
          <section className="pb-10" aria-labelledby="professional-info-heading">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Basis
            </p>
            <h2
              id="professional-info-heading"
              className="mb-5 font-serif text-base font-semibold tracking-wide text-[var(--color-text-primary)]"
            >
              {localizedText('ui_c663732d2e0474')}</h2>

            <div className="space-y-3">
              <details className="group overflow-hidden rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg-card)]">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/24">
                  <div>
                    <span className="font-serif text-[15px] font-medium text-[var(--color-text-primary)]">
                      {localizedText('ui_79d259a2ff0b7c')}</span>
                    <p className="mt-1 text-xs leading-5 text-[var(--color-text-muted)]">
                      {localizedText('ui_b62f8fa2ab8198')}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[var(--color-primary)] group-open:hidden">
                    {localizedText('ui_00bd3960fea8ea')}</span>
                  <span className="hidden shrink-0 font-mono text-xs text-[var(--color-text-muted)] group-open:inline">
                    {localizedText('ui_afd4b783536b82')}</span>
                </summary>

                <div className="border-t border-[var(--color-border)] px-4 py-6 sm:px-5">
                  <section className="mb-8" aria-labelledby="four-pillars-heading">
                    <h3
                      id="four-pillars-heading"
                      className="mb-5 font-serif text-sm font-semibold tracking-wide text-[var(--color-text-primary)]"
                    >
                      {localizedText('ui_e96ea823dbd3ec')}</h3>
                    <div className="grid grid-cols-4 gap-1 sm:gap-3">
                      {pillars.map(({ label, pillar, sublabel, highlight }) => (
                        <div
                          key={label}
                          className="relative flex flex-col items-center text-center pt-3 pb-2"
                        >
                          {highlight && (
                            <div
                              aria-hidden="true"
                              className="absolute top-0 inset-x-2 h-px bg-[var(--color-primary)]"
                            />
                          )}
                          <div
                            className={`text-xs font-medium mb-4 ${
                              highlight ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
                            }`}
                          >
                            {displayLabel(label)}
                          </div>
                          <div className="flex flex-col items-center gap-3">
                            <PillarChar char={pillar?.[0] || ''} />
                            <PillarChar char={pillar?.[1] || ''} />
                          </div>
                          <div className="text-[11px] text-[var(--color-text-hint)] mt-3">
                            {displayLabel(sublabel)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <DetailedPaipanTable paipan={paipan} />
                </div>
              </details>

              {paipan.dayun && paipan.dayun.length > 0 && (
                <details className="group overflow-hidden rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg-card)]">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/24">
                    <div>
                      <span className="font-serif text-[15px] font-medium text-[var(--color-text-primary)]">
                        {localizedText('ui_4e56d59872286b')}</span>
                      <p className="mt-1 text-xs leading-5 text-[var(--color-text-muted)]">
                        {localizedText('ui_2428420e407fe2')}{paipan.dayun.length} {localizedText('ui_2f6e16137d9a74')}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[var(--color-primary)] group-open:hidden">
                      {localizedText('ui_00bd3960fea8ea')}</span>
                    <span className="hidden shrink-0 font-mono text-xs text-[var(--color-text-muted)] group-open:inline">
                      {localizedText('ui_afd4b783536b82')}</span>
                  </summary>

                  <ol className="border-t border-[var(--color-border)] divide-y divide-[var(--color-border-subtle)] px-4 py-3 sm:px-5">
                    {paipan.dayun.map((d, i) => {
                      const pillar = d.pillar?.join('') || '';
                      const gan = pillar[0] || '';
                      const zhi = pillar[1] || '';
                      const ganEl: Wuxing | null = getWuxing(gan);
                      const zhiEl: Wuxing | null = getWuxing(zhi);
                      return (
                        <li
                          key={i}
                          className="flex items-baseline gap-3 py-3 px-1"
                        >
                          <div className="w-[88px] shrink-0">
                            <div className="text-sm font-medium text-[var(--color-text-primary)] tabular-nums">
                              {d.start_year}
                            </div>
                            <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums leading-tight mt-0.5">
                              {d.age} {localizedText('ui_f5728658415258')}</div>
                          </div>
                          <div className="flex-1 flex items-baseline gap-1 font-serif">
                            <span
                              className="text-2xl"
                              style={{ color: wuxingColor(ganEl) }}
                            >
                              {displayLabel(gan || '—')}
                            </span>
                            <span
                              className="text-2xl"
                              style={{ color: wuxingColor(zhiEl) }}
                            >
                              {displayLabel(zhi || '—')}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--color-text-muted)] shrink-0 tabular-nums">
                            {displayLabel(ganEl && zhiEl ? `${ganEl}·${zhiEl}` : '')}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </details>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
