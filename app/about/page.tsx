import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Footer from "@/app/components/Footer";
import styles from "./about.module.css";

const BELIEFS = [
  localizedText('ui_284534cf3ed846'),
  localizedText('ui_062c93abedc02e'),
  localizedText('ui_ab8f11e20aa254'),
  localizedText('ui_4d91c26fe56cf8'),
] as const;

export default function AboutPage() {
  return (
    <main className={`${styles.about} min-h-full pt-8`}>
      <section className="px-5 pt-10 pb-10 sm:px-6 md:pt-20 md:pb-16">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-end">
          <div className="space-y-6">
            <p className="text-[0.75rem] uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              {localizedText('ui_cc06d7ac997883')}</p>
            <h1
              className="max-w-3xl text-[1.875rem] leading-[1.45] font-medium text-[var(--color-text-primary)] md:text-[2.5rem] lg:text-[2.75rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_364585a0c451b6')}<span className="block">{localizedText('ui_c6205a21297065')}</span>
            </h1>
            <p className="text-base leading-[1.9] text-[var(--color-text-secondary)] md:text-lg">
              {localizedText('ui_864aa74801f33b')}<span className="block">{localizedText('ui_ed04e6ec54ca84')}</span>
            </p>
          </div>

          <div className="space-y-6 border-t border-[var(--color-border)] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="text-[1rem] leading-[1.8] text-[var(--color-text-body)] md:text-[1.0625rem]">
              {localizedText('ui_c7ab2f335c131b')}</p>
            <p className="text-base leading-[1.9] text-[var(--color-text-secondary)]">
              {localizedText('ui_f93a14842326be')}</p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:px-6 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-8">
            <header className="space-y-3">
              <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                {localizedText('ui_d1a03ac9ddf028')}</p>
              <h2
                className="text-[1.75rem] leading-[1.3] font-medium text-[var(--color-text-primary)] md:text-[2.25rem]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {localizedText('ui_efc2b1a9e1e95e')}</h2>
            </header>

            <ol className="space-y-5">
              {BELIEFS.map((item, idx) => (
                <li
                  key={item}
                  className="grid grid-cols-[auto_1fr] items-baseline gap-4 border-t border-[var(--color-border)] pt-5 first:border-t-0 first:pt-0"
                >
                  <span className="font-mono text-[0.75rem] text-[var(--color-primary)] tabular-nums">
                    {displayLabel(String(idx + 1).padStart(2, "0"))}
                  </span>
                  <span
                    className="text-base leading-[1.8] font-medium text-[var(--color-text-primary)] md:text-[1.125rem]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {displayLabel(item)}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <aside className="self-start rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6 md:p-8">
            <div className="mb-6 flex h-10 w-10 items-center justify-center border border-[var(--color-border)] bg-[var(--color-bg)]">
              <ShieldCheck className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            </div>
            <h2
              className="text-[1.375rem] font-medium text-[var(--color-text-primary)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_b0ddf9f4ced603')}</h2>
            <p className="mt-4 text-base leading-[1.8] text-[var(--color-text-body)]">
              {localizedText('ui_7eb7bca23ceb93')}</p>
            <p className="mt-4 text-base leading-[1.8] text-[var(--color-text-secondary)]">
              {localizedText('ui_35bbf57c29866c')}</p>
          </aside>
        </div>
      </section>

      <section className="px-5 py-12 sm:px-6 md:py-20" style={{ background: "var(--color-bg-alt)" }}>
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.8fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex h-10 w-10 items-center justify-center border border-[var(--color-border)] bg-[var(--color-bg-card)]">
              <Sparkles className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            </div>
            <h2
              className="text-[1.75rem] leading-[1.3] font-medium text-[var(--color-text-primary)] md:text-[2.25rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {localizedText('ui_e910ee35a3339c')}</h2>
            <p className="max-w-xl text-base leading-[1.8] text-[var(--color-text-secondary)]">
              {localizedText('ui_9bf21c5f1c7eac')}</p>
          </div>

          <div className="space-y-5 lg:justify-self-end">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/register" className="btn btn-primary group">
                {localizedText('ui_8bb5c46dd1d573')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="/pricing" className="btn btn-secondary group">
                {localizedText('ui_df80613fc6e564')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>

            <address className="space-y-3 not-italic">
              <a
                href="mailto:windy46825@163.com"
                className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{localizedText('ui_84ed83c2fea66d')}</span>
              </a>
              <p className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)]">
                <AtSign className="h-4 w-4" aria-hidden="true" />
                <span>{localizedText('ui_728eddd4c7e95f')}</span>
              </p>
            </address>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
