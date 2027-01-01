'use client';

import { ReactNode, useEffect, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useChatViewport } from './lib/chat/useChatViewport';
import {
  SiteHeader,
  AppNavigation,
  Closing,
} from './components/yifan/Navigation';
import { LOCAL_PREVIEW } from './lib/local-preview/config';
import PreviewBanner from './lib/local-preview/PreviewBanner';
import { UserProvider, useUser, fetchMe, getAuthToken } from './lib/auth';
import { DisclaimerModal } from './components/DisclaimerModal';
import { hasAcceptedDisclaimer, setDisclaimerAccepted } from './lib/disclaimer';
import { useHydrated } from '@/app/lib/useHydrated';

function LayoutBody({ children }: { children: ReactNode }) {
  const { user, setUser } = useUser();
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const fetchAttempted = useRef(false);
  const pathname = usePathname();
  const chatShellRef = useChatViewport(pathname === '/panel');
  const isLoggedIn =
    useHydrated() && (Boolean(user) || Boolean(getAuthToken()));

  // 检查用户认证（只执行一次）
  useEffect(() => {
    if (!user && getAuthToken() && !fetchAttempted.current) {
      fetchAttempted.current = true;
      void fetchMe().then((u) => {
        if (u) setUser(u);
      });
    }
  }, [user, setUser]);

  // 检查免责声明状态（延迟执行避免 SSR 问题）
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!LOCAL_PREVIEW && !hasAcceptedDisclaimer()) {
        setShowDisclaimer(true);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleAcceptDisclaimer = () => {
    setDisclaimerAccepted();
    setShowDisclaimer(false);
  };

  // 判断是否显示功能导航（只在主功能页面显示）
  const showFunctionNav =
    [
      '/dashboard',
      '/report',
      '/panel',
      '/videos',
      '/membership',
      '/history',
      '/feedback',
      '/account',
      '/profile',
      '/reports',
      '/reading',
      '/chat',
      '/career',
      '/relationship',
    ].some((path) => pathname === path || pathname.startsWith(path + '/')) ||
    (isLoggedIn && (pathname === '/liuyao' || pathname.startsWith('/liuyao/')));

  useEffect(() => {
    if (!window.location.hash)
      document.getElementById('main-content')?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div
      ref={chatShellRef}
      className={`ink-app ${showFunctionNav ? 'yf-app' : ''} flex flex-col h-dvh ${pathname === '/panel' ? 'companion-shell' : ''}`}
    >
      <a href="#main-content" className="skip-content">
        跳到正文
      </a>
      <DisclaimerModal
        open={showDisclaimer}
        onAccept={handleAcceptDisclaimer}
      />

      {showFunctionNav && <AppNavigation />}
      <div className="app-workspace flex min-h-0 flex-1 overflow-hidden">
        {/* 主内容区 */}
        <main
          id="main-content"
          tabIndex={-1}
          data-area={pathname.startsWith('/admin') ? 'admin' : 'public'}
          className={`ink-main min-w-0 flex-1 overflow-auto  ${pathname === '/panel' ? 'flex flex-col' : ''}`}
        >
          {!showFunctionNav && pathname !== '/analysis/start' && <SiteHeader />}
          {LOCAL_PREVIEW && (
            <div className="ink-preview shrink-0">
              <PreviewBanner />
            </div>
          )}
          {children}
          {['/', '/pricing', '/faq', '/about'].includes(pathname) && (
            <Closing />
          )}
        </main>
      </div>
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
