"use client";
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Mail } from "lucide-react";
import Footer from "@/app/components/Footer";
import styles from "./faq.module.css";

const FAQ_GROUPS = [
  {
    label: localizedText('ui_fdce8b768b913d'),
    title: localizedText('ui_35fa2caa4fd025'),
    items: [
      {
        question: localizedText('ui_9aaa02fd69fdf1'),
        answer:
          localizedText('ui_6fceaa244dba2f'),
      },
      {
        question: localizedText('ui_bae68bdf03a024'),
        answer:
          localizedText('ui_d4703c422c1d65'),
      },
      {
        question: localizedText('ui_ac31a96ec11ccd'),
        answer:
          localizedText('ui_a732bc885aa5ec'),
      },
      {
        question: localizedText('ui_e5aee944f8de8a'),
        answer:
          localizedText('ui_cc5bbe56bc46ea'),
      },
    ],
  },
  {
    label: localizedText('ui_6f914f4095ab9b'),
    title: localizedText('ui_96b74ddab688e0'),
    items: [
      {
        question: localizedText('ui_19093c6210fb29'),
        answer:
          localizedText('ui_d4348652daafea'),
      },
      {
        question: localizedText('ui_29a6040ed7fc91'),
        answer:
          localizedText('ui_c97ebe19ecb4fa'),
      },
      {
        question: localizedText('ui_fa4210ec802edc'),
        answer:
          localizedText('ui_f1d2090233926a'),
      },
      {
        question: localizedText('ui_96c241ed589dbb'),
        answer:
          localizedText('ui_021b0712aec89e'),
      },
      {
        question: localizedText('ui_d111219db0acd3'),
        answer:
          localizedText('ui_60e8536ef120f5'),
      },
      {
        question: localizedText('ui_500e192598ed62'),
        answer:
          localizedText('ui_53afee3724294c'),
      },
      {
        question: localizedText('ui_234cd98fb10092'),
        answer:
          localizedText('ui_f0e1b33cc42b36'),
      },
    ],
  },
  {
    label: localizedText('ui_55f721d6774f87'),
    title: localizedText('ui_a149bae022bce8'),
    items: [
      {
        question: localizedText('ui_7ac7a20cbe0be4'),
        answer:
          localizedText('ui_7aa9a10aee58d5'),
      },
      {
        question: localizedText('ui_88b8dc846346fe'),
        answer:
          localizedText('ui_89fe4f26f40ee4'),
      },
      {
        question: localizedText('ui_5070986865c9ed'),
        answer:
          localizedText('ui_d94b4e9ef0f05e'),
      },
      {
        question: localizedText('ui_57425f75df30d5'),
        answer:
          localizedText('ui_e52f62df0b7f6f'),
      },
      {
        question: localizedText('ui_37603074f0552d'),
        answer:
          localizedText('ui_4957ee3f214ec5'),
      },
    ],
  },
  {
    label: localizedText('ui_6b97014f46fdfa'),
    title: localizedText('ui_e11405643cfb2c'),
    items: [
      {
        question: localizedText('ui_9dad3da695556d'),
        answer:
          localizedText('ui_9019d3f2e865fe'),
      },
      {
        question: localizedText('ui_a808f93d136798'),
        answer:
          localizedText('ui_6d57eaa2350e0a'),
      },
      {
        question: localizedText('ui_c69c41960c58ad'),
        answer:
          localizedText('ui_9a1eb7e970236c'),
      },
    ],
  },
] as const;

type FaqKey = `${number}-${number}`;

