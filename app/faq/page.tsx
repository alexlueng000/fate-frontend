"use client";
import { Button as UiButton } from '@/app/components/ui';


import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Mail } from "lucide-react";
import Footer from "@/app/components/Footer";
import styles from "./faq.module.css";

const FAQ_GROUPS = [
  {
    label: "使用前",
    title: "开始之前",
    items: [
      {
        question: "我不懂八字，可以用吗？",
        answer:
          "可以，不必先学会术语。像平时聊天一样，说说你想了解的事就好。易凡会尽量用白话解释；遇到不明白的地方，也可以接着问，按自己的节奏慢慢了解。",
      },
      {
        question: "易凡文化适合什么样的问题？",
        answer:
          "更适合用来整理自我认知、情绪节奏、关系模式和具体选择中的思路。例如：最近为什么容易焦虑、适合怎样的工作方式、某个选择可以从哪些角度比较。它不适合替你做重大决定，也不应该被当作唯一依据。",
      },
      {
        question: "第一次使用需要准备什么？",
        answer:
          "建立八字命盘，需要准备出生日期、出生时间和出生地点。不确定出生时间时，建议先核对资料，不必为了完成表单随意填写。如果你想聊的是一件具体的事，也可以先从六爻开始，把问题和相关情况说清楚。",
      },
      {
        question: "八字和六爻，我该从哪个开始？",
        answer:
          "想了解自己的底色、做事方式与长期节奏，可以从八字开始；想聊一个工作机会、一段合作或眼前的具体问题，可以选择六爻。两种视角都只提供参考，最终还是要结合现实情况做判断。",
      },
    ],
  },
  {
    label: "慢慢了解",
    title: "关于解读，也关于陪伴",
    items: [
      {
        question: "下次回来，还能接着之前聊吗？",
        answer:
          "可以从已有的记录回到之前的对话，继续聊那份分析，也可以补充最近发生的事。命盘档案和已保存的对话让交流有迹可循；如果情况有变化，或者它理解得不够准确，随时告诉它就好。",
      },
      {
        question: "需要每天打开吗？",
        answer:
          "不用。每天一句轻提醒，是一个可以停下来看看自己的机会，不是一项任务。想聊的时候回一句，忙的时候关掉也没关系，按自己的生活节奏来就好。",
      },
      {
        question: "什么是八字？",
        answer:
          "八字又称四柱，由出生年、月、日、时对应的天干地支组成。传统文化会通过五行、十神、格局等概念观察一个人的特质、节奏与关系结构。我们会尽量用白话解释这些概念，避免让术语成为理解门槛。",
      },
      {
        question: "解读结果准确吗？",
        answer:
          "解读来自传统文化资料与 AI 生成，可能有不准确或不符合你经历的地方。你可以提出疑问、补充情况，把它当作一起思考的起点。内容仅供文化研究、娱乐与个人参考，不构成医疗、投资、法律或其他专业建议，也不能替代现实判断。面对疾病、财务、法律或重大心理压力，请优先寻求相应的专业帮助。",
      },
      {
        question: "为什么需要精确的出生时间？",
        answer:
          "出生时间会影响八字中的时柱，部分分析也会随之变化。准确的资料有助于减少排盘误差，但不意味着解读就是确定的预测。如果时间不确定，建议先向家人确认或核对出生记录，不要随意选一个时间代替。",
      },
      {
        question: "出生地点有什么作用？",
        answer:
          "出生地点用于确定经度，并修正与北京时间的经度时差。目前八字排盘只做经度修正，尚未计入均时差，因此不等同于完整的真太阳时换算。",
      },
      {
        question: "支持哪些日历类型？",
        answer:
          "目前支持公历和农历输入。你可以按照自己知道的生日类型填写，系统会进行相应转换和计算。如果只知道农历生日，选择农历输入即可。",
      },
    ],
  },
  {
    label: "账号额度",
    title: "注册、体验与隐私",
    items: [
      {
        question: "如何注册账号？",
        answer:
          "从页面上的“登录 / 注册”入口进入，按页面提示完成操作即可。登录后，你可以查看已保存的命盘和历史记录，想继续聊时，也更容易找到上次的对话。",
      },
      {
        question: "免费体验包含什么？",
        answer:
          "首次八字分析免费。日常对话可以直接问具体问题，剩余次数见“我的权益”。点击输入框旁的“＋”可选择专业解读或专项报告。专业解读从支付成功起 24 小时内共 6 次成功回复，含首问和 5 次追问。报告独立生成和回看，不占用对话次数。",
      },
      {
        question: "我的资料和聊天记录会怎样使用？",
        answer:
          "出生资料用于命盘分析，已保存的对话用于历史查看与继续交流。我们重视这些个人信息的保护，具体收集、使用和管理方式请查看隐私政策。聊天时，只分享与你的问题有关的必要信息就好。",
      },
      {
        question: "数据会保存多久？",
        answer:
          "已保存的命盘与对话记录会支持你回看和继续交流。具体保存期限、删除及账户注销后的处理方式，以隐私政策和账户页面说明为准；需要协助时，可以联系我们。",
      },
      {
        question: "忘记密码怎么办？",
        answer:
          "在登录页面点击忘记密码，输入注册邮箱后，按邮件中的指引重置密码。如果没有收到邮件，可以检查垃圾邮件箱，或稍后重试。",
      },
    ],
  },
  {
    label: "技术支持",
    title: "设备、网络与反馈",
    items: [
      {
        question: "支持哪些设备？",
        answer:
          "你可以通过电脑、手机和平板浏览器访问，也可以使用对应的小程序端。不同设备上的体验会尽量保持一致，方便你随时查看记录和继续提问。",
      },
      {
        question: "页面加载很慢怎么办？",
        answer:
          "可以先检查网络连接，尝试刷新页面，或清除浏览器缓存后重试。如果问题持续存在，请记录出现问题的页面、时间和设备信息，再联系我们排查。",
      },
      {
        question: "AI 回复中断了怎么办？",
        answer:
          "可以先等一会儿，检查网络后再回到这段对话，确认回复是否已保存。若仍没有完整内容，再尝试继续提问，避免连续重复发送。如果反复中断，记下发生时间和页面，联系我们一起排查。",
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
              常见问题 · 慢慢了解易凡
            </p>
            <h1
              className="max-w-3xl text-[1.875rem] leading-[1.45] font-medium text-[var(--color-text-primary)] md:text-[2.5rem] lg:text-[2.75rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              开始之前，
              <span className="block">你可能还想了解这些。</span>
            </h1>
          </div>

          <div className="border-t border-[var(--color-border)] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="text-[1rem] leading-[1.8] text-[var(--color-text-body)] md:text-[1.0625rem]">
              从第一次建立命盘，到想接着上次的话聊聊，这里整理了一些你可能关心的问题。你不必一下弄懂所有事，可以从最在意的一条开始。
            </p>
            <p className="mt-5 text-base leading-[1.8] text-[var(--color-text-secondary)]">
              好的陪伴，也需要清楚的边界。关于解读、费用和个人资料，我们会尽量说明白，让你安心选择。
            </p>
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
                  {group.label}
                </p>
                <h2
                  className="text-[1.375rem] leading-[1.35] font-medium text-[var(--color-text-primary)] md:text-[1.625rem]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {group.title}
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
                          {String(itemIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[1rem] font-medium text-[var(--color-text-primary)]">
                          {faq.question}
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
                          <p>{faq.answer}</p>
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
              有需要时，找到我们
            </p>
            <h2
              className="text-[1.75rem] leading-[1.3] font-medium text-[var(--color-text-primary)] md:text-[2.25rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              还有想问的，慢慢说。
            </h2>
            <p className="max-w-xl text-base leading-[1.8] text-[var(--color-text-secondary)]">
              关于资料、订单、额度，或使用中遇到的不顺畅，都可以联系我们。准备好时，也可以从一次个人分析开始。
            </p>
          </div>

          <div className="space-y-5 lg:justify-self-end">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/contact" className="btn btn-primary group">
                联系我们
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="/register" className="btn btn-secondary group">
                免费生成个人分析
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-[var(--color-text-secondary)]">
              <Link href="/pricing" className="inline-flex min-h-11 items-center underline underline-offset-4">查看服务与价格</Link>
              <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">隐私政策</Link>
            </p>
            <a
              href="mailto:windy46825@163.com"
              className="flex items-center gap-3 text-[0.875rem] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>客服邮箱：windy46825@163.com</span>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
