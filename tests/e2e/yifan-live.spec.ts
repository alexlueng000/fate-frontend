import { test, expect } from '@playwright/test';

// Requires a local Next server with preview disabled and two provisioned test profiles.
// Deliberately avoids AI generation and checkout. No API routes are intercepted.
test('real backend login, dashboard, profile, history and offers', async ({
  page,
  isMobile,
}) => {
  const password = process.env.YIFAN_LIVE_PASSWORD;
  const email = isMobile
    ? process.env.YIFAN_LIVE_MOBILE
    : process.env.YIFAN_LIVE_DESKTOP;
  test.skip(!password || !email, 'Requires local integration accounts');
  test.setTimeout(90000);
  const origin = 'http://127.0.0.1:3138';
  const failures: string[] = [];
  const reads: string[] = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (!path.startsWith('/api/')) return;
    if (!response.ok() || response.headers()['x-local-preview'])
      failures.push(path);
    if (response.request().method() === 'GET') reads.push(path);
  });
  await page.addInitScript(() =>
    localStorage.setItem('disclaimer:accepted', 'true'),
  );
  await page.goto(origin + '/login?method=email');
  await page.fill('#email', email!);
  await page.fill('#password', password!);
  await page.click('form [type=submit]');
  await page.waitForURL('**/dashboard');
  await expect(page.getByText('已关联我的命盘', { exact: true })).toBeVisible();
  await expect(
    page.getByText(/今日免费剩|今日不限次|剩余 \d+ 次/).first(),
  ).toBeVisible();
  await page.click('.daily');
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  const nav = page.locator(isMobile ? '.yf footer' : '.yf aside');
  await nav.locator('a[href="/report"]').click();
  await expect(
    page.locator('dialog[open] a[href="/pricing#reportsList"]'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await nav.locator('a[href="/profile/view"]').click();
  await expect(page.locator('.yf-pillars > div')).toHaveCount(4);
  expect(
    reads.filter((path) => path === '/api/profile/me').length,
  ).toBeLessThan(10);
  await page.click('dialog[open] .primary');
  await page.waitForURL('**/profile/view');
  for (const [path, selector] of [
    ['/profile/view', 'h1'],
    ['/account', 'h1'],
    ['/membership', 'h1'],
    ['/history', 'h1'],
    ['/pricing', '.yf-product'],
    ['/panel', '.reading-composer'],
    ['/liuyao', 'textarea'],
  ]) {
    if (path !== '/profile/view') await page.goto(origin + path);
    await page.waitForSelector(selector);
    if (path === '/pricing')
      await expect(page.locator('.yf-product')).toHaveCount(6);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    ).toBe(true);
  }
  expect(reads).toEqual(
    expect.arrayContaining([
      '/api/profile/me',
      '/api/quota/me/all',
      '/api/orders/my',
      '/api/consultations/reports/my/list',
    ]),
  );
  expect(failures).toEqual([]);
});

test('visitors enter the dashboard before supplying birth data', async ({
  page,
  isMobile,
}) => {
  test.skip(
    !process.env.YIFAN_LIVE_GUEST,
    'Requires local server without preview auth',
  );
  const origin = 'http://127.0.0.1:3138';
  const privateRequests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/consultations/offer') return; // Public pricing on the landing page.
    if (
      /^\/api\/(me|profile|quota|conversations|bazi|consultations|membership|orders)\b/.test(
        path,
      )
    )
      privateRequests.push(path);
  });
  await page.addInitScript(() =>
    localStorage.setItem('disclaimer:accepted', 'true'),
  );
  await page.goto(origin);
  await page.locator('.topactions .outline').click();
  await expect(page).toHaveURL(origin + '/dashboard');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: '今天想聊点什么？' }),
  ).toBeVisible();
  await expect(page.getByText('首次免费 · 无需注册')).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document.querySelector('#main-content')!.scrollWidth <=
        document.querySelector('#main-content')!.clientWidth,
    ),
  ).toBe(true);
  await page.locator('.daily').click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  const nav = page.locator(isMobile ? '.yf footer' : '.yf aside');
  await nav.getByRole('link', { name: /命盘/ }).click();
  await expect(
    page.getByRole('heading', { name: '出生资料', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: /首页/ }).click();
  await expect(page).toHaveURL(origin + '/dashboard');
  await page.locator('.topics button').first().click();
  const question = await page.locator('#question').inputValue();
  expect(question).toContain('副业');
  await page.getByRole('button', { name: '开始提问' }).click();
  await expect(page.locator('.formwrap .me')).toHaveText(question);
  expect(decodeURIComponent(page.url())).not.toContain(question);
  expect(privateRequests).toEqual([]);
  if (isMobile) {
    await page.goto(origin);
    await page.getByRole('button', { name: '打开菜单' }).click();
    await page
      .locator('dialog[open]')
      .getByRole('link', { name: '进入应用' })
      .click();
    await expect(page).toHaveURL(origin + '/dashboard');
  }
  await page.goto(origin + '/dashboard');
  await page.getByRole('link', { name: '登录查看记录' }).click();
  await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard/);
});
