import { formatMessage as localizedFormat } from '@/app/lib/i18n';
import { getDizhiRelations, getTianganRelations } from './dizhi_relations';

export type LocatedPillar = { label: string; stem: string; branch: string };
export type ChartRelation = { type: string; members: string[]; complete: boolean };
const BREAKS = ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'];

/** Structural matches only; neither transformation nor auspiciousness is inferred. */
export function chartRelations(pillars: LocatedPillar[]): ChartRelation[] {
  const result: ChartRelation[] = [];
  for (let i = 0; i < pillars.length; i++) for (let j = i + 1; j < pillars.length; j++) {
    const a = pillars[i], b = pillars[j];
    const stem = getTianganRelations([a.stem, b.stem]);
    const branch = getDizhiRelations([a.branch, b.branch]);
    const push = (type: string, scope: 'stem' | 'branch') => result.push({ type, members: [`${a.label} ${a[scope]}`, `${b.label} ${b[scope]}`], complete: true });
    if (stem.he.length) push('天干五合', 'stem');
    if (stem.chong.length) push('天干相冲', 'stem');
    if (branch.he.length) push('地支六合', 'branch');
    if (branch.chong.length) push('地支六冲', 'branch');
    if (branch.hai.length) push('地支六害', 'branch');
    if (branch.xing.length) push(a.branch === b.branch ? '地支自刑' : '地支相刑（两支关系）', 'branch');
    if (BREAKS.some(pair => pair === a.branch + b.branch || pair === b.branch + a.branch)) push('地支六破', 'branch');
  }
  for (const [type, groups] of [['地支三合', ['申子辰', '亥卯未', '寅午戌', '巳酉丑']], ['地支三会', ['寅卯辰', '巳午未', '申酉戌', '亥子丑']]] as const) {
    for (const group of groups) {
      const matched = pillars.filter(p => group.includes(p.branch));
      const distinct = new Set(matched.map(p => p.branch)).size;
      if (distinct >= 2) result.push({ type, members: matched.map(p => `${p.label} ${p.branch}`), complete: distinct === 3 });
    }
  }
  return result;
}

/** A year's named Gan-Zhi cycle; this is not a calculation of the Li-Chun instant. */
export function yearPillar(year: number): LocatedPillar {
  const index = ((year - 1984) % 60 + 60) % 60;
  return { label: localizedFormat('ui_b998f7b12d9d21', { value0: year }), stem: '甲乙丙丁戊己庚辛壬癸'[index % 10], branch: '子丑寅卯辰巳午未申酉戌亥'[index % 12] };
}

export function currentDayunIndex(dayun: { start_year: number; pillar: string[] }[], year: number) {
  let selected = -1;
  dayun.forEach((item, index) => {
    if (item.pillar.length === 2 && item.start_year <= year && (selected < 0 || item.start_year > dayun[selected].start_year)) selected = index;
  });
  // The final period is bounded too; never extend it indefinitely.
  if (selected >= 0 && year >= (dayun[selected + 1]?.start_year ?? dayun[selected].start_year + 10)) return -1;
  return selected;
}
