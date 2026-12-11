'use client';
import { t as localizedText } from '@/app/lib/i18n';

import { Card as UiCard } from '@/app/components/ui';


import Link from 'next/link';
import { ArrowLeft, Shield, Lock, Eye, Database } from 'lucide-react';
import Footer from '@/app/components/Footer';

export default function PrivacyPage() {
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
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-gold)] mb-6">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1
            className="text-4xl font-bold text-[var(--color-text-primary)] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {localizedText('ui_e464b41fd5c45b')}</h1>
          <p className="text-[var(--color-text-muted)]">
            {localizedText('ui_411231802213d2')}</p>
        </div>

        {/* 内容 */}
        <div className="space-y-6">
          {/* 数据收集 */}
          <UiCard className="card p-8">
            <div className="flex items-center gap-3 mb-4">
              <Database className="w-6 h-6 text-[var(--color-primary)]" />
              <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {localizedText('ui_ccf3b690bb311f')}</h2>
            </div>
            <div className="space-y-3 text-[var(--color-text-secondary)]">
              <p><strong>{localizedText('ui_7d2f621aabeeaa')}</strong>{localizedText('ui_c3634a742b5607')}</p>
              <p><strong>{localizedText('ui_3e2848fea7cadc')}</strong>{localizedText('ui_1327af7cc8cc7c')}</p>
              <p><strong>{localizedText('ui_a1f6c9627c89ae')}</strong>{localizedText('ui_31b586d84e2272')}</p>
              <p><strong>{localizedText('ui_75ea146e19a1a1')}</strong>{localizedText('ui_fc268c69b1bd66')}</p>
            </div>
          </UiCard>

          {/* 数据使用 */}
          <UiCard className="card p-8">
            <div className="flex items-center gap-3 mb-4">
              <Eye className="w-6 h-6 text-[var(--color-gold)]" />
              <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {localizedText('ui_16b4e867e1913b')}</h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
              <li>{localizedText('ui_51f8318deb6b89')}</li>
              <li>{localizedText('ui_510ef1cb6cf42d')}</li>
              <li>{localizedText('ui_1d29f576512f21')}</li>
              <li>{localizedText('ui_b6007fe14c1266')}</li>
              <li>{localizedText('ui_0ddbf14fcc5813')}</li>
              <li>{localizedText('ui_01fef51da2dfbd')}</li>
            </ul>
          </UiCard>

          {/* 数据保护 */}
          <UiCard className="card p-8">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-6 h-6 text-[var(--color-primary)]" />
              <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {localizedText('ui_ca6bac9c5c7e07')}</h2>
            </div>
            <div className="space-y-3 text-[var(--color-text-secondary)]">
              <p><strong>{localizedText('ui_3dc89b7110d0bc')}</strong>{localizedText('ui_67929ecbc0de0d')}</p>
              <p><strong>{localizedText('ui_3471eafac27468')}</strong>{localizedText('ui_96fc007d3364ea')}</p>
              <p><strong>{localizedText('ui_720929c027beac')}</strong>{localizedText('ui_9b508ab954b8a2')}</p>
              <p><strong>{localizedText('ui_f74d259d70b36f')}</strong>{localizedText('ui_ca320796687984')}</p>
              <p><strong>{localizedText('ui_31803fcb516442')}</strong>{localizedText('ui_21e7b259b5c0bc')}</p>
              <p><strong>{localizedText('ui_7ecb8dda859664')}</strong>{localizedText('ui_82d9622771552b')}</p>
            </div>
          </UiCard>

          {/* 第三方共享 */}
          <UiCard className="card p-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_05fa330d2fc04f')}</h2>
            <p className="text-[var(--color-text-secondary)]">
              {localizedText('ui_bcacb40df81b94')}<strong>{localizedText('ui_c7ae73a94d4919')}</strong>{localizedText('ui_65ea3b8673222b')}</p>
            <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)] mt-3">
              <li>{localizedText('ui_7cfcc29d53d50c')}</li>
              <li>{localizedText('ui_470abfaea08e6c')}</li>
              <li>{localizedText('ui_1b500448ec1fd6')}</li>
              <li>{localizedText('ui_732e4f6d25fcad')}</li>
            </ul>
          </UiCard>

          {/* Cookies 和追踪技术 */}
          <UiCard className="card p-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_367ff3d2e86fef')}</h2>
            <p className="text-[var(--color-text-secondary)]">
              {localizedText('ui_1667e2cf942220')}</p>
            <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)] mt-3">
              <li><strong>{localizedText('ui_c19957ee5b10eb')}</strong>{localizedText('ui_db4449e387ef4d')}</li>
              <li><strong>{localizedText('ui_dbe4bf6e316572')}</strong>{localizedText('ui_98c3c9450e24d1')}</li>
              <li><strong>{localizedText('ui_138d3a46dc3d21')}</strong>{localizedText('ui_6c95592049fec4')}</li>
            </ul>
            <p className="text-[var(--color-text-secondary)] mt-3">
              {localizedText('ui_366a5b6abdb405')}</p>
          </UiCard>

          {/* 用户权利 */}
          <UiCard className="card p-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_06bfd902f63348')}</h2>
            <p className="text-[var(--color-text-secondary)] mb-3">
              {localizedText('ui_a6a4cb4c7b69e5')}</p>
            <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
              <li><strong>{localizedText('ui_fc8a7e59789e8b')}</strong>{localizedText('ui_755b8547238c59')}</li>
              <li><strong>{localizedText('ui_db0fd52b00c147')}</strong>{localizedText('ui_9d2df070163919')}</li>
              <li><strong>{localizedText('ui_a5dc8be0e30be3')}</strong>{localizedText('ui_93143e3fbf3861')}</li>
              <li><strong>{localizedText('ui_5dac6ab9f1b45e')}</strong>{localizedText('ui_3b66b85d4c821d')}</li>
              <li><strong>{localizedText('ui_6d0db8167a0fe3')}</strong>{localizedText('ui_7b46b8bfdfc6b2')}</li>
              <li><strong>{localizedText('ui_f7ed617c688976')}</strong>{localizedText('ui_12ce94271ef0b6')}</li>
            </ul>
            <p className="text-[var(--color-text-secondary)] mt-3">
              {localizedText('ui_353356fd75d935')}<Link href="/contact" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_c044f887b35d4c')}</Link>{localizedText('ui_bccc6621e13dda')}</p>
          </UiCard>

          {/* 未成年人保护 */}
          <UiCard className="card p-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_8b1d521e382836')}</h2>
            <p className="text-[var(--color-text-secondary)]">
              {localizedText('ui_c984880ec020a3')}</p>
          </UiCard>

          {/* 政策更新 */}
          <UiCard className="card p-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_d43d6c4896ad57')}</h2>
            <p className="text-[var(--color-text-secondary)]">
              {localizedText('ui_c1ee82069aee32')}</p>
          </UiCard>

          {/* 联系方式 */}
          <UiCard className="card p-8 bg-gradient-to-br from-[var(--color-bg-elevated)] to-[var(--color-bg-hover)]">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {localizedText('ui_c044f887b35d4c')}</h2>
            <p className="text-[var(--color-text-secondary)]">
              {localizedText('ui_1608e661cbce1c')}<Link href="/contact" className="text-[var(--color-primary)] hover:underline">{localizedText('ui_c044f887b35d4c')}</Link>{localizedText('ui_2100573b3accd8')}</p>
            <p className="text-[var(--color-text-secondary)] mt-3">
              {localizedText('ui_3a19841d846a90')}</p>
          </UiCard>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
