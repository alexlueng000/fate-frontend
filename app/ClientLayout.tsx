'use client';

import { ReactNode, useEffect, useState, useRef } from 'react';
import { locale } from './lib/i18n';
import { usePathname } from 'next/navigation';
import { useChatViewport } from './lib/chat/useChatViewport';
import Header from './components/Header';
import { LOCAL_PREVIEW } from './lib/local-preview/config';
import PreviewBanner from './lib/local-preview/PreviewBanner';
import SideNav from './components/Navigation/SideNav';
import BottomNav from './components/Navigation/BottomNav';
import { UserProvider, useUser, fetchMe, getAuthToken } from './lib/auth';
import { DisclaimerModal } from './components/DisclaimerModal';
import { hasAcceptedDisclaimer, setDisclaimerAccepted } from './lib/disclaimer';

function LayoutBody({ children }: { children: ReactNode }) {
  const { user, setUser } = useUser();
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const fetchAttempted = useRef(false);
  const pathname = usePathname();
  const chatShellRef = useChatViewport(pathname === '/panel');
  // The initial navigation must match the server before reading browser-only credentials.
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => { setClientReady(true); }, []);
  const isLoggedIn = clientReady && (Boolean(user) || Boolean(getAuthToken()));

  // 检查用户认证（只执行一次）
  useEffect(() => {
    if (!user && !fetchAttempted.current) {
      fetchAttempted.current = true;
      void fetchMe().then((u) => { if (u) setUser(u); });
    }
  }, [user, setUser]);

  // Keep service forms unmounted until the visitor has made a choice.
  const needsConsent = locale !== 'zh-Hant' ||
    /^\/(analysis|paipan|liuyao|profile|panel|chat|xinji|try|career|relationship)(?:\/|$)/.test(pathname);
  const showDisclaimer = !LOCAL_PREVIEW && needsConsent && !accepted;
  useEffect(() => {
    setAccepted(hasAcceptedDisclaimer());
  }, []);

  const handleAcceptDisclaimer = () => {
    setDisclaimerAccepted();
    setAccepted(true);
  };

  // 判断是否显示功能导航（只在主功能页面显示）
  const showFunctionNav = ['/dashboard', '/report', '/panel', '/xinji', '/videos', '/membership', '/history', '/feedback', '/account', '/profile', '/reports', '/chat', '/career', '/relationship'].some(path =>
    pathname === path || pathname.startsWith(path + '/')
  ) || (isLoggedIn && (pathname === '/liuyao' || pathname.startsWith('/liuyao/')));

  return (
    <div ref={chatShellRef} className={`ink-app flex flex-col h-dvh ${pathname === '/panel' ? 'companion-shell' : ''}`}>
      <DisclaimerModal
        open={showDisclaimer && accepted !== null}
        onAccept={handleAcceptDisclaimer}
      />

      {/* 固定顶部 Header */}
      <Header clientReady={clientReady} />

      {/* Header 下方区域：侧边栏 + 主内容 */}
      <div className="app-workspace flex min-h-0 flex-1 overflow-hidden mt-16">
        {/* 桌面端：左侧功能导航 */}
        {showFunctionNav && <SideNav />}

        {/* 主内容区 */}
        <main data-area={pathname.startsWith('/admin') ? 'admin' : 'public'} className={`ink-main min-w-0 flex-1 overflow-auto ${showFunctionNav ? 'mb-16 sm:mb-0' : ''} ${pathname === '/panel' ? 'flex flex-col' : ''}`}>
          {LOCAL_PREVIEW && <div className="ink-preview shrink-0"><PreviewBanner /></div>}
          {(!showDisclaimer || locale !== 'zh-Hant') && children}
        </main>
      </div>

      {/* 移动端：底部功能导航 */}
      {showFunctionNav && (
        <div className="app-mobile-nav sm:hidden">
          <BottomNav />
        </div>
      )}
    </div>
  );
}

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <UserProvider>
      <LayoutBody>{children}</LayoutBody>
    </UserProvider>
  );
}
