import { test, expect } from '@playwright/test';

test('profile uses the full chart and compact birth summary without recalculation', async ({ page }, info) => {
  let recalculations = 0;
  await page.route('**/api/bazi/calc_paipan', route => { recalculations++; return route.abort(); });
  await page.route('**/api/profile/me', route => route.fulfill({ json: {
    id: 1, user_id: 1, gender: 'male', calendar_type: 'solar', birth_date: '1993-03-09', birth_time: '07:30:00', birth_location: '广东阳春', updated_at: '2026-12-11T00:00:00Z',
    bazi_chart: { mingpan: { four_pillars: { year: ['癸', '酉'], month: ['乙', '卯'], day: ['己', '丑'], hour: ['丁', '卯'] }, dayun: [{ start_year: 2024, age: 32, pillar: ['辛', '亥'] }], time_correction_method: 'longitude_only', solar_date: '1993-03-09 07:00:00' } },
  } }));
  await page.goto(`${process.env.ELEMENT_TEST_BASE_URL || 'http://127.0.0.1:3010'}/profile/view`);
  await expect(page.getByRole('region', { name: '五行分布' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '干支关系分析' })).toBeVisible();
  await expect(page.getByRole('region', { name: '大运与流年' })).toBeVisible();
  const birth = page.getByRole('region', { name: '出生与校正信息' });
  await expect(birth).toContainText('广东阳春');
  await expect(birth.getByRole('complementary', { name: '排盘时间说明' })).toBeHidden();
  const bounds = await birth.boundingBox();
  expect(bounds!.height).toBeLessThan(info.project.name === 'mobile' ? 290 : 210);
  await birth.locator('summary').click();
  await expect(birth.getByRole('complementary', { name: '排盘时间说明' })).toBeVisible();
  await expect(page.getByRole('button', { name: '查看完整命理报告', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '查看报告 ↗', exact: true })).toHaveAttribute('href', '/report');
  expect(recalculations).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
