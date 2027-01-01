'use client';
import Link from 'next/link';
import QuickView, { type View } from './QuickView';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Hexagon,
  House,
  Menu,
  MessageSquarePlus,
  Mountain,
  X,
  History,
  Settings2,
} from 'lucide-react';
import { useUser, logout } from '@/app/lib/auth';
import { useHydrated } from '@/app/lib/useHydrated';
import {
  historyApi,
  hasDisplayableConversationContent,
  type ConversationListItem,
} from '@/app/lib/history/api';
import {
  conversationHref,
  displayTitle,
} from '@/app/dashboard/components/helpers';

const pages = [
  ['/', '官网首页'],
  ['/pricing', '服务与价格'],
  ['/faq', '常见问题'],
  ['/about', '关于易凡'],
];
const appLinks = [
  ['/dashboard', '首页', House],
  ['/panel', '新对话', MessageSquarePlus],
  ['/liuyao', '六爻问事', Hexagon],
  ['/profile/view', '我的命盘', Compass],
  ['/report', '我的报告', BookOpen],
] as const;
function Brand() {
  return (
    <Link href="/" className="brand">
      <i>
        <Mountain />
      </i>
      易凡<small>yifan</small>
    </Link>
  );
}
function Links() {
  const path = usePathname();
  return pages.map(([url, label]) => (
    <Link key={url} className={path === url ? 'selected' : ''} href={url}>
      {label}
    </Link>
  ));
}
function AccountMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { user: current } = useUser();
  const user = useHydrated() ? current : null;
  const router = useRouter();
  const path = usePathname();
  return (
    <>
      <button
        className="menubtn"
        aria-label="打开菜单"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu />
      </button>
      <dialog
        ref={dialog}
        aria-label="导航菜单"
        onClick={(e) => {
          if ((e.target as Element).closest('a,button'))
            dialog.current?.close();
        }}
      >
        <div className="row">
          <h2>易凡</h2>
          <button aria-label="关闭" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <nav className="yf-links" aria-label="移动端导航">
          <Links />
          <Link href="/dashboard">进入应用</Link>
          {user ? (
            <>
              <Link href="/panel">八字对话</Link>
              <Link href="/liuyao">六爻问事</Link>
              <Link href="/history">解读记录</Link>
              <Link href="/membership">我的权益</Link>
              <Link href="/profile/edit">编辑个人档案</Link>
              <Link href="/account">我的账户</Link>
              <Link href="/feedback">意见反馈</Link>
              {user.is_admin && <Link href="/admin">管理后台</Link>}
              <button
                onClick={async () => {
                  await logout();
                  router.push('/');
                }}
              >
                退出登录
              </button>
            </>
          ) : (
            <>
              <Link
                href={
                  '/login?redirect=' +
                  encodeURIComponent(path === '/' ? '/dashboard' : path)
                }
              >
                登录
              </Link>
              <Link href="/register">注册</Link>
            </>
          )}
        </nav>
      </dialog>
    </>
  );
}
export function SiteHeader() {
  const { user } = useUser();
  const me = useHydrated() ? user : null;
  const path = usePathname();
  return (
    <div className="yf site topwrap">
      <div className="topwrap">
        <div className="sitebar">
          <Brand />
          <nav>
            <Links />
          </nav>
          <div className="topactions">
            <Link
              className="login-link"
              href={
                me
                  ? '/account'
                  : '/login?redirect=' +
                    encodeURIComponent(path === '/' ? '/dashboard' : path)
              }
            >
              {me ? '我的账号' : '登录'}
            </Link>
            <Link className="outline" href="/dashboard">
              进入应用 <ArrowUpRight />
            </Link>
            <div className={me ? 'account-trigger' : 'mobileOnly'}>
              <AccountMenu />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export function Closing() {
  return (
    <div className="yf site">
      <section className="closing">
        <h2 className="bigtitle">从你正在想的事开始</h2>
        <p>把问题写下来，我们一起理一理。</p>
        <Link
          className="primary"
          href="/#question"
          onClick={() => document.getElementById('question')?.focus()}
        >
          开始提问 <ArrowRight />
        </Link>
      </section>
      <div className="bottom">
        <div>
          <div className="row">
            <Brand />
            <div className="footlinks">
              <Links />
              <Link href="/contact">联系我们</Link>
              <Link href="/privacy">隐私政策</Link>
              <Link href="/terms">用户协议</Link>
            </div>
          </div>
          <p>
            易凡文化 · 仅供文化体验和个人思考，AI 解读不构成专业建议。　
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noreferrer"
            >
              粤ICP备2026028177号-1
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
function Recent({ owner }: { owner: number }) {
  const [items, setItems] = useState<ConversationListItem[]>([]);
  const path = usePathname();
  useEffect(() => {
    let alive = true;
    historyApi
      .list('bazi', 0, 5)
      .then((r) => {
        if (alive) setItems(r.items.filter(hasDisplayableConversationContent));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [owner, path]);
  return items.map((item) => (
    <Link
      key={item.id}
      className="recent"
      href={conversationHref(item, 'bazi')}
    >
      {displayTitle(item, 'bazi')}
    </Link>
  ));
}
export function AppNavigation() {
  const [view, setView] = useState<View | null>(null);
  const open = (view: View) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setView(view);
  };

  const path = usePathname();
  const { user } = useUser();
  const me = useHydrated() ? user : null;
  const name = me?.nickname || me?.username || (me ? '我的账户' : '登录');
  const activePath =
    path.startsWith('/reading/') || path === '/chat'
      ? '/panel'
      : path.startsWith('/profile/')
        ? '/profile/view'
        : path.startsWith('/reports/')
          ? '/report'
          : path;
  function destination(url: string) {
    if (url === '/panel') return '/dashboard#question';
    if (!me && url === '/profile/view')
      return '/analysis/start?source=dashboard';
    if (!me && ['/report', '/history', '/membership', '/account'].includes(url))
      return (
        '/login?redirect=' +
        encodeURIComponent(url === '/account' ? '/dashboard' : url)
      );
    return url;
  }
  function links(short = false) {
    return appLinks.map(([url, label, Icon]) => (
      <Link
        key={url}
        onClick={
          me && url === '/profile/view'
            ? open('chart')
            : me && url === '/report'
              ? open('reports')
              : () => {
                  if (url === '/panel' && path === '/dashboard')
                    document.getElementById('question')?.focus();
                }
        }
        href={destination(url)}
        className={activePath === url ? 'active' : ''}
      >
        <Icon />
        {short ? label.replace('我的', '') : label}
      </Link>
    ));
  }
  return (
    <div className="yf">
      <aside>
        <Brand />
        <nav aria-label="主导航">{links()}</nav>
        <label>最近对话</label>
        {me && <Recent key={me.id} owner={me.id} />}
        <Link href={destination('/history')}>
          <History />
          全部记录
        </Link>
        <div className="shortcuts">
          <Link href="/pricing">服务与价格</Link>
          <Link href={destination('/membership')}>我的权益</Link>
          <Link href="/feedback">意见反馈</Link>
        </div>
        <div className="account row">
          <Link
            href={destination('/account')}
            onClick={me ? open('account') : undefined}
          >
            <span className="avatar">{name.slice(0, 1)}</span>
            <strong>{name}</strong>
            <Settings2 />
          </Link>
          <AccountMenu />
        </div>
      </aside>
      <header>
        <Brand />
        <div className="row">
          {!path.startsWith('/reading/') && (
            <Link
              href={destination('/history')}
              onClick={me ? open('history') : undefined}
            >
              记录
            </Link>
          )}
          <AccountMenu />
        </div>
      </header>
      {me && view && (
        <QuickView key={view} view={view} close={() => setView(null)} />
      )}
      <footer aria-label="底部导航">{links(true)}</footer>
    </div>
  );
}
