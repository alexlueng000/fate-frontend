import { test, expect } from '@playwright/test';

test('analysis generates once, persists after reload and updates chart labels', async ({ page }) => {
  let generated = 0;
  let completed = false;
  const finding = { label: '偏弱', basis: ['日干己土，月支卯，综合通根判断。'], uncertain: false };
  const advice = { elements: ['火'], basis: ['结合生扶关系'], uncertain: false };
  const result = { strength: finding, pattern: { ...finding, label: '无法确定', uncertain: true }, useful: advice, unfavorable: { ...advice, elements: ['木'] }, climate: { ...advice, elements: [], uncertain: true }, summary: '测试用分析摘要', report: '同一份结构化分析的正文' };
  await page.route('**/api/profile/me', route => route.fulfill({ json: {
    id: 1, user_id: 1, gender: 'male', calendar_type: 'solar', birth_date: '1993-03-09', birth_time: '07:30:00', birth_location: '广东阳春', updated_at: '2026-12-11',
    bazi_chart: { mingpan: { four_pillars: { year: ['癸', '酉'], month: ['乙', '卯'], day: ['己', '丑'], hour: ['丁', '卯'] }, dayun: [] } },
  } }));
  await page.route('**/api/profile/analysis', route => {
    if (route.request().method() === 'POST') { generated++; completed = true; }
    return route.fulfill({ json: { state: completed ? 'succeeded' : 'idle', version: 'test-v1', result: completed ? result : null, facts: { shensha: [], method: '规则测试' } } });
  });
  await page.goto(`${process.env.ELEMENT_TEST_BASE_URL || 'http://127.0.0.1:3010'}/profile/view`);
  await page.getByRole('button', { name: '生成命盘分析', exact: true }).click();
  await expect(page.getByRole('region', { name: '命盘核心结论' })).toContainText('偏弱');
  await expect(page.getByRole('region', { name: '五行分布' }).getByText('喜', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('测试用分析摘要')).toBeVisible();
  expect(generated).toBe(1);
  await page.getByText('查看结论依据与分析正文').click();
  await expect(page.getByText('同一份结构化分析的正文')).toBeVisible();
});
