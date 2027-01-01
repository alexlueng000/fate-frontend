import { test, expect } from '@playwright/test';

test('unconfigured payment methods show the live total without an order and preserve existing balances', async ({ page }, info) => {
  const payments: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && /\/api\/(payments|orders)/.test(req.url())) payments.push(req.url());
  });
  await page.goto('/pricing');
  await expect(page.getByRole('button',{name:'确认订单'})).toHaveCount(6);
  await expect(page.getByRole('link', { name: '开始免费分析' })).toHaveAttribute('href', '/analysis/start');
  await page.getByText(/查看示例/).click();
  await page.getByRole('button',{name:'确认订单'}).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button',{name:'支付 ¥9.90'})).toBeDisabled();
  await expect(dialog.getByRole('radio')).toHaveCount(2);
  await expect(dialog.getByRole('radio').first()).toBeDisabled();
  await expect(dialog.getByRole('radio').last()).toBeDisabled();
  await expect(dialog.locator('textarea')).toHaveCount(0);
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
    return route.abort();
  });
  await page.route('**/api/consultations/entry/prepare', route => {
    const body = route.request().postDataJSON();
    expect(body.trial).toBe(true);
    if (body.code !== 'READING_24H_V1') expect(body.simulated_method).toBe('alipay');
    expect(body.source.kind).toBe('profile');
    return route.fulfill({json:{conversation_id:9001,trial_order:body.code === 'READING_24H_V1' ? 101 : 102}});
  });
  await page.route('**/api/consultations/9001/request', route => route.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/conversations/9001', route => route.fulfill({json:{id:9001,title:'测试命盘',type:'bazi',messages:[]}}));
  await page.route('**/api/consultations/9001', route => route.fulfill({ json: { passes: [
    {id:1, order_id:100, status:'ACTIVE', available:true, remaining:2, conversation_id:9001},
    {id:2, order_id:101, status:'PREVIEW', reply_limit:6, available:true, remaining:6, conversation_id:9001},
  ]}}));
  await page.route('**/api/consultations/reports/my/list*', route => route.fulfill({json:[
    {order_id:102, name:'事业专项报告', trial:true, status:'RUNNING', conversation_id:9001},
  ]}));
  let ready = false;
  await page.route('**/api/consultations/reports/102', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({json: !ready ? {status:'RUNNING'} : {status:'READY', body:'测试事业报告正文'}});
  });
  await page.goto('/pricing');
  await page.getByRole('button', { name:'补齐深度解读商品及配置' }).click();
  await expect(page.getByText('缺少深度解读商品')).toHaveCount(0);
  const trialButton = (name: string) => page.locator('section').filter({hasText:name}).getByRole('button',{name:'管理员免费体验'});
  await expect(page.getByRole('button', {name:'管理员免费体验'})).toHaveCount(6);
  await trialButton('单问题深度解读').click();
  const picker = page.getByRole('dialog');
  await picker.getByLabel('你的问题').fill('要不要转岗？');
  await picker.getByLabel(/详细背景/).fill('有新机会');
  await expect(picker.getByText(/1990-06-15/)).toBeVisible();
  await picker.getByRole('button', {name:'确认并开始体验'}).click();
  await expect(page.getByText(/剩余 6 次成功回复/)).toBeVisible();
  await expect(page.locator('textarea').first()).toHaveValue('要不要转岗？\n背景：有新机会');
  await page.goto('/pricing');
  await trialButton('事业专项报告').click();
  const simulate = picker.getByRole('button', {name:'模拟支付并生成报告'});
  await expect(simulate).toBeDisabled();
  await picker.getByRole('radio', {name:/支付宝/}).check();
  await simulate.click();
  await expect(page.getByText(/Stage 模拟支付成功/)).toBeVisible();
  await expect(page.getByText(/正在生成，可以离开/)).toBeVisible();
  ready = true;
  await expect(page.getByText('测试事业报告正文')).toBeVisible({ timeout: 12000 });
  await expect(page.getByRole('button',{name:'生成报告'})).toHaveCount(0);
  await expect(page.getByText(/剩余 2 次成功回复/)).toHaveCount(0);
  expect(payments).toEqual([]);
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
  await expect(examples).toHaveCount(6);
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
  await expect(examples).toHaveCount(6);
  await page.getByRole('button',{name:'确认订单'}).first().click();
  await expect(page.getByText('应付金额')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('使用已有权益')).toBeVisible();
  await expect(page.getByText('确认资料，前往付款')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('new users can use time divination, manual birth or optional history; pairs require consent', async ({page}) => {
  await page.route('**/api/consultations/admin/trials', r => r.fulfill({json:{records:[]}}));
  await page.route('**/api/consultations/entry/options', r => r.fulfill({json:{
    records:[{id:17,title:'旧档案',bazi:true,dayun:true}],profile:null,
  }}));
  const bodies: {source:{kind:string;id?:number};partner:{kind:string};consent:boolean}[] = [];
  await page.route('**/api/consultations/entry/prepare', r => {
    bodies.push(r.request().postDataJSON());
    return r.fulfill({status:409,json:{detail:'测试中止'}});
  });
  await page.goto('/pricing');
  const click = (name: string) => page.locator('section').filter({hasText:name}).getByRole('button',{name:'管理员免费体验'}).click();
  const drawer = page.getByRole('dialog');
  const submit = drawer.getByRole('button',{name:'确认并开始体验'});
  await click('单问题深度解读');
  await drawer.getByLabel('你的问题').fill('如何选择？');
  await drawer.getByLabel('六爻').check();
  await submit.click();
  await expect(drawer.getByText('测试中止')).toBeVisible();
  expect(bodies[0].source.kind).toBe('liuyao');
  await page.keyboard.press('Escape');
  await click('2027 年度报告');
  await expect(drawer.getByText(/报告年份/)).toBeVisible();
  await page.keyboard.press('Escape');
  await click('双人合盘');
  await drawer.getByLabel('资料来源').first().selectOption('history');
  await drawer.getByLabel('历史八字记录').selectOption('17');
  await drawer.getByLabel('性别').selectOption('female');
  await drawer.getByLabel('出生日期').fill('1991-09-03');
  await drawer.getByLabel('出生时间').fill('09:20');
  await drawer.getByLabel('出生地点').fill('广州');
  await drawer.getByRole('radio', {name:/微信支付/}).check();
  const simulate = drawer.getByRole('button', {name:'模拟支付并生成报告'});
  await simulate.click();
  expect(bodies).toHaveLength(1);
  await drawer.getByRole('checkbox').check();
  await simulate.click();
  await expect(drawer.getByText('测试中止')).toBeVisible();
  expect(bodies[1]).toMatchObject({source:{kind:'history',id:17},partner:{kind:'birth'},consent:true});
});

test('ordinary checkout keeps chosen product and requires payment confirmation', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', {value:'desktop'}));
  await page.route('**/api/consultations/admin/trials', r => r.fulfill({status:403,json:{}}));
  await page.route('**/api/consultations/offer', r => r.fulfill({json:{
    enabled:true,channels:['native'],code:'READING_24H_V1',name:'单问题深度解读',price_cents:990,duration_hours:24,reply_limit:6,
  }}));
  await page.route('**/api/consultations/entry/prepare', r => {
    expect(r.request().postDataJSON()).toMatchObject({trial:false,channel:'native',question:'如何转岗？',source:{kind:'profile'}});
    return r.fulfill({json:{conversation_id:9001}});
  });
  await page.route('**/api/consultations/9001/request', r => r.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/consultations/9001', r => r.fulfill({json:{passes:[]}}));
  await page.route('**/api/conversations/9001', r => r.fulfill({json:{id:9001,title:'转岗',type:'bazi',messages:[]}}));
  await page.goto('/pricing');
  await page.getByRole('button',{name:'填写我的问题'}).click();
  await page.getByLabel('你的问题').fill('如何转岗？');
  await page.getByText('确认资料，前往付款').click();
  await expect(page.getByText('确认用于当前问题并付款')).toBeVisible();
  await expect(page).toHaveURL(/reading\/9001\?service=READING_24H_V1$/);
});

test('prepared pair opens the report with the authorized partner, changing partner resets consent', async ({page}) => {
  await page.route('**/api/consultations/admin/trials', r => r.fulfill({json:{records:[]}}));
  await page.route('**/api/consultations/entry/options', r => r.fulfill({json:{
    records:[{id:9002,title:'乙',bazi:true},{id:9003,title:'丙',bazi:true}],
    profile:{id:1,gender:'male',calendar_type:'solar',birth_date:'1990-01-01',birth_time:'12:00',birth_location:'杭州'},
  }}));
  await page.route('**/api/consultations/entry/prepare', r => {
    expect(r.request().postDataJSON()).toMatchObject({source:{kind:'profile'},partner:{id:9002},consent:true});
    return r.fulfill({json:{conversation_id:9001,partner_id:9002,trial_order:76}});
  });
  await page.route('**/api/consultations/9001/request', r => r.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/consultations/9001', r => r.fulfill({json:{passes:[]}}));
  await page.route('**/api/conversations/9001', r => r.fulfill({json:{id:9001,title:'合盘',type:'bazi',messages:[]}}));
  await page.route('**/api/consultations/reports/my/list*', r => r.fulfill({json:[
    {order_id:76,name:'双人合盘',status:'NEW',conversation_id:9001,trial:true},
  ]}));
  await page.route('**/api/consultations/reports/76', r => r.fulfill({json:{
    status:'NEW', partners:[{id:9002,title:'乙'},{id:9003,title:'丙'}],
  }}));
  await page.goto('/pricing');
  await page.locator('section').filter({hasText:'双人合盘'}).getByText('管理员免费体验').click();
  await page.getByLabel('资料来源').last().selectOption('history');
  await page.getByLabel('历史八字记录').selectOption('9002');
  await page.getByRole('dialog').getByRole('checkbox').check();
  await page.getByRole('radio', {name:/微信支付/}).check();
  await page.getByRole('button',{name:'模拟支付并生成报告'}).click();
  await expect(page.getByLabel('第二份八字记录')).toHaveValue('9002');
  await expect(page.getByText('生成报告',{exact:true})).toBeEnabled();
  await page.getByLabel('第二份八字记录').selectOption('9003');
  await expect(page.getByText('生成报告',{exact:true})).toBeDisabled();
  await expect(page.locator('textarea')).toHaveCount(0);
});

test('Alipay uses the confirmed product, device and price without sending data to a live gateway', async ({page,isMobile})=>{
  const channel = isMobile ? 'alipay_h5' : 'alipay_pc';
  const code = 'READING_24H_V1';
  const entry = 'a'.repeat(32);
  await page.addInitScript(mobile=>Object.defineProperty(navigator,'userAgent',{value:mobile?'iPhone Mobile Safari':'desktop'}),isMobile);
  await page.route('**/api/consultations/admin/trials',r=>r.fulfill({status:403,json:{}}));
  await page.route('**/api/consultations/offer',r=>r.fulfill({json:{
    enabled:true,channels:['native','alipay_pc','alipay_h5'],entry_required:true,code,name:'单问题深度解读',price_cents:990,duration_hours:24,reply_limit:6,
  }}));
  await page.route('**/api/consultations/entry/prepare',r=>{
    expect(r.request().postDataJSON()).toMatchObject({channel,code,price_cents:990,trial:false});
    return r.fulfill({json:{conversation_id:9001,entry_id:entry}});
  });
  await page.route('**/api/consultations/9001/request', r => r.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/consultations/9001', r => r.fulfill({json:{passes:[]}}));
  await page.route('**/api/conversations/9001', r => r.fulfill({json:{id:9001,title:'转岗',type:'bazi',messages:[]}}));
  await page.route('**/api/payments/alipay/'+channel,r=>{
    expect(r.request().postDataJSON()).toEqual({product_code:code,conversation_id:9001,entry_id:entry,expected_price_cents:990});
    return r.fulfill({json:{order_id:12,fields:{charset:'utf-8',sign:'test-only',biz_content:'{}'}}});
  });
  await page.route('https://openapi.alipay.com/**',r=>r.fulfill({body:'intercepted',contentType:'text/plain'}));
  await page.goto('/pricing');
  await page.getByRole('button',{name:'填写我的问题'}).click();
  await page.getByLabel('你的问题').fill('如何转岗？');
  await page.getByRole('radio',{name:/支付宝/}).check();
  await page.getByText('确认资料，前往付款').click();
  await expect(page.getByRole('radio',{name:/支付宝/})).toBeChecked();
  const gateway = page.waitForRequest(r=>r.url().startsWith('https://openapi.alipay.com/'));
  await page.getByText('确认用于当前问题并付款').click();
  const request=await gateway;
  expect(request.method()).toBe('POST');
  expect(request.postData()).toContain('sign=test-only');
  expect(request.postData()).not.toContain('question');
});

test('Alipay return waits for a matching paid order and report', async ({page})=>{
  let paid = false;
  let ready = false;
  await page.route('**/api/consultations/reports/my/list*', route => route.fulfill({json:paid ? [
    {order_id:91, name:'事业专项报告', status:'RUNNING', conversation_id:9001},
  ] : []}));
  await page.route('**/api/consultations/reports/91', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({json:!ready ? {status:'RUNNING'} : {status:'READY',body:'已付款报告正文'}});
  });
  await page.route('**/api/orders/91',r=>r.fulfill({json:{id:91,status:paid?'PAID':'CREATED'}}));
  await page.route('**/api/consultations/9001',r=>r.fulfill({json:{passes:[],reports:paid?[{order_id:91,conversation_id:9001}]:[]}}));
  await page.route('**/api/consultations/9001/request',r=>r.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  await page.route('**/api/conversations/9001',r=>r.fulfill({json:{id:9001,title:'事业',type:'bazi',messages:[]}}));
  await page.goto('/reading/9001?ali_order=91&trade_status=TRADE_SUCCESS');
  await expect(page.getByText(/正在核对支付宝订单/)).toBeVisible();
  await expect(page).toHaveURL(/ali_order=91/);
  paid=true;
  await page.getByRole('button',{name:'重新查单'}).click();
  await expect(page).toHaveURL(/reading\/9001\?report=91$/);
  await expect(page.getByText(/正在生成，可以离开/)).toBeVisible();
  ready = true;
  await expect(page.getByText('已付款报告正文')).toBeVisible({ timeout: 12000 });
  await expect(page.getByText(/Stage 模拟支付成功/)).toHaveCount(0);
});

test('payment demo switches methods and resets without creating orders', async ({ page }) => {
  const writes: string[] = [];
  await page.goto('/pricing');
  const order = page.getByRole('button', { name: '确认订单' }).first();
  await order.click();
  const dialog = page.getByRole('dialog');
  const demo = dialog.getByRole('button', { name: /进入支付演示/ });
  page.on('request', req => {
    if (req.method() !== 'GET' && req.url().includes('/api/')) writes.push(req.url());
  });
  await demo.click();
  const pay = dialog.getByRole('button', { name: '模拟支付 ¥9.90' });
  await expect(pay).toBeDisabled();
  for (const method of ['支付宝', '微信支付']) {
    await dialog.getByRole('radio', { name: new RegExp(method) }).check();
    await pay.click();
    await expect(dialog.getByRole('status')).toContainText('模拟支付成功');
    await expect(dialog.getByRole('status')).toContainText(method + '演示');
    await expect(dialog.getByRole('status')).toContainText('实际扣款 ¥0.00');
    if (method === '支付宝') {
      await dialog.getByRole('button', { name: '重新演示' }).click();
      await expect(pay).toBeDisabled();
    }
  }
  await dialog.getByRole('button', { name: '完成' }).click();
  await order.click();
  await expect(demo).toBeVisible();
  await demo.click();
  await expect(pay).toBeDisabled();
  await dialog.getByRole('button', { name: '退出演示' }).click();
  await expect(dialog.getByRole('radio').first()).toBeDisabled();
  expect(writes).toEqual([]);
});
