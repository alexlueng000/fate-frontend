import { test, expect } from '@playwright/test';

test('closed sales support feedback without an order and preserve existing balances', async ({ page }, info) => {
  const payments: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && /\/api\/(payments|orders)/.test(req.url())) payments.push(req.url());
  });
  await page.goto('/pricing');
  await expect(page.getByText(/暂未开放购买/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: '开始免费分析' })).toHaveAttribute('href', '/analysis/start');
  await page.getByText(/查看示例/).click();
  const event = page.waitForRequest(r => r.url().endsWith('/events/track') && r.postDataJSON().event_name === 'reading_offer_interest');
  await expect(page.getByRole('button', { name: '我对这项服务感兴趣' })).toHaveCount(7);
  await page.locator('section').filter({ hasText: '单问题深度解读' }).getByRole('button').click();
  expect((await event).postDataJSON().payload.price_cents).toBe(990);
  await expect(page.getByRole('button', { name: '已记录意向' })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '/tmp/sales-' + info.project.name + '.png', fullPage: true });
  await page.goto('/membership');
  await expect(page.getByText('还没有订单。')).toBeVisible();
  await expect(page.getByText(/剩余 42/).first()).toBeVisible();
  expect(payments).toEqual([]);
});

test('offer outage fails closed', async ({page}) => {
  await page.route('**/api/consultations/offer', route => route.fulfill({ status: 503 }));
  await page.goto('/pricing');
  await expect(page.getByText(/购买已暂停/)).toBeVisible();
  await expect(page.getByRole('link', {name:'开始免费分析'})).toBeVisible();
});

test('only a supported device can order for the selected reading', async ({page}, info) => {
  let purchases = 0;
  if (info.project.name === "mobile") await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "iPhone Mobile Safari" }));
  const order = {id: 32, product_id: 1, amount_cents: 990, status:'CREATED'};
  await page.route('**/api/consultations/offer', route => route.fulfill({json:{enabled:true,channels:['native'],code:'READING_24H_V1',price_cents:990,duration_hours:24,reply_limit:6}}));
  await page.route('**/api/consultations/9001/request', route => route.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/consultations/9001', route => route.fulfill({json:{passes:purchases ? [{id:3, order_id:32, available:true, remaining:6, conversation_id:9001, expires_at:'2099-12-10T12:00:00Z'}] : []}}));
  await page.route('**/api/conversations/9001', route => route.fulfill({json:{id:9001,title:'是否换工作',type:'bazi',messages:[]}}));
  await page.route('**/api/payments/wechat/native', route => {
    expect(route.request().postDataJSON()).toEqual({conversation_id:9001,product_code:'READING_24H_V1',expected_price_cents:990});
    purchases++;
    return route.fulfill({json:{order,code_url:'test-only'}});
  });
  await page.route('**/api/orders/32', route => route.fulfill({json:{...order,status:'PAID'}}));
  await page.goto('/reading/9001');
  await page.getByRole('button',{name:'查看解读权益'}).click();
  const buy = page.getByRole('button',{name:'确认用于当前问题并付款'});
  if (info.project.name === 'mobile') {
    await expect(page.getByText(/暂不支持在此设备付款/)).toBeVisible();
    await expect(buy).toHaveCount(0);
    expect(purchases).toBe(0);
    return;
  }
  await buy.click();
  await expect(page.getByText('权益已关联当前问题，可以开始提问。')).toBeVisible();
  await page.getByRole('button',{name:'返回当前问题'}).click();
  await expect(page.getByText(/剩余 6 次成功回复/)).toBeVisible();
  expect(purchases).toBe(1);
});

