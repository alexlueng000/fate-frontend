'use client';
import { useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowUp,
  BriefcaseBusiness,
  Heart,
  Wallet,
  CalendarDays,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { stageHomeQuestion } from '@/app/lib/chat/homeQuestion';
import { getMyQuotas } from '@/app/lib/api';
import { trackEvent } from '@/app/lib/analytics/track';
import { useUser } from '@/app/lib/auth';
const topics = [
  ['事业发展', BriefcaseBusiness, '明年我的副业能做起来吗？'],
  ['感情关系', Heart, '我和伴侣最近总是吵架，怎么沟通更好？'],
  ['财富规划', Wallet, '收入不稳定，我该怎么安排日常开支？'],
  ['年度运势', CalendarDays, '接下来一年，我应该把精力放在哪里？'],
] as const;
export default function Ask({
  app = false,
  profile = false,
}: {
  app?: boolean;
  profile?: boolean;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [quota, setQuota] = useState('');
  const { user } = useUser();
  const field = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (!app || !user) return;
    let alive = true;
    getMyQuotas()
      .then((r) => {
        const item = r.daily?.bazi_chat ?? r.chat;
        if (alive && item)
          setQuota(
            item.is_unlimited
              ? '今日不限次'
              : (r.daily?.bazi_chat ? '今日免费剩 ' : '剩余 ') +
                  item.remaining +
                  ' 次',
          );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [app, user]);
  useEffect(() => {
    if (window.location.hash === '#question') field.current?.focus();
  }, []);
  function send() {
    const value = text.trim();
    if (!value) {
      setError('写下一个问题，或从下面选个话题');
      field.current?.focus();
      return;
    }
    const signedInApp = app && user;
    const dest = signedInApp ? '/panel' : '/analysis/start';
    try {
      sessionStorage.setItem(signedInApp ? 'yf.panel' : 'yf.guest', value);
    } catch {
      setError('请允许浏览器临时存储后再试');
      return;
    }
    if (app && profile && user) stageHomeQuestion(user.id, value);
    if (!app)
      trackEvent('home_primary_cta_click', {
        payload: { entry: 'hero', target: dest },
      });
    router.push(dest + '?from=ask' + (app && !user ? '&source=dashboard' : ''));
  }
  return (
    <>
      <div className={app ? 'box' : 'ask'}>
        <textarea
          ref={field}
          id="question"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
          maxLength={1000}
          aria-label="写下你的问题"
          placeholder={
            app ? '说说你最近的困惑，或从下面选个话题...' : '最近有什么想问的？'
          }
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              (e.ctrlKey || e.metaKey) &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
        />
        {error && (
          <small className="accent" role="alert">
            {error}
          </small>
        )}
        <div className="row">
          {app && user ? (
            <Link
              href={
                profile ? '/profile/view' : '/profile/create?next=/dashboard'
              }
            >
              <Compass />
              {profile ? '已关联我的命盘' : '填写出生资料'}
            </Link>
          ) : (
            <small>
              <ShieldCheck />
              首次免费 · 无需注册
            </small>
          )}
          <div>
            {app && <small>{quota}</small>}
            <button
              className={app ? 'send' : 'primary'}
              onClick={send}
              aria-label="开始提问"
            >
              <span>{app ? '发送' : '开始提问'}</span>
              <ArrowUp />
            </button>
          </div>
        </div>
      </div>
      <div className="topics">
        {topics.map(([label, Icon, q]) => (
          <button
            key={label}
            onClick={() => {
              setText(q);
              setError('');
              field.current?.focus();
            }}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
