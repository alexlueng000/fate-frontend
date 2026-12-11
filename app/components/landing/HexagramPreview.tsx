"use client";
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import { useState } from "react";
import MotionScene, { motionDelay } from "@/app/components/landing/MotionScene";

const BEN_GUA = [1, 1, 0, 1, 1, 1];
const BIAN_GUA = [1, 1, 0, 0, 1, 1];

const GUA_BEN = { name: "风火家人", note: "本卦" };
const GUA_BIAN = { name: "天火同人", note: "变卦" };

const MOVING_LINE_INDEX = 3;

function Yao({ yang, moving, delay }: { yang: boolean; moving?: boolean; delay: number }) {
  return (
    <div
      data-draw
      aria-hidden="true"
      style={motionDelay(delay)}
      className="flex items-center justify-center gap-1"
    >
      {yang ? (
        <div
          className="h-[6px] w-full"
          style={{
            background: "currentColor",
            opacity: moving ? 0.7 : 1,
          }}
        />
      ) : (
        <div className="flex w-full gap-2">
          <div className="flex-1 h-[6px]" style={{ background: "currentColor" }} />
          <div className="flex-1 h-[6px]" style={{ background: "currentColor" }} />
        </div>
      )}
    </div>
  );
}

export default function HexagramPreview() {
  const [phase, setPhase] = useState<"ben" | "bian">("ben");

  const gua = phase === "ben" ? BEN_GUA : BIAN_GUA;
  const meta = phase === "ben" ? GUA_BEN : GUA_BIAN;
  const accent =
    phase === "ben"
      ? "var(--color-gold-dark)"
      : "var(--color-mist-deep)";

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)] text-center">
        {localizedText('ui_7b8ebe7936df5e')}</div>

      <MotionScene key={phase} className="space-y-5">
        {/* Reveal lines from bottom to top, following the casting order. */}
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-28 space-y-2.5 p-3 transition-colors duration-500"
            style={{
              color: accent,
              background: "color-mix(in oklch, currentColor 7%, var(--color-bg-elevated))",
              borderRadius: "var(--radius-md)",
            }}
            role="img"
            aria-label={displayLabel(`${meta.name}，${meta.note}`)}
          >
            {[...gua].reverse().map((yang, i) => (
              <Yao
                key={i}
                yang={yang === 1}
                moving={phase === "ben" && 5 - i === MOVING_LINE_INDEX}
                delay={(5 - i) * 130}
              />
            ))}
          </div>

          <div data-reveal style={motionDelay(1200)} className="flex items-baseline gap-2">
            <span
              className="text-[1.25rem] font-medium"
              style={{ fontFamily: "var(--font-display)", color: accent }}
            >
              {displayLabel(meta.name)}
            </span>
            <span className="text-[0.75rem] text-[var(--color-text-hint)]">{displayLabel(meta.note)}</span>
          </div>

        </div>

        {/* 解读摘要 · 编辑型 */}
        <section
          data-reveal
          style={motionDelay(1500)}
          className="border-t border-[var(--color-border)] pt-4 space-y-2"
        >
          <div className="text-[0.6875rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
            {displayLabel(phase === "ben" ? localizedText('ui_475c1c7d04cd20') : localizedText('ui_684f1adbce3337'))}
          </div>
          <p
            className="text-[0.9375rem] text-[var(--color-text-body)] leading-relaxed"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {displayLabel(phase === "ben"
              ? localizedText('ui_2b862e381c4621')
              : localizedText('ui_1895205cdcc272'))}
          </p>
        </section>

        {/* 行动建议 · 排版式 */}
        <ul data-reveal style={motionDelay(1750)} className="grid grid-cols-3 gap-1.5 text-center text-[0.75rem]">
          {["趋势向好", "三至七日", "主动沟通"].map((tag) => (
            <li
              key={tag}
              className="py-1.5"
              style={{
                background: "var(--color-bg-elevated)",
                color: "var(--color-gold-dark)",
                border: "1px solid color-mix(in oklch, var(--color-gold-dark) 22%, transparent)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              {displayLabel(tag)}
            </li>
          ))}
        </ul>
      </MotionScene>
      <div className="text-center">
        <UiButton variant="ghost"
          type="button"
          onClick={() => setPhase((p) => (p === "ben" ? "bian" : "ben"))}
          className="btn btn-ghost text-[0.8125rem]"
          aria-label={displayLabel(phase === "ben" ? localizedText('ui_5f5556b187fd15') : localizedText('ui_423ad27eba02a3'))}
        >
          {displayLabel(phase === "ben" ? localizedText('ui_505d545171bc9d') : localizedText('ui_ad70ec5d211473'))}
        </UiButton>
      </div>
    </div>
  );
}