export default function FaqPage() {
  const [openFaq, setOpenFaq] = useState<FaqKey | null>("0-0");

  return (
    <main className={`${styles.faq} min-h-full pt-8`}>
      <section className="px-5 pt-10 pb-10 sm:px-6 md:pt-20 md:pb-16">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div className="space-y-5">
            <p className="text-[0.75rem] uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              {localizedText('ui_54a6b870652fb6')}</p>
            <h1
              className="max-w-3xl text-[1.875rem] leading-[1.45] font-medium text-[var(--color-text-primary)] md:text-[2.5rem] lg:text-[2.75rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_40aee743023a00')}<span className="block">{localizedText('ui_16df2db162db0b')}</span>
            </h1>
          </div>

          <div className="border-t border-[var(--color-border)] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="text-[1rem] leading-[1.8] text-[var(--color-text-body)] md:text-[1.0625rem]">
              {localizedText('ui_10a7bfcefa88a8')}</p>
            <p className="mt-5 text-base leading-[1.8] text-[var(--color-text-secondary)]">
              {localizedText('ui_49674d92d08738')}</p>
          </div>
        </div>
      </section>

      <section className="px-5 pb-12 sm:px-6 md:pb-20">
        <div className="mx-auto max-w-6xl space-y-12">
          {FAQ_GROUPS.map((group, groupIndex) => (
            <section
              key={group.label}
              className="grid gap-6 border-t border-[var(--color-border)] pt-8 lg:grid-cols-[0.32fr_1fr]"
            >
              <header className="space-y-3">
                <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                  {displayLabel(group.label)}
                </p>
                <h2
                  className="text-[1.375rem] leading-[1.35] font-medium text-[var(--color-text-primary)] md:text-[1.625rem]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {displayLabel(group.title)}
                </h2>
              </header>

              <div className="border border-[var(--color-border)] bg-[var(--color-bg-card)]">
                {group.items.map((faq, itemIndex) => {
                  const key: FaqKey = `${groupIndex}-${itemIndex}`;
                  const isOpen = openFaq === key;

                  return (
                    <div key={faq.question} className="border-t border-[var(--color-border)] first:border-t-0">
                      <UiButton variant="plain"
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : key)}
                        className="grid min-h-14 w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-5 text-left whitespace-normal transition-colors hover:bg-[var(--color-bg-hover)] focus-visible:bg-[var(--color-bg-hover)] md:gap-4 md:px-6"
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${key}`}
                        id={`faq-question-${key}`}
                      >
                        <span className="font-mono text-[0.75rem] text-[var(--color-text-hint)] tabular-nums">
                          {displayLabel(String(itemIndex + 1).padStart(2, "0"))}
                        </span>
                        <span className="text-[1rem] font-medium text-[var(--color-text-primary)]">
                          {displayLabel(faq.question)}
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 text-[var(--color-text-muted)] transition-transform ${isOpen ? "rotate-180 text-[var(--color-primary)]" : ""}`}
                          aria-hidden="true"
                        />
                      </UiButton>
                        <div
                          id={`faq-answer-${key}`}
                          role="region"
                          aria-labelledby={`faq-question-${key}`}
                          hidden={!isOpen}
                          className="px-4 pb-6 text-base leading-[1.9] text-[var(--color-text-secondary)] md:px-6"
                        >
                          <p>{displayLabel(faq.answer)}</p>
                        </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="px-5 py-12 sm:px-6 md:py-20" style={{ background: "var(--color-bg-alt)" }}>
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.85fr_1fr] lg:items-center">
          <div className="space-y-3">
            <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
              {localizedText('ui_3b2bd7c78ebef9')}</p>
            <h2
              className="text-[1.75rem] leading-[1.3] font-medium text-[var(--color-text-primary)] md:text-[2.25rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_380c62668cf287')}</h2>
            <p className="max-w-xl text-base leading-[1.8] text-[var(--color-text-secondary)]">
              {localizedText('ui_fb7d28645c6ed7')}</p>
          </div>

          <div className="space-y-5 lg:justify-self-end">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/contact" className="btn btn-primary group">
                {localizedText('ui_c044f887b35d4c')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="/register" className="btn btn-secondary group">
                {localizedText('ui_8bb5c46dd1d573')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-[var(--color-text-secondary)]">
              <Link href="/pricing" className="inline-flex min-h-11 items-center underline underline-offset-4">{localizedText('ui_df80613fc6e564')}</Link>
              <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">{localizedText('ui_e464b41fd5c45b')}</Link>
            </p>
            <a
              href="mailto:windy46825@163.com"
              className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>{localizedText('ui_84ed83c2fea66d')}</span>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
