import { test, expect } from '@playwright/test';

test('daily limits and old balances are separate in membership', async ({ page }) => {
  await page.goto('/membership');
  await expect(page.getByText('今日免费次数')).toBeVisible();
  for (const total of [10, 1, 3]) await expect(page.getByText('剩余 ' + total + ' / ' + total + ' 次', {exact:true})).toBeVisible();
  await expect(page.getByText('剩余 42 / 50 次')).toHaveCount(2);
});

test('admin stages limits by account and can switch to all accounts', async ({page}) => {
  await page.addInitScript(() => sessionStorage.setItem('me', JSON.stringify({ id: 90001, is_admin: true })));
  const limits = { bazi_chat: 10, liuyao_opening: 1, liuyao_followup: 3 };
  await page.route('**/api/admin/config?key=daily_quota', r => r.fulfill({json: {version: 1, value_json: {...limits, user_ids: []}}}));
  const saved: unknown[] = [];
  await page.route('**/api/admin/config/save', r => {
    saved.push(r.request().postDataJSON().value_json);
    return r.fulfill({json: {version: saved.length + 1}});
  });
  await page.goto('/admin/config/daily_quota');
  await page.getByLabel('八字对话').fill('8');
  await page.getByLabel('试用账户 ID').fill('100，101');
  await page.getByText('保存配置').click();
  await expect(page.getByText('当前版本 v2')).toBeVisible();
  await page.getByLabel('对全部登录账户启用').check();
  await page.getByText('保存配置').click();
  await expect(page.getByText('当前版本 v3')).toBeVisible();
  expect(saved).toEqual([{...limits, bazi_chat:8, user_ids:[100,101]}, {...limits, bazi_chat:8, user_ids:null}]);
});

test('retired service cannot be purchased even from a stale catalog', async ({page}) => {
  await page.route('**/api/consultations/offer', r => r.fulfill({json: {offers: [
    {code:'READING_QUICK_V1', name:'一事一问', price_cents:390, enabled:true, channels:['native']},
  ]}}));
  await page.goto('/pricing?service=READING_QUICK_V1');
  await expect(page.getByText(/一事一问已停止新购/)).toBeVisible();
  await expect(page.getByRole('heading',{name:'一事一问'})).toHaveCount(0);
  await expect(page.getByText('¥3.90')).toHaveCount(0);
});

test('last daily turn shows an inline hint, keeps the unsent draft and never starts payment', async ({page}) => {
  const orders: string[] = [];
  page.on('request', r => { if (/\/api\/(payments|orders)/.test(r.url()) && r.method() === 'POST') orders.push(r.url()); });
  await page.route('**/api/conversations/9001', r => r.fulfill({json:{id:9001, type:'bazi', title:'事业问题',
    messages:[{id:1, role:'user', content:'原问题'}, {id:2, role:'assistant', content:'已保存的原观察。'}]}}));
  await page.route('**/api/quota/me/all', r => r.fulfill({json:{daily:{bazi_chat:{remaining:1,source:'daily'}}}}));
  await page.route('**/api/chat', r => r.fulfill({status:429, json:{detail:{code:'DAILY_LIMIT',message:'今日已用完，明天恢复。'}}}));
  await page.goto('/chat?conv_id=9001');
  await expect(page.getByText(/今天还可免费对话 1 次/)).toBeVisible();
  const input = page.getByRole('textbox', { name: '对话输入框' });
  const question = '详细分析未来三年事业';
  await input.fill(question);
  await page.getByRole('button', {name:'发送',exact:true}).click();
  await expect(page.getByText('今日已用完，明天恢复。')).toBeVisible();
  await expect(input).toHaveValue(question);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('已保存的原观察。')).toBeVisible();
  expect(orders).toEqual([]);
});