test('pair archive requires partner consent and reopens the saved report', async ({ page }) => {
  let generations = 0;
  await page.route('**/api/consultations/reports/my/list', route => route.fulfill({ json: [
    { order_id: 66, name: '双人合盘', status: 'NEW', conversation_id: 9001 },
  ] }));
  await page.route('**/api/consultations/reports/66', route => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({ partner_id: 9002, consent: true });
      generations++;
      return route.fulfill({ json: { status: 'RUNNING' } });
    }
    return route.fulfill({ json: generations ? { status: 'READY', body: '### 双方性格\n\n已保存的合盘内容' }
      : { status: 'NEW', partners: [{ id: 9002, title: '另一份命盘' }] } });
  });
  await page.goto('/membership');
  const report = page.getByRole('button', { name: /双人合盘/ });
  await report.click();
  await page.getByRole('combobox').selectOption('9002');
  const generate = page.getByRole('button', { name: '生成报告' });
  await expect(generate).toBeDisabled();
  await page.getByRole('checkbox', { name: /已获对方授权/ }).check();
  await generate.click();
  await expect(page.getByText('已保存的合盘内容')).toBeVisible();
  await page.reload();
  await report.click();
  await expect(page.getByText('已保存的合盘内容')).toBeVisible();
  expect(generations).toBe(1);
});

test('admin changes only the chosen report price in yuan', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('me', JSON.stringify({ id: 90001, is_admin: true })));
  await page.goto('/admin/products');
  await page.getByLabel('感情专项报告价格').fill('18.99');
  await page.getByRole('row').filter({ hasText: '感情专项报告' }).getByRole('button', { name: '保存' }).click();
  await expect(page.getByText(/感情专项报告的价格已更新/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('感情专项报告价格')).toHaveValue('18.99');
  await expect(page.getByLabel('事业专项报告价格')).toHaveValue('16.90');
  await page.goto('/pricing');
  await expect(page.locator('section').filter({ hasText: '感情专项报告' })).toContainText('¥18.99');
  await expect(page.locator('section').filter({ hasText: '事业专项报告' })).toContainText('¥16.90');
});

test('stage admin selects the requested trial without checkout or falling back to a paid pass', async ({page}) => {
  const payments: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && /\/api\/(payments|orders)/.test(req.url())) payments.push(req.url());
  });
  let repaired = false;
  await page.route('**/api/consultations/admin/trials/repair-deep', route => {
    repaired = true;
    return route.fulfill({ json: {ok: true} });
  });
  await page.route('**/api/consultations/admin/trials', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: {
      records: [{id: 9001, title: '测试命盘', bazi: true, dayun: true}, {id: 9002, bazi: true}],
      deep_error: repaired ? null : '缺少深度解读商品',
    }});
    const body = route.request().postDataJSON();
    expect(body.conversation_id).toBe(9001);
    expect(['READING_24H_V1','REPORT_CAREER_V1']).toContain(body.product_code);
    return route.fulfill({json: {order_id: body.product_code === 'READING_24H_V1' ? 101 : 102}});
  });
  await page.route('**/api/consultations/9001/request', route => route.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/conversations/9001', route => route.fulfill({json:{id:9001,title:'测试命盘',type:'bazi',messages:[]}}));
  await page.route('**/api/consultations/9001', route => route.fulfill({ json: { passes: [
    {id:1, order_id:100, status:'ACTIVE', available:true, remaining:2, conversation_id:9001},
    {id:2, order_id:101, status:'PREVIEW', reply_limit:6, available:true, remaining:6, conversation_id:9001},
  ]}}));
  await page.route('**/api/consultations/reports/my/list*', route => route.fulfill({json:[
    {order_id:102, name:'事业专项报告', trial:true, status:'NEW', conversation_id:9001},
  ]}));
  await page.route('**/api/consultations/reports/102', route => route.fulfill({json:{status:'NEW'}}));
  await page.goto('/pricing');
  await page.getByRole('button', { name:'补齐深度解读商品及配置' }).click();
  await expect(page.getByText('缺少深度解读商品')).toHaveCount(0);
  const trialButton = (name: string) => page.locator('section').filter({hasText:name}).getByRole('button',{name:'管理员免费体验'});
  await expect(page.getByRole('button', {name:'管理员免费体验'})).toHaveCount(7);
  await trialButton('单问题深度解读').click();
  const picker = page.getByRole('dialog');
  await expect(picker.getByRole('button', {name:'确认并开始体验'})).toBeDisabled();
  await picker.getByRole('combobox').selectOption('9001');
  await picker.getByRole('button', {name:'确认并开始体验'}).click();
  await expect(page.getByText(/剩余 6 次成功回复/)).toBeVisible();
  await page.goto('/pricing');
  await page.getByLabel('选择体验记录').selectOption('9001');
  await trialButton('事业专项报告').click();
  await expect(page.getByRole('button',{name:'生成报告'})).toBeVisible();
  await expect(page.getByText(/剩余 2 次成功回复/)).toHaveCount(0);
  expect(payments).toEqual([]);
});


