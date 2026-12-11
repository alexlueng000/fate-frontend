import { displayLabel } from '@/app/lib/i18n/display';
import { t as localizedText } from '@/app/lib/i18n';
import Link from "next/link";
import { ChevronRight } from "lucide-react";

/**
 * FAQ preview section for the landing page.
 * Server-rendered with native <details>/<summary> so the content
 * is fully crawlable without JavaScript. Mirrors the FAQPage JSON-LD
 * injected in app/page.tsx.
 */

export const LANDING_FAQS = [
  {
    question: localizedText('ui_fa4210ec802edc'),
    answer:
      localizedText('ui_f1d2090233926a'),
  },
  {
    question: localizedText('ui_9aaa02fd69fdf1'),
    answer:
      localizedText('ui_7bf92e712d84c9'),
  },
  {
    question: localizedText('ui_ac31a96ec11ccd'),
    answer:
      localizedText('ui_ee2bcafbed515c'),
  },
  {
    question: localizedText('ui_96c241ed589dbb'),
    answer:
      localizedText('ui_d11f710c545b18'),
  },
  {
    question: localizedText('ui_88b8dc846346fe'),
    answer:
      localizedText('ui_a94e6a5a4729fe'),
  },
] as const;

export default function FaqPreview() {
  return (
    <section className="px-6 py-20 md:py-28" style={{ background: "var(--color-bg-elevated)" }}>
      <div className="mx-auto max-w-3xl space-y-12">
        <header className="space-y-3">
          <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
            {localizedText('ui_45a6d115fdfb29')}</p>
          <h2
            className="text-[1.75rem] md:text-[2rem] lg:text-[2.25rem] leading-[1.25] font-medium text-[var(--color-text-primary)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {localizedText('ui_7eab2e7f9770df')}</h2>
          <p className="text-[1rem] leading-relaxed text-[var(--color-text-secondary)]">
            {localizedText('ui_124ef0446e890e')}</p>
        </header>

        <div className="border border-[var(--color-border)] bg-[var(--color-bg-card)]">
          {LANDING_FAQS.map((faq, idx) => (
            <details
              key={faq.question}
              className="group border-t border-[var(--color-border)] first:border-t-0"
              open={idx === 0}
            >
              <summary className="grid w-full cursor-pointer list-none grid-cols-[auto_1fr] items-baseline gap-4 px-5 py-5 transition-colors hover:bg-[var(--color-bg-hover)] md:px-6 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[0.75rem] text-[var(--color-text-hint)] tabular-nums" aria-hidden="true">
                  {displayLabel(String(idx + 1).padStart(2, "0"))}
                </span>
                <span className="text-[1rem] font-medium text-[var(--color-text-primary)]">
                  {displayLabel(faq.question)}
                </span>
              </summary>
              <div className="grid grid-cols-[auto_1fr] gap-4 px-5 pb-6 text-[0.9375rem] leading-[1.8] text-[var(--color-text-secondary)] md:px-6">
                <span className="w-[1.75rem]" aria-hidden="true" />
                <p>{displayLabel(faq.answer)}</p>
              </div>
            </details>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/faq"
            className="group inline-flex items-center gap-1 text-[0.9375rem] font-medium text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            {localizedText('ui_27a2269f37db70')}<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
