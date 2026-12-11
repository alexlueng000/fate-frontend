'use client';
import { t as localizedText } from '@/app/lib/i18n';

import { Card as UiCard } from '@/app/components/ui';


import Link from 'next/link';
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import Footer from '@/app/components/Footer';

export default function ContactPage() {
  return (
    <main className="min-h-full flex flex-col pt-8">
      <div className="flex-1 pb-12 px-4">
        <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {localizedText('ui_d66f4359dae371')}</Link>

        <div className="text-center mb-12">
          <h1
            className="text-4xl font-bold text-[var(--color-text-primary)] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_c044f887b35d4c')}</h1>
          <p className="text-[var(--color-text-muted)]">
            {localizedText('ui_9d119b696eb886')}</p>
        </div>

        <div className="space-y-4">
          <UiCard className="card p-6 flex items-center gap-4 hover:border-[var(--color-primary)]/30 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-gold)] flex items-center justify-center flex-shrink-0">
              <Mail className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-1">
                {localizedText('ui_1b2714b812d42f')}</h3>
              <a
                href="mailto:windy46825@163.com"
                className="text-[var(--color-primary)] hover:underline"
              >
                windy46825@163.com
              </a>
            </div>
          </UiCard>

          <UiCard className="card p-6 flex items-center gap-4 hover:border-[var(--color-gold)]/30 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-gold)] to-[var(--color-gold-light)] flex items-center justify-center flex-shrink-0">
              <MessageCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-1">
                {localizedText('ui_1857aa1f217131')}</h3>
              <p className="text-[var(--color-text-muted)]">
                {localizedText('ui_c55dd6eb6301a8')}</p>
            </div>
          </UiCard>

          <UiCard className="card p-6 bg-gradient-to-br from-[var(--color-bg-elevated)] to-[var(--color-bg-hover)]">
            <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">
              {localizedText('ui_45a6d115fdfb29')}</h3>
            <p className="text-[var(--color-text-secondary)] text-sm mb-3">
              {localizedText('ui_d821b13cec106e')}</p>
            <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
              <li>{localizedText('ui_51c5ae735b97d9')}<Link href="/register" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_7d7ad07ca0f9d3')}</Link></li>
              <li>{localizedText('ui_67789913e4e324')}<Link href="/panel" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_69e7a943ab4e3d')}</Link>{localizedText('ui_b485a47587a6ae')}</li>
              <li>{localizedText('ui_978c357dd23c03')}<Link href="/privacy" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_e464b41fd5c45b')}</Link></li>
              <li>{localizedText('ui_ede1cbd9c2b282')}<Link href="/terms" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_9303687a9ccf13')}</Link></li>
            </ul>
          </UiCard>

          <UiCard className="card p-6 text-center">
            <p className="text-[var(--color-text-secondary)] text-sm">
              {localizedText('ui_1b84399ed11b8e')}<strong>{localizedText('ui_9cc0e8a776e551')}</strong> {localizedText('ui_8c0fb1ce944ac6')}</p>
          </UiCard>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
