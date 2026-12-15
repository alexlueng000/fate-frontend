'use client';
import { getWuxing } from '@/app/components/WuXing';
import TimeCorrectionNotice from '@/app/components/chat/TimeCorrectionNotice';
import { displayLabel } from '@/app/lib/i18n/display';

import { stageReadingDraft } from '@/app/lib/chat/readingDraft';
import { formatMessage, t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';

import { ReadingSection, overviewSentence, readingText } from '../ReadingSection';
import styles from '../ReadingResult.module.css';
import { bindGuestAnalysis, getGuestAnalysis, initReadingChat, type GuestAnalysis } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { useUser } from '@/app/lib/auth';
import type { Paipan } from '@/app/lib/chat/types';

type AnalysisResult = {
  overview?: unknown;
  personality?: unknown;
  career?: unknown;
  relationship?: unknown;
  wealth?: unknown;
  current_phase?: unknown;
  suggestions?: unknown;
};

function suggestions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function getFourPillars(analysis: GuestAnalysis): Record<string, string[]> | null {
  const result = analysis.bazi_result as { mingpan?: { four_pillars?: Record<string, string[]> } } | null | undefined;
  return result?.mingpan?.four_pillars ?? null;
}

function getMingpan(analysis: GuestAnalysis): Paipan | null {
  const result = analysis.bazi_result as { mingpan?: unknown } | null | undefined;
  const mingpan = result?.mingpan;
  if (!mingpan || typeof mingpan !== 'object') return null;
  const candidate = mingpan as Paipan;
  if (!candidate.four_pillars || !Array.isArray(candidate.dayun)) return null;
  return candidate;
}

export default function GuestAnalysisResultPage() {
  const params = useParams<{ public_id: string }>();
  const router = useRouter();
  const { user } = useUser();
  const publicId = params.public_id;
  const [analysis, setAnalysis] = useState<GuestAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [binding, setBinding] = useState(false);
  const [bound, setBound] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const autoBindStartedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getGuestAnalysis(publicId);
        if (!cancelled) {
          setAnalysis(result);
          setBound(Boolean(result.user_id || result.bound_at));
          trackEvent('guest_analysis_result_view', {
            payload: { public_id: result.public_id, status: result.status },
          });
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : localizedText('ui_8d58e6299e8522');
          setError(message);
          trackEvent('guest_analysis_result_error', {
            payload: { public_id: publicId, error: message.slice(0, 120) },
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (publicId) void load();
    return () => {
      cancelled = true;
    };
  }, [publicId]);

  const result = (analysis?.analysis_result ?? {}) as AnalysisResult;
  const fourPillars = analysis ? getFourPillars(analysis) : null;
  const suggestionItems = useMemo(() => suggestions(result.suggestions), [result.suggestions]);
  const continuePath = `/analysis/result/${publicId}?intent=bind_continue`;

  const hasStructuredResult = analysis?.analysis_result && Object.keys(analysis.analysis_result).length > 0;

  const chapters = useMemo(() => {
    const data = (analysis?.analysis_result ?? {}) as AnalysisResult;
    return [
      ['personality', localizedText('ui_718969463605cc'), data.personality],
      ['current_phase', localizedText('ui_277fe4a6dab08f'), data.current_phase],
      ['career', localizedText('ui_4ca0243969cb9c'), data.career],
      ['relationship', localizedText('ui_ca1a90e6ada251'), data.relationship],
      ['wealth', localizedText('ui_5f78f6b08b770b'), data.wealth],
      ['overview', localizedText('ui_aba9b3b43773e8'), data.overview],
      ['markdown', localizedText('ui_5eebf65c26ab07'), analysis?.analysis_markdown],
    ] as const;
  }, [analysis]);

  const bindAndContinue = useCallback(async (section?: string) => {
    if (!analysis) return;
    setActionError(null);
    trackEvent('guest_analysis_continue_click', {
      payload: { public_id: analysis.public_id, logged_in: Boolean(user) },
    });

    if (!user) {
      const destination = section ? continuePath + '&section=' + encodeURIComponent(section) : continuePath;
      router.push('/login?redirect=' + encodeURIComponent(destination));
      return;
    }

    setBinding(true);
    try {
      if (!bound) await bindGuestAnalysis(analysis.public_id);
      setBound(true);
      trackEvent('guest_analysis_bind_success', {
        payload: { public_id: analysis.public_id },
      });
      const chapter = chapters.find(([key]) => key === section);
      const content = chapter && readingText(chapter[2]);
      if (chapter && content) {
        const intro = formatMessage('section_follow', { title: chapter[1] });
        const { conversation_id } = await initReadingChat(analysis.public_id);
        const path = stageReadingDraft(conversation_id, { title: chapter[1], content, text: intro + '\n' + content + '\n' });
        if (autoBindStartedRef.current) router.replace(path);
        else router.push(path);
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : localizedText('ui_386cb2011f6135');
      setActionError(message);
      trackEvent('guest_analysis_bind_failed', {
        payload: { public_id: analysis.public_id, error: message.slice(0, 120) },
      });
    } finally {
      setBinding(false);
    }
  }, [analysis, bound, chapters, continuePath, router, user]);

  useEffect(() => {
    if (!analysis || !user || binding || autoBindStartedRef.current) return;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('intent') !== 'bind_continue') return;
    autoBindStartedRef.current = true;
    void bindAndContinue(searchParams.get('section') || undefined);
  }, [analysis, bindAndContinue, binding, bound, user]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="flex items-center gap-3 text-[var(--color-text-secondary)]" role="status" aria-live="polite">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {localizedText('ui_630f13c2b604f4')}</div>
      </main>
    );
  }

  if (error || !analysis) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-10">
        <div className="mx-auto max-w-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6 shadow-[var(--shadow-md)]">
          <h1 className="text-xl font-medium text-[var(--color-text-primary)]">{localizedText('ui_4bf66faa5c0423')}</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(error || localizedText('ui_9ba4b48c2d1830'))}</p>
          <Link href="/analysis/start" className="btn btn-primary mt-6">
            {localizedText('ui_76ad383d3a9d0b')}</Link>
        </div>
      </main>
    );
  }

  const summary = overviewSentence(result.overview);
  const overview = readingText(result.overview);

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>{localizedText('ui_bf16d91b0f614f')}</p>
          <h1 className={styles.headline}>{displayLabel(summary).split(/(?<=[，。！？；])/).map((phrase, i) =>
            <span key={i} className="inline-block max-w-full">{phrase}</span>)}</h1>
          <div className={styles.info} aria-label={localizedText('ui_acd89936b08a3e')}>
            <span>{displayLabel(analysis.gender === 'male' ? localizedText('ui_4e79758a990062') : localizedText('ui_0ab4610b9257c2'))}</span>
            <span>{displayLabel(analysis.calendar_type === 'lunar' ? localizedText(getMingpan(analysis)?.birth_context?.leap_month ? 'city_leap' : 'ui_f74db49d3d4652') : localizedText('ui_a2f0d7d9b4e3cd'))} {displayLabel(analysis.birth_date)} {displayLabel(analysis.birth_time.slice(0, 5))}</span>
            <span>{displayLabel(analysis.birth_location)}</span>
          </div>
        </header>

        {fourPillars && <dl className={styles.pillars} aria-label={localizedText('ui_e96ea823dbd3ec')}>
          {[
            [localizedText('ui_a414cdfcb7ca1b'), fourPillars.year], [localizedText('ui_d52437338764c8'), fourPillars.month],
            [localizedText('ui_c8b5087177c36f'), fourPillars.day], [localizedText('ui_c46edd1dbd7f56'), fourPillars.hour],
          ].map(([label, pillar]) => <div key={label as string} className={styles.pillar}>
            <dt>{displayLabel(label as string)}</dt>
            <dd>{Array.from((pillar as string[] | undefined)?.join('') || '—').map((char, index) =>
              <span key={index} data-element={getWuxing(char)}>{displayLabel(char)}</span>)}</dd>
          </div>)}
        </dl>}

        <TimeCorrectionNotice info={getMingpan(analysis)} />
        <div className={styles.sections}>
          {hasStructuredResult || analysis.analysis_markdown ? chapters.map(([key, title, value]) => {
            if ((key === 'markdown') === Boolean(hasStructuredResult)) return null;
            const content = readingText(value);
            const showSuggestions = key === 'current_phase' && suggestionItems.length > 0;
            if ((!content && !showSuggestions) || (key === 'overview' && overview === summary)) return null;
            return <ReadingSection key={key} title={title} content={content}
              defaultOpen={key === 'personality' || key === 'current_phase' || key === 'markdown'}
              onDiscuss={() => void bindAndContinue(key)} busy={binding}>
              {showSuggestions && <ul className={styles.suggestions}>{suggestionItems.map((item, index) => <li key={index}>{displayLabel(item)}</li>)}</ul>}
            </ReadingSection>;
          }) : <p className={styles.muted}>{localizedText('ui_47ff94c6b3398d')}</p>}
        </div>

        <section className={styles.action} aria-labelledby="continue-reading-title">
          <h2 id="continue-reading-title">{localizedText('ui_8aa137de943c63')}</h2>
          <p>{localizedText('ui_fe7868dc16d396')}</p>
          <div className={styles.buttons}>
            <UiButton variant="primary" type="button" onClick={() => void bindAndContinue()} disabled={binding} className="btn btn-primary">
              {binding ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
              {displayLabel(binding ? localizedText('ui_57cf30edbe255e') : user ? localizedText('ui_0f6c5c2bf930b0') : localizedText('ui_2a3b5cff5e29dc'))}
            </UiButton>
            <Link href="/analysis/start" className="btn btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden />{localizedText('ui_734b1551161f6b')}</Link>
          </div>
          {bound && <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />{localizedText('ui_3014b425fa7713')}</p>}
          {actionError && <p role="alert">{displayLabel(actionError)}</p>}
        </section>
        <p className={styles.limit}>{localizedText('ui_1de0395834b1ad')}</p>
      </div>
    </div>
  );
}
