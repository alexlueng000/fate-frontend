import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
});

test('search can retry, clear the selection and choose a namesake with the keyboard', async ({ page }) => {
  let failed = false;
  const options = [
    { city_id: 2643743, label: '倫敦 · 英格蘭 · 英國', timezone: 'Europe/London' },
    { city_id: 6058560, label: '倫敦 · 安大略省 · 加拿大', timezone: 'America/Toronto' },
  ];
  await page.route('**/api/bazi/cities?*', route => {
    const params = new URL(route.request().url()).searchParams;
    expect(['zh-Hant', 'zh-Hans']).toContain(params.get('language'));
    if (!failed && params.get('q')) {
      failed = true;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({ json: options });
  });
  await page.goto('/paipan');
  const city = page.locator('#birth-location');
  await city.fill('London');
  await page.getByRole('button', { name: /重試|重试/ }).click();
  await expect(page.locator('#city-list [role=option]')).toHaveCount(2);
  await expect(page.locator('#city-list')).not.toContainText('6058560');
  await city.press('ArrowDown');
  await city.press('ArrowDown');
  await city.press('Enter');
  await expect(city).toHaveValue(options[1].label);
  await page.getByRole('button', { name: '清除出生地' }).click();
  await expect(city).toHaveValue('');
  await expect(page.getByText('常用城市')).toBeVisible();
  await city.press('Escape');
  await expect(page.locator('#city-list')).toHaveCount(0);
});

test('live FastAPI city, true solar time and midnight correction', async ({ page }) => {
  test.skip(process.env.LIVE_BAZI_API !== '1', 'Requires a local FastAPI /api/bazi backend');
  await page.goto('/paipan');
  await page.locator('input[type=date]').fill('2024-02-11');
  await page.locator('input[type=time]').fill('00:05');
  const city = page.locator('#birth-location');
  await city.fill('广东阳春');
  await expect(page.locator('#city-list [role=option]').first()).toContainText(/陽春|阳春/);
  await city.fill('台湾台北');
  const taipei = page.locator('#city-list [role=option]').filter({ hasText: /臺北市|台北市/ });
  await taipei.click();
  const mode = page.locator('select').filter({ has: page.locator('option[value="mean"]') });
  await expect(mode).toHaveValue('mean');
  await mode.selectOption('true');
  await page.getByRole('button', { name: /開始排盤|开始排盘/ }).click();
  await expect(page.getByText('2024-02-10 23:56:54', { exact: true })).toBeVisible();
  await page.getByText(/時間校正詳情|时间校正详情/).click();
  await expect(page.getByText(/均[時时]差.*−00:14:12/)).toBeVisible();
  await expect(page.getByText(/跨日/).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
