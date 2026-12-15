'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard } from '@/app/components/ui';


import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useUser, logout } from '@/app/lib/auth';
import {
  ChevronDown,
  LogOut,
  User,
  Settings,
  LayoutDashboard,
  FileEdit,
  History,
  MessageSquare,
  Menu,
  X,
  FileText,
  BookOpen,
  Crown,
  Dices,
  type LucideIcon,
} from 'lucide-react';

type MobileNavLink = {
  href: string;
  label: string;
  icon?: LucideIcon;
};

export default function Header({ clientReady }: { clientReady: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const me = clientReady ? user : null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuOpen(false); setMobileNavOpen(false); }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  function goLogin() {
    const currentPath = window.location.pathname || '/';
    if (currentPath === '/login' || currentPath === '/register') {
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      const query = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
        ? `?redirect=${encodeURIComponent(redirect)}` : '';
      router.push(`/login${query}`);
      return;
    }
    const redirectTarget = ['/', '/login', '/register', '/forgot-password'].includes(currentPath) ? '/dashboard' : currentPath;
    router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
  }
  async function doLogout() {
    await logout();
    setMenuOpen(false);
    setMobileNavOpen(false);
    router.push('/');
  }

  const navLinkClass =
    'relative text-sm font-medium whitespace-nowrap text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors ' +
    'after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-[var(--color-primary)] after:rounded-full ' +
    'after:transition-[width] after:duration-300 hover:after:w-full';

  const outlineBtnClass =
    'flex items-center gap-1.5 h-9 px-3 text-sm font-medium rounded-[var(--radius-md)] ' +
    'border border-[var(--color-primary)] text-[var(--color-primary)] ' +
    'hover:bg-[var(--color-primary)] hover:text-white hover:shadow-md transition-all duration-200';

  const NAV_LINKS: MobileNavLink[] = [
    { href: '/about', label: t('shell_9134428dcb7b') },
    { href: '/faq', label: t('shell_45a6d115fdfb') },
    { href: '/pricing', label: t('shell_36322ef47c05') },
  ];

  const MOBILE_APP_LINKS: MobileNavLink[] = [
    { href: '/dashboard', label: t('shell_0899ad69278a'), icon: LayoutDashboard },
    { href: '/report', label: t('shell_04f208fc6118'), icon: FileText },
    { href: '/panel', label: t('shell_12ae61825fe6'), icon: LayoutDashboard },
    { href: '/history', label: t('shell_1e4a0acb5386'), icon: History },
    { href: '/liuyao', label: t('shell_d36cfe91e5a6'), icon: Dices },
  ];

  const MOBILE_ACCOUNT_LINKS: MobileNavLink[] = [
    { href: '/membership', label: t('shell_36322ef47c05'), icon: Crown },
    { href: '/profile/edit', label: t('shell_bbbbe60758d0'), icon: FileEdit },
    { href: '/account', label: t('shell_6c2eb6ceec1d'), icon: User },
    { href: '/feedback', label: t('shell_2745ccb884fc'), icon: MessageSquare },
  ];

  const isActivePath = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header
        className="ink-site-header fixed top-0 z-50 w-full border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-sm)]"
      >
        <div className="mx-auto flex h-16 w-full items-center justify-between px-4 md:px-6 lg:px-10">

          {/* ── Left: Logo + Desktop Nav ── */}
          <div className="flex items-center gap-6 lg:gap-10">
            <Link href={me ? "/dashboard" : "/"} className="group shrink-0 flex items-center">
              {/* Mobile logo */}
              <Image
                src="/yifan_mobile_logo.png"
                alt={t('shell_da69aa1b1d50')}
                width={48}
                height={48}
                className="w-12 h-12 object-contain group-hover:scale-105 transition-transform duration-200 lg:hidden"
              />
              <span aria-hidden="true" className="ink-wordmark lg:hidden">{t('shell_da69aa1b1d50')}</span>
              {/* Desktop logo */}
              <Image
                src="/yifan_logo.png"
                alt={t('shell_da69aa1b1d50')}
                width={140}
                height={140}
                className="hidden lg:block w-32 h-auto group-hover:scale-105 transition-transform duration-200"
              />
            </Link>

            {/* Desktop nav — only show on lg+ */}
            <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
              {NAV_LINKS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={isActivePath(l.href) ? 'page' : undefined} className={navLinkClass}>
                  {displayLabel(l.label)}
                </Link>
              ))}
            </nav>
          </div>

          {/* ── Right: Actions ── */}
          <div className="flex items-center gap-2">
            {!me ? (
              <UiButton variant="plain" onClick={goLogin} className={`${outlineBtnClass} !h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]`}>
                {t('shell_e5533fd28356')}</UiButton>
            ) : (
              <>
                {/* 个人中心 — icon only on md, text on lg+ */}
                <Link href="/dashboard" className={`${outlineBtnClass} hidden lg:flex`} title={t('shell_0899ad69278a')}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">{t('shell_0899ad69278a')}</span>
                </Link>

                {/* 管理后台 — icon only on md, text on lg+ */}
                {me.is_admin && (
                  <Link href="/admin" className={`${outlineBtnClass} hidden lg:flex`} title={t('shell_87354adb1c31')}>
                    <Settings className="w-4 h-4 shrink-0" />
                    <span className="hidden lg:inline">{t('shell_87354adb1c31')}</span>
                  </Link>
                )}

                {/* User Dropdown */}
                <div className="relative hidden lg:block" ref={menuRef}>
                  <UiButton variant="plain"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 hover:border-[var(--color-border-accent)] hover:shadow-sm transition-all"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--color-primary)] text-white text-xs font-semibold shrink-0">
                      {(me.nickname || me.username || 'U').slice(0, 1).toUpperCase()}
                    </span>
                    <span className="text-[var(--color-text-primary)] text-sm font-medium hidden sm:inline max-w-[80px] truncate">
                      {me.nickname || me.username}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[var(--color-text-muted)] transition-transform shrink-0 ${menuOpen ? 'rotate-180' : ''}`}
                    />
                  </UiButton>

                  {menuOpen && (
                    <UiCard
                      role="menu"
                      aria-label={t('shell_c65e5e3b0b6a')}
                      className="absolute right-0 mt-2 w-48 overflow-hidden rounded-[var(--radius-lg)] card animate-scale-in shadow-lg"
                    >
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <LayoutDashboard className="w-4 h-4 shrink-0" />
                        {t('shell_0899ad69278a')}</Link>
                      <Link
                        href="/membership"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Crown className="w-4 h-4 shrink-0" />
                        {t('shell_36322ef47c05')}</Link>
                      <Link
                        href="/profile/edit"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <FileEdit className="w-4 h-4 shrink-0" />
                        {t('shell_bbbbe60758d0')}</Link>
                      <Link
                        href="/history"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <History className="w-4 h-4 shrink-0" />
                        {t('shell_1bab1fbf3bb3')}</Link>
                      <Link
                        href="/feedback"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" />
                        {t('shell_2745ccb884fc')}</Link>
                      <div className="h-px bg-[var(--color-border)]" />
                      <Link
                        href="/account"
                        role="menuitem"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <User className="w-4 h-4 shrink-0" />
                        {t('shell_6c2eb6ceec1d')}</Link>
                      <div className="h-px bg-[var(--color-border)]" />
                      <UiButton variant="plain"
                        role="menuitem"
                        onClick={doLogout}
                        className="flex items-center gap-3 w-full px-4 py-3 text-left text-sm text-[var(--color-primary)] hover:bg-[var(--color-bg-hover)] transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {t('shell_3ab8cc15939f')}</UiButton>
                    </UiCard>
                  )}
                </div>
              </>
            )}

            {/* 汉堡菜单 — only visible below lg */}
            <div className="lg:hidden">
              <UiButton variant="icon"
                className={`flex h-11 w-11 items-center justify-center rounded-[3px] border transition-colors ml-1 ${
                  mobileNavOpen
                    ? 'border-[var(--color-primary)] bg-[var(--color-bg-elevated)] text-[var(--color-primary)]'
                    : 'border-transparent text-[var(--color-text-secondary)] hover:border-[var(--color-border)] hover:bg-[var(--color-bg-hover)]'
                }`}
                onClick={() => {
                  setMenuOpen(false);
                  setMobileNavOpen((v) => !v);
                }}
                aria-label={t('shell_e35a36e26d52')}
                aria-expanded={mobileNavOpen}
              >
                {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </UiButton>
            </div>
          </div>
        </div>

      </header>

      {/* ── Mobile Nav Drawer ── */}
      {mobileNavOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-16 z-[45] lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="absolute inset-0 bg-[rgba(42,37,34,0.28)]" />
          <nav
            aria-label={t('shell_2cb18aff9803')}
            className="absolute left-2 right-2 top-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-[4px] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[0_16px_44px_rgba(60,40,20,0.16)] animate-slide-down"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
              {me ? (
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-text-inverse)]">
                    {(me.nickname || me.username || 'U').slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                      {me.nickname || me.username}
                    </div>
                    <div className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                      {t('shell_9ab67c7d5e5b')}</div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-[13px] font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
                    {t('shell_88c4627019bc')}</div>
                  <div className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {t('shell_6768dbeb4da6')}</div>
                </div>
              )}
              <UiButton variant="icon"
                type="button"
                aria-label={t('shell_46c75b2e0db7')}
                onClick={() => setMobileNavOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-[3px] border border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.6} />
              </UiButton>
            </div>

            <div className="grid grid-cols-1 gap-px bg-[var(--color-border)] sm:grid-cols-2">
              {MOBILE_APP_LINKS.map((l) => {
                const Icon = l.icon;
                const active = isActivePath(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-14 items-center justify-between gap-3 bg-[var(--color-bg-elevated)] px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)] ${
                      active
                        ? 'text-[var(--color-primary)]'
                        : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
                    }`}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <span className="flex items-center gap-3">
                      {Icon && <Icon className="h-5 w-5 shrink-0 text-[var(--color-text-secondary)]" strokeWidth={1.6} />}
                      <span>{displayLabel(l.label)}</span>
                    </span>
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />}
                  </Link>
                );
              })}
            </div>

            {me && (
              <div className="border-t border-[var(--color-border)] px-4 py-5">
                <div className="mb-2 text-[13px] font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
                  {t('shell_061246bd31e0')}</div>
                <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[3px] border border-[var(--color-border)] bg-[var(--color-border)]">
                  {me.is_admin && (
                    <Link
                      href="/admin"
                      className="flex min-h-12 items-center gap-3 bg-[var(--color-bg-elevated)] px-3 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
                      onClick={() => setMobileNavOpen(false)}
                    >
                      <Settings className="h-4.5 w-4.5 shrink-0 text-[var(--color-text-secondary)]" strokeWidth={1.6} />
                      {t('shell_87354adb1c31')}</Link>
                  )}

                  {MOBILE_ACCOUNT_LINKS.map((l) => {
                    const Icon = l.icon;
                    const active = isActivePath(l.href);
                    return (
                      <Link
                        key={l.href}
                        href={l.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-12 items-center justify-between gap-3 bg-[var(--color-bg-elevated)] px-3 text-sm font-medium transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)] ${
                          active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]'
                        }`}
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <span className="flex items-center gap-3">
                          {Icon && <Icon className="h-4.5 w-4.5 shrink-0 text-[var(--color-text-secondary)]" strokeWidth={1.6} />}
                          <span>{displayLabel(l.label)}</span>
                        </span>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />}
                      </Link>
                    );
                  })}

                  <UiButton variant="plain"
                    type="button"
                    className="flex min-h-12 w-full items-center gap-3 bg-[var(--color-bg-elevated)] px-3 text-left text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)]"
                    onClick={doLogout}
                  >
                    <LogOut className="h-4.5 w-4.5 shrink-0" strokeWidth={1.6} />
                    {t('shell_3ab8cc15939f')}</UiButton>
                </div>
              </div>
            )}

            <div className={`px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] ${me ? 'pt-0' : 'pt-5'}`}>
              <div className="mb-2 text-[13px] font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
                {t('shell_ca66c2da6f5b')}</div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {NAV_LINKS.map((l) => {
                  const active = isActivePath(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center rounded-[3px] px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)] ${
                        active
                          ? 'bg-[var(--color-bg-hover)] text-[var(--color-primary)]'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'
                      }`}
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {displayLabel(l.label)}
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
