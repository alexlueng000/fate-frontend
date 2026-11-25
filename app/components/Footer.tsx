'use client';
import { useTranslations } from 'next-intl';
import { overseas, paymentsEnabled } from '../../i18n/config';
import Link from 'next/link';
import Image from 'next/image';
export default function Footer() {
    const t = useTranslations('Home');
    return (<footer className="ink-site-footer border-t border-[var(--color-border)] py-8 px-4 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Copyright + 备案号 */}
        {!overseas && <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
          <span className="text-[var(--color-text-secondary)] text-sm">{t("text85")}</span>
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <Image src="/beian.png" alt={t("text86")} width={16} height={16} className="opacity-80"/>
            <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-gold)] transition-colors">
              粤ICP备2026028177号-1
            </a>
          </div>
        </div>}

        {/* Right: Links */}
        <nav className={`flex items-center gap-6 text-sm text-[var(--color-text-muted)] ${overseas ? 'md:ml-auto' : ''}`}>
          <Link href="/contact" className="hover:text-[var(--color-gold)] transition-colors">{t("text87")}</Link>
          {paymentsEnabled && <Link href="/pricing" className="hover:text-[var(--color-gold)] transition-colors">{t("text52")}</Link>}
          <Link href="/privacy" className="hover:text-[var(--color-gold)] transition-colors">{t("text51")}</Link>
          <Link href="/terms" className="hover:text-[var(--color-gold)] transition-colors">{t("text88")}</Link>
        </nav>
      </div>
    </footer>);
}
