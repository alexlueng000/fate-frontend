'use client';
import { t as localizedText } from '@/app/lib/i18n';

import { Card as UiCard } from '@/app/components/ui';


import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Footer from '@/app/components/Footer';

export default function TermsPage() {
  return (
    <main className="min-h-full flex flex-col pt-8">
      <div className="flex-1 pb-12 px-4">
        <div className="max-w-4xl mx-auto">
        {/* 返回链接 */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {localizedText('ui_d66f4359dae371')}</Link>

        {/* 标题 */}
        <div className="text-center mb-12">
          <h1
            className="text-4xl font-bold text-[var(--color-text-primary)] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_9303687a9ccf13')}</h1>
          <p className="text-[var(--color-text-muted)]">
            {localizedText('ui_79c0e492fd4220')}</p>
        </div>

        {/* 内容 */}
        <UiCard className="card p-8 space-y-6 text-[var(--color-text-secondary)] leading-relaxed">
          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_eef136e512fcde')}</h2>
            <p>
              {localizedText('ui_40b887b9d5e0f7')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_5a91566ca59733')}</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>{localizedText('ui_358f86a8d6c2a2')}</li>
              <li>{localizedText('ui_edfa1bc218fc6b')}</li>
              <li>{localizedText('ui_09648fcdf6b494')}</li>
              <li>{localizedText('ui_ff28dff9d8cb04')}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_8daa40e9d75455')}</h2>
            <p>
              {localizedText('ui_75b3c46edf6840')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_34c286a967b14c')}</h2>
            <p>
              {localizedText('ui_4744268c2cf5c9')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_624b4ac40f8f67')}</h2>
            <p>
              {localizedText('ui_48fb095cf42104')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_a7f5f50ab1922c')}</h2>
            <p>
              {localizedText('ui_65d0993166f633')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_2d99bcc0b8f8fd')}</h2>
            <p>
              {localizedText('ui_1c76a522ee24e8')}</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_97e3adc749dc26')}</h2>
            <p>
              {localizedText('ui_80381e2c3277cd')}<Link href="/contact" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_c044f887b35d4c')}</Link>{localizedText('ui_2100573b3accd8')}</p>
          </section>
        </UiCard>
        </div>
      </div>
      <Footer />
    </main>
  );
}
