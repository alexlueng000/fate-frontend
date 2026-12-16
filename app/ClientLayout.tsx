'use client';

import { ReactNode, useEffect, useState, useRef } from 'react';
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
import { useHydrated } from '@/app/lib/useHydrated';

function LayoutBody({ children }: { children: ReactNode }) {
  const { user, setUser } = useUser();
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const fetchAttempted = useRef(false);
  const pathname = usePathname();
  const chatShellRef = useChatViewport(pathname === '/panel');
  const isLoggedIn = useHydrated() && (Boolean(user) || Boolean(getAuthToken()));

  // 检查用户认证（只执行一次）
  useEffect(() => {
    if (!user && !fetchAttempted.current) {
      fetchAttempted.current = true;
      void fetchMe().then((u) => { if (u) setUser(u); });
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
  const showFunctionNav = ['/dashboard', '/report', '/panel', '/xinji', '/videos', '/membership', '/history', '/feedback', '/account', '/profile', '/reports', '/chat', '/career', '/relationship'].some(path =>
    pathname === path || pathname.startsWith(path + '/')
  ) || (isLoggedIn && (pathname === '/liuyao' || pathname.startsWith('/liuyao/')));

  return (
    <div ref={chatShellRef} className={`ink-app flex flex-col h-dvh ${pathname === '/panel' ? 'companion-shell' : ''}`}>
      <a href="#main-content" className="skip-content">跳到正文</a>
      <DisclaimerModal
        open={showDisclaimer}
        onAccept={handleAcceptDisclaimer}
      />

      {/* 固定顶部 Header */}
      <Header />

      {/* Header 下方区域：侧边栏 + 主内容 */}
      <div className="app-workspace flex min-h-0 flex-1 overflow-hidden mt-16">
        {/* 桌面端：左侧功能导航 */}
        {showFunctionNav && <SideNav />}

        {/* 主内容区 */}
        <main id="main-content" tabIndex={-1} data-area={pathname.startsWith('/admin') ? 'admin' : 'public'} className={`ink-main min-w-0 flex-1 overflow-auto ${showFunctionNav ? 'mb-[calc(4rem+env(safe-area-inset-bottom))] sm:mb-0' : ''} ${pathname === '/panel' ? 'flex flex-col' : ''}`}>
          {LOCAL_PREVIEW && <div className="ink-preview shrink-0"><PreviewBanner /></div>}
          {children}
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
