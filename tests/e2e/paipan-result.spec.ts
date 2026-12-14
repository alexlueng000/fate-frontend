import { test, expect } from '@playwright/test';
import { chartRelations, currentDayunIndex, yearPillar } from '../../app/lib/bazi/chartRelations';

test('cycles and structural relations retain boundaries and positions', () => {
  expect(yearPillar(2026)).toEqual({ label: '2026流年', stem: '丙', branch: '午' });
  const periods = [{ start_year: 2020, pillar: ['甲', '子'] }, { start_year: 2030, pillar: ['乙', '丑'] }];
  expect(currentDayunIndex(periods, 2019)).toBe(-1);
  expect(currentDayunIndex(periods, 2029)).toBe(0);
  expect(currentDayunIndex(periods, 2030)).toBe(1);
  expect(currentDayunIndex(periods, 2040)).toBe(-1);
  const relations = chartRelations([{ label: '年柱', stem: '甲', branch: '申' }, { label: '日柱', stem: '己', branch: '子' }]);
  expect(relations).toContainEqual({ type: '天干五合', members: ['年柱 甲', '日柱 己'], complete: true });
  expect(relations.find(r => r.type === '地支三合')?.complete).toBe(false);
});

test('result page exposes accurate time, annual relations and JSON export', async ({ page }, info) => {
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date()));
  const chart = { four_pillars: { year: ['庚', '丑'], month: ['丙', '寅'], day: ['甲', '子'], hour: ['丁', '卯'] }, dayun: [{ start_year: year - 3, age: 20, pillar: ['己', '未'] }, { start_year: year + 7, age: 30, pillar: ['庚', '申'] }], time_correction_method: 'longitude_only', solar_date: '2000-01-01 11:55:00' };
  await page.route('**/bazi/calc_paipan', route => route.fulfill({ json: { mingpan: chart, chart_digest: 'c'.repeat(64) } }));
  await page.goto(`${process.env.ELEMENT_TEST_BASE_URL || 'http://127.0.0.1:3010'}/paipan`);
  await page.locator('input[type=date]').fill('2000-01-01');
  await page.locator('input[type=time]').fill('12:00');
  await page.locator('#birth-location').fill('上海');
  await page.getByRole('button', { name: '开始排盘' }).click();
  await expect(page.getByRole('region', { name: '命盘核心结论' })).toContainText('甲木');
  await expect(page.getByRole('region', { name: '出生与校正信息' })).toContainText('2000-01-01 11:55:00');
  await page.getByRole('button', { name: '对比大运流年', exact: true }).click();
  await expect(page.locator('details').filter({ has: page.locator('summary', { hasText: '己未大运与命局的关系' }) })).toHaveAttribute('open', '');
  await expect(page.getByText(`${year + 1}流年 ·`, { exact: false })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出排盘 JSON' }).click();
  expect((await download).suggestedFilename()).toBe('八字排盘.json');
  await page.getByText('修改出生信息 / 重新排盘', { exact: true }).click();
  await page.locator('#birth-location').fill('北京');
  await expect(page.getByRole('region', { name: '出生与校正信息' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '导出排盘 JSON' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('paipan.png'), fullPage: true });
});
