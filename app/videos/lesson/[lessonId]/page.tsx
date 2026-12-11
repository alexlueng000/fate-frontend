'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lock, PlayCircle } from 'lucide-react';
import { VideoLesson, VideoPlay, getVideoLesson, getVideoPlay, updateVideoProgress } from '@/app/lib/api';
import { getAuthToken } from '@/app/lib/auth';

declare global {
  interface Window {
    TCPlayer?: (
      id: string,
      options: {
        appID: number;
        fileID: string;
        psign: string;
        licenseUrl?: string;
        controls?: boolean;
        autoplay?: boolean;
        language?: string;
        width?: number;
        height?: number;
      },
    ) => {
      dispose?: () => void;
      on?: (event: string, handler: () => void) => void;
      currentTime?: () => number;
    };
  }
}

const TCPLAYER_CSS_ID = 'tcplayer-css';
const TCPLAYER_SCRIPT_ID = 'tcplayer-script';
const TCPLAYER_CSS_URL = 'https://web.sdk.qcloud.com/player/tcplayer/release/v5.1.0/tcplayer.min.css';
const TCPLAYER_SCRIPT_URL = 'https://web.sdk.qcloud.com/player/tcplayer/release/v5.1.0/tcplayer.v5.1.0.min.js';
const TENCENT_VOD_LICENSE_URL = process.env.NEXT_PUBLIC_TENCENT_VOD_LICENSE_URL;

function loadTCPlayer() {
  if (typeof window === 'undefined') return Promise.reject(new Error('TCPlayer only runs in browser'));
  if (window.TCPlayer) return Promise.resolve();

  if (!document.getElementById(TCPLAYER_CSS_ID)) {
    const link = document.createElement('link');
    link.id = TCPLAYER_CSS_ID;
    link.rel = 'stylesheet';
    link.href = TCPLAYER_CSS_URL;
    document.head.appendChild(link);
  }

  const existingScript = document.getElementById(TCPLAYER_SCRIPT_ID) as HTMLScriptElement | null;
  if (existingScript) {
    return new Promise<void>((resolve, reject) => {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('TCPlayer load failed')), { once: true });
    });
  }

  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = TCPLAYER_SCRIPT_ID;
    script.src = TCPLAYER_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('TCPlayer load failed'));
    document.body.appendChild(script);
  });
}

