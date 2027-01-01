'use client';
import { LOCAL_PREVIEW } from '@/app/lib/local-preview/config';
import { getWuxing } from '@/app/components/WuXing';
import { stageReadingDraft } from '@/app/lib/chat/readingDraft';
import { Button as UiButton } from '@/app/components/ui';


import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Mountain, Compass, ArrowLeft, History, ArrowRight, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';

import { ReadingSection, overviewSentence, readingText } from '../ReadingSection';
import styles from '../ReadingResult.module.css';
import { bindGuestAnalysis, getGuestAnalysis, initReadingChat, type GuestAnalysis } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { useUser } from '@/app/lib/auth';
import { savePaipanLocal } from '@/app/lib/chat/storage';
import type { Paipan } from '@/app/lib/chat/types';

type AnalysisResult = {
  question?: unknown;
  answer?: unknown;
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
  const [followUp, setFollowUp] = useState('');
  const followKey = 'yf.follow:' + publicId;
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
          if (LOCAL_PREVIEW && publicId === 'local-example' && result.analysis_result) {
            result.analysis_result.question = sessionStorage.getItem('yf.preview') || '我想了解自己的命盘';
          }
          setAnalysis(result);
          setBound(Boolean(result.user_id || result.bound_at));
          trackEvent('guest_analysis_result_view', {
            payload: { public_id: result.public_id, status: result.status },
          });
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : '读取结果失败';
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
      ['answer', '首次免费解读', data.answer],
      ['personality', "性格底色", data.personality],
      ['current_phase', "当前阶段提醒", data.current_phase],
      ['career', "事业方向", data.career],
      ['relationship', "感情关系", data.relationship],
      ['wealth', "财富节奏", data.wealth],
      ['overview', "关于你的整体印象", data.overview],
      ['markdown', "写给你的解读", analysis?.analysis_markdown],
    ] as const;
  }, [analysis]);

  const bindAndContinue = useCallback(async (section?: string) => {
    if (!analysis) return;
    setActionError(null);
    trackEvent('guest_analysis_continue_click', {
      payload: { public_id: analysis.public_id, logged_in: Boolean(user) },
    });

    if (!user) {
      if (section === 'answer') {
        try { sessionStorage.setItem(followKey, followUp.trim()); }
        catch { setActionError('请允许浏览器临时存储，以便登录后继续追问。'); return; }
      }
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
        const intro = section === 'answer' ? '我之前的问题是「' + readingText(analysis.analysis_result?.question) + '」，想继续讨论这段回答：' : '我想进一步了解「' + chapter[1] + '」这段解读：';
        const { conversation_id } = await initReadingChat(analysis.public_id);
        const extra = section === 'answer' ? followUp.trim() || sessionStorage.getItem(followKey) || '' : '';
        const path = stageReadingDraft(conversation_id, { title: chapter[1], content, text: intro + '\n' + content + '\n' + extra });
        if (section === 'answer') sessionStorage.removeItem(followKey);
        if (autoBindStartedRef.current) router.replace(path);
        else router.push(path);
      } else {
        const mingpan = getMingpan(analysis);
        if (mingpan) savePaipanLocal(mingpan);
        router.push('/dashboard');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "保存失败，请稍后重试";
      setActionError(message);
      trackEvent('guest_analysis_bind_failed', {
        payload: { public_id: analysis.public_id, error: message.slice(0, 120) },
      });
    } finally {
      setBinding(false);
    }
  }, [analysis, bound, chapters, continuePath, router, user, followKey, followUp]);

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
          正在打开这份解读
        </div>
      </main>
    );
  }

  if (error || !analysis) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-10">
        <div className="mx-auto max-w-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6 shadow-[var(--shadow-md)]">
          <h1 className="text-xl font-medium text-[var(--color-text-primary)]">这份解读暂时未能打开</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">{error || '请稍后重试'}</p>
          <Link href="/analysis/start" className="btn btn-primary mt-6">
            重新填写
          </Link>
        </div>
      </main>
    );
  }

  const summary = overviewSentence(result.overview);
  const overview = readingText(result.overview);

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        {readingText(result.answer) && <div className="yf yf-first">
          <div className="bar row"><Link href="/" className="accent"><ArrowLeft/>首页</Link><strong>首次免费解读</strong><Link href="/history" className="accent">记录 <History/></Link></div>
          <div className="me">{readingText(result.question)}</div>
          <div className="by"><Mountain/>易凡</div>
          <div className="answer">{readingText(result.answer)}</div>
          <div className="box">
            <textarea value={followUp} maxLength={1000} aria-label="输入追问" placeholder={user?'输入你的追问…':'输入追问，登录后确认发送…'} onChange={e=>setFollowUp(e.target.value)} />
            <div className="row"><small className="kicker"><Compass/>已关联本次命盘</small>
              <button className="send guest" disabled={binding} onClick={()=>void bindAndContinue('answer')}>{binding?'正在准备…':user?'继续追问':'登录续聊'}</button>
            </div>
          </div>
          {actionError && <p className="accent" role="alert">{actionError}</p>}
          <a href="#full-analysis" className="muted">查看完整命盘与分析 ↓</a>
        </div>}
        <header id="full-analysis" className={styles.intro}>
          <p className={styles.eyebrow}>写给你的一份解读</p>
          <h1 className={styles.headline}>
            {summary.split(/(?<=[，。！？；])/).map((phrase, index) =>
              <span key={index} className="inline-block max-w-full">{phrase}</span>)}
          </h1>
          <div className={styles.info} aria-label="本次解读使用的出生信息">
            <span>{analysis.gender === 'male' ? '男' : '女'}</span>
            <span>{analysis.calendar_type === 'lunar' ? '农历' : '公历'} {analysis.birth_date} {analysis.birth_time.slice(0, 5)}</span>
            <span>{analysis.birth_location}</span>
          </div>
        </header>

        {fourPillars && <dl className={styles.pillars} aria-label="四柱命盘">
          {[
            ['年柱', fourPillars.year], ['月柱', fourPillars.month],
            ['日柱', fourPillars.day], ['时柱', fourPillars.hour],
          ].map(([label, pillar]) => <div key={label as string} className={styles.pillar}>
            <dt>{label as string}</dt><dd>{Array.from((pillar as string[] | undefined)?.join('') || '—').map((char, index) =>
              <span key={index} data-element={getWuxing(char)}>{char}</span>)}</dd>
          </div>)}
        </dl>}

        <div className={styles.sections}>
          {hasStructuredResult || analysis.analysis_markdown ? chapters.map(([key, title, value]) => {
            if ((key === 'markdown') === Boolean(hasStructuredResult)) return null;
            const content = readingText(value);
            const showSuggestions = key === 'current_phase' && suggestionItems.length > 0;
            if (key === 'answer') return null;
            if ((!content && !showSuggestions) || (key === 'overview' && overview === summary)) return null;
            return <ReadingSection key={key} title={title} content={content}
              defaultOpen={key === 'personality' || key === 'current_phase' || key === 'markdown'}
              onDiscuss={() => void bindAndContinue(key)} busy={binding}>
              {showSuggestions && <ul className={styles.suggestions}>{suggestionItems.map((item, index) => <li key={index}>{item}</li>)}</ul>}
            </ReadingSection>;
          }) : <p className={styles.muted}>{"这份解读暂时还没有内容，请稍后再回来看看。"}</p>}
        </div>

        <section className={styles.action} aria-labelledby="continue-reading-title">
          <h2 id="continue-reading-title">不用从头说，我们可以接着聊。</h2>
          <p>登录后，这份分析会被保存。你可以在日常对话里直接问具体问题。如果想围绕同一件事深入追问，或生成专项报告，可在输入框旁点击「＋」查看。</p>
          <div className={styles.buttons}>
            <UiButton variant="primary" type="button" onClick={() => void bindAndContinue(readingText(result.answer) ? 'answer' : undefined)} disabled={binding} className="btn btn-primary">
              {binding ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
              {binding ? '正在保存这份解读…' : user ? '保存这份解读，继续聊' : '登录后继续聊'}
            </UiButton>
            <Link href="/analysis/start" className="btn btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden />重新分析</Link>
          </div>
          <p><Link href="/pricing?source=first_reading" className="underline underline-offset-4">想深入了解一个问题？查看解读示例与价格</Link></p>
          {bound && <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />已保存到你的账户</p>}
          {actionError && !readingText(result.answer) && <p role="alert">{actionError}</p>}
        </section>
        <p className={styles.limit}>游客每天可看一次 · 这份解读仅供参考，不替代现实判断</p>
      </div>
    </main>
  );
}
