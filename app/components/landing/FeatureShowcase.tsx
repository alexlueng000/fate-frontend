"use client";
import { t as localizedText } from '@/app/lib/i18n';


import MotionScene from "@/app/components/landing/MotionScene";
import FeatureCard from "./FeatureCard";
import BaziPreview from "./BaziPreview";
import EmotionChart from "./EmotionChart";
import HexagramPreview from "./HexagramPreview";

const FEATURES = [
  {
    id: "feature-bazi",
    title: localizedText('ui_32b3633f011e82'),
    subtitle: localizedText('ui_7894f1a8f11cce'),
    painPoints: [
      localizedText('ui_8299c9d712b711'),
      localizedText('ui_162b8dfb0b92b4'),
      localizedText('ui_8372d22dbce895'),
    ],
    solution: {
      intro: localizedText('ui_6d12cd1fe604f5'),
      points: [
        localizedText('ui_4ea99c36b966e4'),
        localizedText('ui_a41df3fa19b53d'),
        localizedText('ui_c5b34bb81dba7c'),
      ],
    },
    value: localizedText('ui_221b31e74d0a21'),
    visual: <BaziPreview />,
    ctaText: localizedText('ui_455ae3dfd21395'),
    ctaLink: "/analysis/start",
    themeColor: "var(--color-feature-bazi)",
    reversed: false,
  },
  {
    id: "feature-xinji",
    hidden: true,
    title: localizedText('ui_d9f0a74ef3f6ef'),
    subtitle: localizedText('ui_d9c606a0198eb3'),
    painPoints: [
      localizedText('ui_14d5e0286d3d56'),
      localizedText('ui_ccd4b8b2c41e53'),
      localizedText('ui_ea3c61c11389a9'),
    ],
    solution: {
      intro: localizedText('ui_3a6ad46ceca64b'),
      points: [
        localizedText('ui_28376c38b6586e'),
        localizedText('ui_28fea854d929b3'),
        localizedText('ui_3a53f82ae76670'),
        localizedText('ui_fea399b869057f'),
      ],
    },
    value: localizedText('ui_4459862448f84f'),
    visual: <EmotionChart />,
    ctaText: localizedText('ui_baa880d4a5bee2'),
    ctaLink: "/xinji",
    themeColor: "var(--color-feature-xinji)",
    reversed: true,
  },
  {
    id: "feature-liuyao",
    title: localizedText('ui_259d033cd2fabe'),
    subtitle: localizedText('ui_45735ec82eeff9'),
    painPoints: [
      localizedText('ui_eb09b11f6b1910'),
      localizedText('ui_a571e4c6fbd4fc'),
      localizedText('ui_1829a633ab6285'),
    ],
    solution: {
      intro: localizedText('ui_a110c0164a4992'),
      points: [
        localizedText('ui_a39b2ab50a8d0c'),
        localizedText('ui_4b848fa9872798'),
        localizedText('ui_c9885f82861023'),
        localizedText('ui_563f7902d5fe1a'),
      ],
    },
    value: localizedText('ui_38bdb0cea7f1e8'),
    visual: <HexagramPreview />,
    ctaText: localizedText('ui_5e66d30c8c7cdd'),
    ctaLink: "/liuyao",
    themeColor: "var(--color-feature-liuyao)",
    reversed: false,
  },
];

export default function FeatureShowcase() {
  const visibleFeatures = FEATURES.filter((f) => !f.hidden);

  return (
    <section
      className="px-6 py-20 md:py-28"
      style={{ background: "var(--color-bg)" }}
    >
      <div className="mx-auto max-w-5xl space-y-20 md:space-y-28">
        {/* 标题 */}
        <MotionScene>
          <header data-reveal className="space-y-3 text-center">
            <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
              {localizedText('ui_5997750ea5cffb')}</p>
            <h2
              className="text-[1.75rem] md:text-[2rem] lg:text-[2.25rem] font-medium leading-[1.25] text-[var(--color-text-primary)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_e243514326b49a')}</h2>
            <p className="mx-auto max-w-xl text-[1rem] md:text-[1.0625rem] text-[var(--color-text-secondary)] leading-relaxed">
              {localizedText('ui_2b97b3b8b6c8fd')}</p>
          </header>
        </MotionScene>

        {visibleFeatures.map((f) => (
          <FeatureCard key={f.id} {...f} />
        ))}
      </div>
    </section>
  );
}