export default function VideoLessonPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const lessonId = Number(params.lessonId);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tcPlayerRef = useRef<ReturnType<NonNullable<typeof window.TCPlayer>> | null>(null);
  const [lesson, setLesson] = useState<VideoLesson | null>(null);
  const [play, setPlay] = useState<VideoPlay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      setLocked(false);
      try {
        const lessonData = await getVideoLesson(lessonId);
        setLesson(lessonData);
        const playData = await getVideoPlay(lessonId);
        setPlay(playData);
      } catch (e) {
        const message = (e as Error).message || localizedText('ui_d1d044826a45ef');
        if (message.includes('MEMBERSHIP_REQUIRED') || message.includes('403')) {
          setLocked(true);
        } else if (message.includes('UNAUTHENTICATED') || message.includes('401')) {
          setError(localizedText('ui_5d73ccdc4c7a05'));
        } else {
          setError(message);
        }
      } finally {
        setLoading(false);
      }
    }
    if (Number.isFinite(lessonId)) void load();
  }, [lessonId]);

  const saveProgress = useCallback(async (completed = false) => {
    if (!getAuthToken()) return;
    const tcTime = tcPlayerRef.current?.currentTime?.();
    const position = Number.isFinite(tcTime) ? tcTime : videoRef.current?.currentTime;
    await updateVideoProgress(lessonId, {
      position_seconds: Math.floor(position || 0),
      completed,
    }).catch(() => {});
  }, [lessonId]);

  useEffect(() => {
    if (!play?.psign || !play.appID || !play.fileID) return;
    if (!TENCENT_VOD_LICENSE_URL) {
      setError(localizedText('ui_afa04291cc2cdc'));
      return;
    }

    let disposed = false;
    loadTCPlayer()
      .then(() => {
        if (disposed || !window.TCPlayer) return;
        tcPlayerRef.current?.dispose?.();
        const playerWidth = videoRef.current?.parentElement?.clientWidth || 768;
        const player = window.TCPlayer('vod-player', {
          appID: play.appID!,
          fileID: play.fileID!,
          psign: play.psign!,
          licenseUrl: TENCENT_VOD_LICENSE_URL,
          controls: true,
          autoplay: false,
          language: 'zh-CN',
          width: playerWidth,
          height: Math.round(playerWidth * 9 / 16),
        });
        tcPlayerRef.current = player;
        player.on?.('pause', () => void saveProgress(false));
        player.on?.('ended', () => void saveProgress(true));
      })
      .catch((e) => {
        setError((e as Error).message || localizedText('ui_0c297b8a258997'));
      });

    return () => {
      disposed = true;
      tcPlayerRef.current?.dispose?.();
      tcPlayerRef.current = null;
    };
  }, [play, lessonId, saveProgress]);

  return (
    <main className="min-h-screen bg-[var(--color-bg)] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/videos"
          className="mb-6 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeft size={17} />
          {localizedText('ui_17d4b8e5456306')}</Link>

        <header className="mb-6 border-b border-[var(--color-border)] pb-5">
          <p className="mb-2 text-[13px] font-medium tracking-[0.16em] text-[var(--color-text-muted)]">
            LESSON
          </p>
          <h1 className="font-serif text-[1.5rem] font-medium leading-tight text-[var(--color-text-primary)]">
            {displayLabel(lesson?.title || localizedText('ui_847110160226f2'))}
          </h1>
          {lesson?.description && (
            <p className="mt-3 max-w-[65ch] text-[15px] leading-7 text-[var(--color-text-secondary)]">
              {displayLabel(lesson.description)}
            </p>
          )}
        </header>

        <section className="mx-auto w-full max-w-3xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-card)] p-3 sm:p-4">
          {loading && <div className="aspect-video animate-pulse bg-[var(--color-bg-alt)]" />}

          {!loading && play?.psign && play.appID && play.fileID && (
            <div className="aspect-video w-full overflow-hidden bg-black">
              <video
                id="vod-player"
                ref={videoRef}
                className="h-full w-full max-w-full bg-black"
                playsInline
                preload="metadata"
              />
            </div>
          )}

          {!loading && play?.play_url && !play.psign && (
            <video
              ref={videoRef}
              className="aspect-video w-full bg-[var(--color-text-primary)]"
              controls
              src={play.play_url}
              onPause={() => void saveProgress(false)}
              onEnded={() => void saveProgress(true)}
            />
          )}

          {!loading && locked && (
            <div className="flex aspect-video flex-col items-center justify-center bg-[var(--color-bg-alt)] px-5 text-center">
              <Lock className="mb-4 text-[var(--color-primary)]" size={30} />
              <h2 className="font-serif text-xl text-[var(--color-text-primary)]">{localizedText('ui_1f8943e71cb2b1')}</h2>
              <p className="mt-3 max-w-[48ch] text-[14px] leading-6 text-[var(--color-text-secondary)]">
                {localizedText('ui_4890f9d00a07fe')}</p>
              <UiButton variant="primary"
                type="button"
                onClick={() => router.push('/membership')}
                className="mt-5 inline-flex min-h-11 items-center justify-center bg-[var(--color-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)]"
                style={{ borderRadius: 'var(--radius-md)' }}
              >
                {localizedText('ui_f31f3b660dbce4')}</UiButton>
            </div>
          )}

          {!loading && error && !locked && (
            <div className="flex aspect-video flex-col items-center justify-center bg-[var(--color-bg-alt)] px-5 text-center">
              <PlayCircle className="mb-4 text-[var(--color-text-muted)]" size={30} />
              <p className="max-w-[48ch] text-[14px] leading-6 text-[var(--color-text-secondary)]">{displayLabel(error)}</p>
              {error.includes('登录') && (
                <UiButton variant="primary"
                  type="button"
                  onClick={() => router.push(`/login?redirect=${encodeURIComponent(`/videos/lesson/${lessonId}`)}`)}
                  className="mt-5 inline-flex min-h-11 items-center justify-center bg-[var(--color-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)]"
                  style={{ borderRadius: 'var(--radius-md)' }}
                >
                  {localizedText('ui_1e2df9c3075ae9')}</UiButton>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
