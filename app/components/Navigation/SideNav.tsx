'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import styles from './SideNav.module.css';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import NavLink from './NavLink';
import { PRIMARY_NAV, SECONDARY_NAV } from './items';

const STORAGE_KEY = 'sidenav_collapsed';

export default function SideNav() {
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === '1') setCollapsed(true);
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  };

  return (
    <aside
      className={`${styles.inkSidebar} ${collapsed ? styles.collapsed : ''} group relative hidden sm:flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg-elevated)] flex-shrink-0 transition-[width] duration-200 motion-reduce:transition-none ${
        collapsed ? 'w-14' : 'w-20 lg:w-44'
      }`}
    >
      <nav aria-label={t('shell_9bae68040509')} className={`flex flex-col gap-1 p-3 pt-4 ${styles.primary}`}>
        {PRIMARY_NAV.map(({ href, Icon, longLabel }) => (
          <NavLink
            key={href}
            href={href}
            icon={<Icon size={20} strokeWidth={1.5} />}
            vertical
            collapsed={collapsed}
          >
            {displayLabel(longLabel)}
          </NavLink>
        ))}
      </nav>

      <details className={styles.more} onToggle={(event) => setMoreOpen(event.currentTarget.open)}><summary aria-label={displayLabel(moreOpen ? t('shell_6bbb9376dac3') : t('shell_9c7a9fcee92f'))} title={displayLabel(moreOpen ? t('shell_6bbb9376dac3') : t('shell_9c7a9fcee92f'))}>···<span className={collapsed ? "sr-only" : ""}>{displayLabel(moreOpen ? t('shell_afd4b783536b') : t('shell_38844b135cf7'))}</span></summary><nav aria-label={t('shell_261442e3f618')} className={`flex flex-col gap-1 border-t border-[var(--color-border)] p-3 ${styles.secondary}`}>
        {SECONDARY_NAV.map(({ href, Icon, longLabel }) => (
          <NavLink
            key={href}
            href={href}
            icon={<Icon size={20} strokeWidth={1.5} />}
            vertical
            collapsed={collapsed}
          >
            {displayLabel(longLabel)}
          </NavLink>
        ))}
      </nav>

      </details>

      {!collapsed && <div className={styles.motto} aria-hidden="true"><span>{t('shell_4ab098e7a88a')}</span><span>{t('shell_87a9997dd1c9')}</span></div>}

      <UiButton variant="plain"
        type="button"
        onClick={toggle}
        aria-label={displayLabel(collapsed ? t('shell_eea954b92548') : t('shell_ce1d67c2703c'))}
        title={displayLabel(collapsed ? t('shell_00bd3960fea8') : t('shell_afd4b783536b'))}
        className="absolute top-6 -right-3 z-10 flex items-center justify-center w-11 h-11 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] opacity-60 hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--color-primary)] hover:text-[var(--color-text-inverse)] hover:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(181,68,52,0.12)] transition-colors duration-200 motion-reduce:transition-none"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </UiButton>
    </aside>
  );
}
