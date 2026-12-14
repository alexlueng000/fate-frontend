import { test, expect } from '@playwright/test';
import { buildElementDistribution } from '../../app/lib/bazi/elementDistribution';

const mingpan = {
  four_pillars: { year: ['庚', '丑'], month: ['丙', '寅'], day: ['甲', '子'], hour: ['丁', '卯'] },
  dayun: [{ age: 8, start_year: 2008, pillar: ['丁', '卯'] }],
};

test('distribution keeps count semantics and rejects incomplete charts', () => {
  const data = buildElementDistribution(mingpan)!;
  expect(data.elements.map(row => row.value)).toEqual([37.5, 25, 12.5, 12.5, 12.5]);
  expect(data.dayMasterElement).toBe('木');
  expect(data.elements.reduce((sum, row) => sum + row.value, 0)).toBe(100);
  expect(buildElementDistribution({ four_pillars: { ...mingpan.four_pillars, hour: [] } })).toBeNull();
  const stale = buildElementDistribution({ ...mingpan, five_elements: { method: 'unweighted_counts_v1', visible_and_branch: { 木: 8, 火: 0, 土: 0, 金: 0, 水: 0 } } });
  expect(stale?.source).toBe('derived');
});

test('paipan distribution supports touch, keyboard and responsive layout', async ({ page }, info) => {
  await page.route('**/bazi/calc_paipan', route => route.fulfill({ json: { mingpan, chart_digest: 'c'.repeat(64) } }));
  await page.goto(`${process.env.ELEMENT_TEST_BASE_URL || 'http://127.0.0.1:3010'}/paipan`);
  await page.locator('input[type="date"]').fill('2000-01-01');
  await page.locator('input[type="time"]').fill('12:00');
  await page.locator('#birth-location').fill('上海');
  await page.getByRole('button', { name: '开始排盘' }).click();
  const section = page.getByRole('region', { name: '五行分布' });
  await expect(section).toBeVisible();
  await expect(section).toContainText('甲木');
  const wood = section.getByRole('button', { name: /木.*37.5%.*日主/ });
  await wood.click();
  await expect(wood).toHaveAttribute('aria-expanded', 'true');
  await expect(section.getByText('3 ÷ 8 × 100% = 37.5%')).toBeVisible();
  await wood.focus();
  await wood.press('Enter');
  await expect(wood).toHaveAttribute('aria-expanded', 'false');
  if (info.project.name === 'desktop') {
    await section.getByRole('heading', { name: '五行分布' }).hover();
    await wood.hover();
    await expect(section.getByRole('tooltip')).toContainText('日柱天干 甲');
    await wood.press('Escape');
    await expect(section.getByRole('tooltip')).toHaveCount(0);
  }
  const rowBox = await wood.boundingBox();
  const asideBox = await section.getByRole('complementary').boundingBox();
  expect(rowBox).not.toBeNull();
  expect(asideBox).not.toBeNull();
  if (info.project.name === 'mobile') expect(asideBox!.y).toBeGreaterThan(rowBox!.y);
  else expect(asideBox!.x).toBeGreaterThan(rowBox!.x + rowBox!.width);
  expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await section.screenshot({ path: info.outputPath('elements.png') });
});
