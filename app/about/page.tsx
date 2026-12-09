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
  "提供参考，不替你下结论",
  "用白话解释，不制造焦虑",
  "记得你说过的事，而不是每次从零开始",
  "保护你的个人资料与使用记录",
] as const;

export default function AboutPage() {
  return (
    <main className={`${styles.about} min-h-full pt-8`}>
      <section className="px-5 pt-10 pb-10 sm:px-6 md:pt-20 md:pb-16">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-end">
          <div className="space-y-6">
            <p className="text-[0.75rem] uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              关于易凡 · 每天一点陪伴
            </p>
            <h1
              className="max-w-3xl text-[1.875rem] leading-[1.45] font-medium text-[var(--color-text-primary)] md:text-[2.5rem] lg:text-[2.75rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              我们想做的，
              <span className="block">是一个能长期相处的命理助手。</span>
            </h1>
            <p className="text-base leading-[1.9] text-[var(--color-text-secondary)] md:text-lg">
              用八字看你的底色，用六爻看一件具体的事。
              <span className="block">它记得你是谁，也记得你最近在经历什么。</span>
            </p>
          </div>

          <div className="space-y-6 border-t border-[var(--color-border)] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="text-[1rem] leading-[1.8] text-[var(--color-text-body)] md:text-[1.0625rem]">
              易凡基于传统文化与 AI，帮你把复杂的命理概念转成更容易理解的语言。
            </p>
            <p className="text-base leading-[1.9] text-[var(--color-text-secondary)]">
              它不替你做决定，只提供参考视角。每天一句轻提醒，想聊的时候可以接着之前的对话继续。
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:px-6 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-8">
            <header className="space-y-3">
              <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                我们的原则
              </p>
              <h2
                className="text-[1.75rem] leading-[1.3] font-medium text-[var(--color-text-primary)] md:text-[2.25rem]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                我们相信，好的陪伴应该让人更自由。
              </h2>
            </header>

            <ol className="space-y-5">
              {BELIEFS.map((item, idx) => (
                <li
                  key={item}
                  className="grid grid-cols-[auto_1fr] items-baseline gap-4 border-t border-[var(--color-border)] pt-5 first:border-t-0 first:pt-0"
                >
                  <span className="font-mono text-[0.75rem] text-[var(--color-primary)] tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="text-base leading-[1.8] font-medium text-[var(--color-text-primary)] md:text-[1.125rem]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {item}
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
              内容边界
            </h2>
            <p className="mt-4 text-base leading-[1.8] text-[var(--color-text-body)]">
              本平台内容由 AI 基于传统文化资料生成，仅供文化研究、娱乐与个人参考，不构成医疗、投资、法律或其他专业建议。
            </p>
            <p className="mt-4 text-base leading-[1.8] text-[var(--color-text-secondary)]">
              如果你正面对疾病、财务、法律或重大心理压力，请优先寻求对应领域的专业帮助。
            </p>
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
              从一次个人分析开始。
            </h2>
            <p className="max-w-xl text-base leading-[1.8] text-[var(--color-text-secondary)]">
              先建立你的命盘，看看它怎么理解你。
            </p>
          </div>

          <div className="space-y-5 lg:justify-self-end">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/register" className="btn btn-primary group">
                免费生成个人分析
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="/pricing" className="btn btn-secondary group">
                查看套餐与额度
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>

            <address className="space-y-3 not-italic">
              <a
                href="mailto:windy46825@163.com"
                className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>客服邮箱：windy46825@163.com</span>
              </a>
              <p className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)]">
                <AtSign className="h-4 w-4" aria-hidden="true" />
                <span>微信公众号：FateInsight</span>
              </p>
            </address>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
