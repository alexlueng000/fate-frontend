import { expect, test } from '@playwright/test';

const chart = {
  gender: '男', solar_date: '1995-03-30 12:00:00',
  four_pillars: { year: ['乙', '亥'], month: ['己', '卯'], day: ['庚', '申'], hour: ['壬', '午'] },
  dayun: [{ age: 8, start_year: 2003, pillar: ['丁', '卯'] }],
};

test('lunar preview invalidates on change and bypasses active chat', async ({ page }) => {
  const digest = 'b'.repeat(64);
  let oldChat = 0;
  await page.addInitScript(() => localStorage.setItem('chat:active:bazi', 'bazi_conv_999'));
  await page.route('**/api/conversations/999', route => { oldChat++; return route.abort(); });
  await page.route('**/api/bazi/lunar-months?year=1995', route => route.fulfill({
    json: [{ month: 2, days: 30, first: '1995-03-01' }, { month: -8, days: 29, first: '1995-09-25' }],
  }));
  await page.route('**/api/bazi/cities?*', route => route.fulfill({
    json: [{ city_id: 5128581, label: 'New York City', timezone: 'America/New_York' }],
  }));
  await page.route('**/api/bazi/calc_paipan', route => route.fulfill({ json: { mingpan: chart, chart_digest: digest } }));
  await page.route('**/api/chat/start/status', route => route.fulfill({ json: {
    state: 'pending', paipan: chart, conversation_id: 'bazi_conv_123', source_hash: 'a'.repeat(64),
  } }));
  await page.goto('/paipan');
  await page.locator('select').filter({ has: page.locator('option[value=lunar]') }).selectOption('lunar');
  await page.locator('#birth-date').fill('1995');
  const month = page.getByLabel(/[农農]历月|農曆月/);
  const day = page.getByLabel(/[农農]历日|農曆日/);
  await month.selectOption('-8');
  await expect(day.locator('option[value="30"]')).toHaveCount(0);
  await month.selectOption('2');
  await day.selectOption('30');
  await expect(page.getByText(/1995-03-30/)).toBeVisible();
  await page.locator('input[type=time]').fill('12:00');
  await page.locator('#birth-location').fill('New York');
  await page.getByRole('option', { name: /New York City/ }).click();
  const submit = page.getByRole('button', { name: /开始排盘|開始排盤/ });
  await submit.click();
  const report = page.getByRole('button', { name: /生成完整命理/ });
  await expect(report).toBeVisible();
  await page.locator('details > summary').first().click();
  await page.locator('input[type=time]').fill('12:01');
  await expect(report).toHaveCount(0);
  await submit.click();
  const request = page.waitForRequest('**/api/chat/start/status');
  await report.click();
  const body = (await request).postDataJSON();
  expect(body.standalone.digest).toBe(digest);
  expect(body.standalone.inputs).toMatchObject({ birth_date: '1995-02-30', birth_time: '12:01',
    calendar: 'lunar', city_id: 5128581, leap_month: false });
  await expect(page).toHaveURL(/chat\?conv_id=123$/);
  expect(oldChat).toBe(0);
});

test('missing preview does not open the profile or an active chat', async ({ page }) => {
  let sources = 0;
  await page.addInitScript(() => localStorage.setItem('chat:active:bazi', 'bazi_conv_999'));
  await page.route(/\/api\/(chat\/start|conversations\/999)/, route => { sources++; return route.abort(); });
  await page.goto('/chat?preview=missing');
  await expect(page.getByText(/本次命[盘盤]已失效/)).toBeVisible();
  expect(sources).toBe(0);
});

test('profile edit restores leap month and posts original lunar components', async ({ page }) => {
  await page.route('**/api/profile/me', route => route.fulfill({ json: {
    id: 1, user_id: 1, gender: 'male', calendar_type: 'lunar', birth_date: '2023-02-01',
    birth_time: '12:00:00', birth_location: 'Taipei',
    bazi_chart: { mingpan: { ...chart, birth_context: { city_id: 1668341, leap_month: true } } },
  } }));
  await page.route('**/api/bazi/lunar-months?year=2023', route => route.fulfill({ json: [
    { month: 2, days: 30, first: '2023-02-20' }, { month: -2, days: 29, first: '2023-03-22' },
  ] }));
  await page.route('**/api/profile/update', route => route.fulfill({ status: 400, json: { detail: 'fixture' } }));
  await page.goto('/profile/edit');
  await expect(page.getByText(/2023-03-22/)).toBeVisible();
  await page.getByLabel(/农历月|農曆月/).selectOption('2');
  await page.getByLabel(/农历日|農曆日/).selectOption('30');
  await expect(page.getByText(/2023-03-21/)).toBeVisible();
  const update = page.waitForRequest('**/api/profile/update');
  await page.locator('form button[type=submit]').click();
  expect((await update).postDataJSON()).toMatchObject({ calendar_type: 'lunar', birth_date: '2023-02-30',
    leap_month: false, city_id: 1668341 });
});