test('trial picker explains incomplete or missing records without creating trials', async ({page}) => {
  let attempts = 0;
  await page.route('**/api/consultations/admin/trials', route => {
    if (route.request().method() === 'POST') attempts++;
    return route.fulfill({json:{records:[
      {id:1, title:'六爻测试', bazi:false}, {id:2, title:'八字测试', bazi:true, dayun:false},
    ]}});
  });
  await page.goto('/pricing');
  await page.getByLabel('选择体验记录').selectOption('1');
  const click = (name: string) => page.locator('section').filter({hasText:name}).getByRole('button',{name:'管理员免费体验'}).click();
  const dialog = page.getByRole('dialog');
  await click('事业专项报告');
  await expect(dialog.getByRole('option')).toHaveCount(2);
  await expect(dialog.getByText(/八字测试/)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await click('双人合盘');
  await expect(dialog.getByText(/需要两份八字记录/)).toBeVisible();
  await dialog.getByRole('button',{name:'关闭面板'}).click();
  await click('个人完整命书');
  await expect(dialog.getByText(/还没有含大运/)).toBeVisible();
  await expect(dialog.getByRole('link',{name:'新增八字分析'})).toHaveAttribute('href','/analysis/start?from=trials');
  expect(attempts).toBe(0);
});

test('both homepages lead to samples and existing benefits without an order', async ({page}) => {
  const writes: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && /\/api\/(payments|orders|consultations)/.test(req.url())) writes.push(req.url());
  });
  await page.route('**/api/consultations/admin/trials', route => route.fulfill({ status: 403, json: {} }));
  await page.goto('/');
  await expect(page.getByRole('link', { name: '免费八字分析', exact: true })).toHaveAttribute('href', '/analysis/start');
  await page.getByRole('link', { name: '查看问答与报告样例' }).click();
  const examples = page.locator('section details');
  await expect(examples).toHaveCount(7);
  for (const sample of await examples.all()) {
    await sample.locator('summary').click();
    await expect(sample.getByText(/虚构节选/)).toBeVisible();
  }
  await expect(page.getByText('管理员免费体验')).toHaveCount(0);
  await expect(page.getByText('返回原对话使用问答权益').first()).toHaveAttribute('href', '/history');
  await page.getByText('查看已购报告').first().click();
  await expect(page).toHaveURL(/\/membership$/);
  await page.goto('/dashboard');
  const nav = page.getByRole('navigation', { name: '解读服务' });
  await expect(nav.getByText('继续已有问答')).toHaveAttribute('href', '/history');
  await expect(nav.getByText('专项报告与我的权益')).toHaveAttribute('href', '/membership');
  await nav.getByText('查看问答与报告样例').click();
  await expect(examples).toHaveCount(7);
  expect(writes).toEqual([]);
});

test('admin can save an analysis and return with only the owned record selected', async ({page}) => {
  const steps: string[] = [];
  await page.route('**/api/guest/analysis/example', route => route.fulfill({ json: {
    public_id: 'example', birth_time: '14:20:00', status: 'completed', analysis_result: { overview: '演示解读。' },
  }}));
  await page.route('**/api/guest/analysis/example/bind', route => {
    steps.push('bind');
    return route.fulfill({ json: {ok: true} });
  });
  await page.route('**/api/chat/init/reading', route => {
    steps.push('init');
    return route.fulfill({ json: {conversation_id: 'bazi_conv_91'} });
  });
  await page.route('**/api/consultations/admin/trials', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: {records: [{id: 91, title: '测试', bazi: true, dayun: true}]} });
  });
  await page.goto('/analysis/result/example?from=trials');
  await page.getByRole('button', { name: '保存记录并返回管理员体验' }).click();
  await expect(page.locator('#admin-trials select')).toHaveValue('91');
  expect(steps).toEqual(['bind', 'init']);
  await page.goto('/pricing?cid=93');
  await expect(page.locator('#admin-trials select')).toHaveValue('0');
});
