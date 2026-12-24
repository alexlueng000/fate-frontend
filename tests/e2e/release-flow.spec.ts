import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
  await page.route('**/api/**', route => route.fulfill({ json: {} }));
  await page.route('**/api/me', route => route.fulfill({ status: 401, json: {} }));
});

test('public pages have individual URLs and fit narrow screens', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
  for (const path of ['/', '/analysis/start', '/pricing', '/knowledge', '/faq']) {
    await page.goto(path);
    const canonical = await page.locator('link[rel=canonical]').getAttribute('href', { timeout: 5000 });
    expect(new URL(canonical!).pathname).toBe(path);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'index, follow');
    await expect(page).toHaveTitle(/易凡文化/);
    expect(await page.locator('.ink-main').evaluate(el => el.scrollWidth - el.clientWidth), path).toBeLessThanOrEqual(1);
  }
  await page.goto('/missing-page-test');
  await page.getByRole('link', { name: '返回首页', exact: true }).last().click();
  await expect(page).toHaveURL('/');
});

test('pricing describes current services and recovers after an offer outage', async ({ page }) => {
  let failed = true;
  const offer = {
    name: '单问题深度解读', code: 'READING_24H_V1', enabled: false,
    duration_hours: 24, reply_limit: 6, price_cents: 990, channels: [],
  };
  await page.route('**/api/consultations/offer', route => route.fulfill(failed
    ? { status: 503, json: {} } : { json: { ...offer, offers: [offer] } }));
  await page.goto('/pricing');
  await expect(page).toHaveTitle('专业解读与专项报告价格 | 易凡文化');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /单问题深度解读.*双人合盘.*完整命书/);
  await expect(page.getByText(/购买已暂停/)).toBeVisible();
  await expect(page.getByRole('link', { name: '开始免费分析' })).toBeVisible();
  failed = false;
  await page.reload();
  await expect(page.getByRole('heading', { name: offer.name })).toBeVisible();
  await expect(page.getByText(/¥9.90/)).toBeVisible();
  await expect(page.getByText(/购买已暂停/)).toHaveCount(0);
});

test('a guest can resume a chapter after login without sending it automatically', async ({ page }) => {
  const analysis = {
    public_id: 'test', gender: 'female', birth_date: '1993-03-09', birth_time: '07:00', birth_location: '上海',
    bazi_result: { mingpan: { four_pillars: { year: ['癸','酉'], month: ['乙','卯'], day: ['己','丑'], hour: ['戊','辰'] } } },
    analysis_result: { overview: '你善于观察，也有自己的节奏。', personality: '你倾向于先观察，再行动。', career: '试着把想法落到具体的项目上。' },
  };
  const quota = { remaining: 10, total: 10 };
  const responses: Record<string, unknown> = {
    '/api/guest/analysis/start': analysis,
    '/api/guest/analysis/test': analysis,
    '/api/me': { id: 1, username: 'tester' },
    '/api/chat/init/reading': { conversation_id: 'bazi_conv_3' },
    '/api/conversations/3': { id: 3, type: 'bazi', profile: { bazi_chart: { gender: '女' } }, messages: [] },
    '/api/quota/me/all': { chat: quota, liuyao_chat: quota },
    '/api/chat/conversations/bazi_conv_3/request': { conversation_id: 'bazi_conv_3', state: 'idle' },
  };
  const chatPosts: string[] = [];
  let signedIn = false;
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/me' && !signedIn) return route.fallback();
    if (route.request().method() === 'POST' && path.startsWith('/api/chat')) chatPosts.push(path);
    return route.fulfill({ json: responses[path] ?? {} });
  });
  await page.goto('/analysis/start');
  await page.locator('input[type=date]').fill('1993-03-09');
  await page.locator('input[type=time]').fill('07:00');
  await page.getByPlaceholder(/省市或区县/).fill('上海');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', { name: /想就性格底色聊聊/ }).click();
  await expect(page).toHaveURL(/login\?redirect=/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  const destination = new URL(page.url()).searchParams.get('redirect')!;
  expect(destination).toContain('section=personality');
  signedIn = true;
  await page.evaluate(() => localStorage.setItem('auth_token', 'fixture'));
  await page.goto(destination);
  await expect(page.locator('textarea').first()).toHaveValue(/先观察，再行动/);
  expect(chatPosts).toEqual(['/api/chat/init/reading']);
});
