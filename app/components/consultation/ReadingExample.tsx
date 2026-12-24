const samples: Record<string, [string, string]> = {
  READING_24H_V1: ['留在原团队，还是接受加薪 30% 的新机会？', '你希望独立负责项目。新岗位的薪资涨幅已经明确，但权限仍是口头承诺。用命盘中的自主倾向作参考，先向新主管确认试用期目标、可调动的资源和决策权，再比较两边未来半年的成长空间。'],
  REPORT_CAREER_V1: ['工作环境与发展路径', '项目推进与团队管理对人的要求不同。把本月的任务按独立交付、跨组协调和带新人分开，记录哪一类最耗精力，再决定要争取哪种职责。'],
  REPORT_LOVE_V1: ['关系中的沟通节奏', '发生分歧时，你倾向先理清事情的经过。对方可能更希望先听见你的感受。下次可以先说明你在意什么，再讨论具体安排。'],
  REPORT_PAIR_V1: ['两个人怎样做决定', '甲更在意事先有计划，乙习惯保留选择。安排共同旅行时，可以先确定预算和不可变更的日期，给每天的行程留一段自由时间。'],
  REPORT_YEAR_2027: ['2027 年 · 三月', '本月可把注意力放在合作边界上。接手新项目之前，先写下双方的交付标准与复盘时间，月底核对承诺与实际投入。'],
  REPORT_BOOK_V1: ['从命盘到阶段选择', '结合原局与大运分段看职业选择。若最近几年偏向积累能力，可以用一次短期项目检验新方向，再决定是否长期转岗。'],
};
export function ReadingExample({code}:{code:string}) {
  const sample = samples[code];
  return sample ? <details className="my-3 rounded-xl bg-[var(--color-bg-alt)] p-3 text-sm leading-6">
    <summary className="cursor-pointer">阅读样例 · 虚构节选</summary>
    <p className="mt-3 font-medium">{sample[0]}</p><p className="mt-2">{sample[1]}</p>
  </details> : null;
}
