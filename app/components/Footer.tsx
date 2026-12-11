'use client';
import { t } from '@/app/lib/i18n';


import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="ink-site-footer border-t border-[var(--color-border)] py-8 px-4 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Copyright + 备案号 */}
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
          <span className="text-[var(--color-text-secondary)] text-sm">
            {t('shell_65fee6f7ab9b')}</span>
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <Image
              src="/beian.png"
              alt={t('shell_d23c3f08fee7')}
              width={16}
              height={16}
              className="opacity-80"
            />
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--color-gold)] transition-colors"
            >
              {t('shell_75c311bde1f7')}</a>
          </div>
        </div>

        {/* Right: Links */}
        <nav className="flex items-center gap-6 text-sm text-[var(--color-text-muted)]">
          <Link href="/contact" className="hover:text-[var(--color-gold)] transition-colors">
            {t('shell_c044f887b35d')}</Link>
          <Link href="/pricing" className="hover:text-[var(--color-gold)] transition-colors">
            {t('shell_36322ef47c05')}</Link>
          <Link href="/privacy" className="hover:text-[var(--color-gold)] transition-colors">
            {t('shell_e464b41fd5c4')}</Link>
          <Link href="/terms" className="hover:text-[var(--color-gold)] transition-colors">
            {t('shell_c3bc331fbfb4')}</Link>
        </nav>
      </div>
    </footer>
  );
}
