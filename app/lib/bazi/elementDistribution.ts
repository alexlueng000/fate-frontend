import { t as localizedText } from '@/app/lib/i18n';
import type { FourPillars, Wuxing } from '@/app/lib/chat/types';

export const ELEMENT_ORDER: Wuxing[] = ['木', '火', '土', '金', '水'];
const STEM: Record<string, Wuxing> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const BRANCH: Record<string, Wuxing> = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 子: '水', 亥: '水' };
const PILLARS = { year: localizedText('ui_a414cdfcb7ca1b'), month: localizedText('ui_d52437338764c8'), day: localizedText('ui_c8b5087177c36f'), hour: localizedText('ui_c46edd1dbd7f56') } as const;

export type ElementEnrichment = {
  five_elements?: { method: string; visible_and_branch: Record<Wuxing, number> };
  pillar_details?: Partial<Record<keyof FourPillars, {
    hidden_stems: { stem: string; element: Wuxing; role: string }[];
  }>>;
};
export type ElementDistributionData = {
  dayMaster: string;
  dayMasterElement: Wuxing;
  source: 'stored' | 'derived';
  elements: { name: Wuxing; count: number; value: number; sources: string[]; hiddenSources: string[] }[];
};

/** Keep unweighted distribution separate from strength and favorable-element judgments. */
export function buildElementDistribution(chart: { four_pillars: FourPillars } & ElementEnrichment): ElementDistributionData | null {
  const elements = ELEMENT_ORDER.map(name => ({ name, count: 0, value: 0, sources: [] as string[], hiddenSources: [] as string[] }));
  for (const key of Object.keys(PILLARS) as (keyof FourPillars)[]) {
    const pair = chart.four_pillars?.[key];
    if (!pair || pair.length !== 2 || !STEM[pair[0]] || !BRANCH[pair[1]]) return null;
    for (const [index, element] of [STEM[pair[0]], BRANCH[pair[1]]].entries()) {
      const row = elements.find(item => item.name === element)!;
      row.count += 1;
      row.sources.push(`${PILLARS[key]}${index === 0 ? '天干' : '地支本气'} ${pair[index]}（1 次）`);
    }
    for (const hidden of chart.pillar_details?.[key]?.hidden_stems ?? []) {
      elements.find(item => item.name === hidden.element)?.hiddenSources.push(`${PILLARS[key]} ${pair[1]}藏${hidden.stem}（${hidden.role}）`);
    }
  }
  // Accept persisted counts only when they agree with the displayed source evidence.
  const saved = chart.five_elements;
  const stored = saved?.method === 'unweighted_counts_v1' && elements.every(row => saved.visible_and_branch?.[row.name] === row.count);
  for (const row of elements) {
    if (stored) row.count = saved!.visible_and_branch[row.name];
    row.value = row.count / 8 * 100;
  }
  const stem = chart.four_pillars.day[0];
  return { dayMaster: `${stem}${STEM[stem]}`, dayMasterElement: STEM[stem], source: stored ? 'stored' : 'derived', elements };
}
