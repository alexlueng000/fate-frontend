import { expect, test, type Page } from '@playwright/test';

const question = '想接受新公司的邀请吗？';
const answer = '可以先确认管理权限。';
const pass = {id:7, order_id:42, conversation_id:9001, name:'深度解读', question, background:'考虑团队规模',
  available:true, remaining:6, reply_limit:6, duration_hours:24, question_source:'entry', status:'ACTIVE', expires_at:new Date(Date.now()+3600000).toISOString()};
const offer = {product_id:11, code:'READING_24H_V1', name:'深度解读', kind:'consultation', price_cents:990,
  duration_hours:24, reply_limit:6, enabled:true, channels:['native','jsapi'], entry_required:true};
const report = {order_id:52, name:'事业报告', code:'REPORT_CAREER_V1', status:'READY'};
const button = (page: Page, name: string | RegExp) => page.getByRole('button',{name});

async function fixture(page:Page, type='bazi') {
  const data = {active:true, used:false, posts:[] as string[], reports:[] as typeof report[]};
  const hexagram = {id:7, hexagram_id:'inline-test', question, gender:'male', method:'number', numbers:{numbers:[3,5,7]},
    main_gua:'乾', change_gua:'姤', shi_yao:6, ying_yao:3, lines:{lines:[]}, ganzhi:null, created_at:'2026-10-02T00:00:00Z',
    timestamp:'2026-10-02T00:00:00Z', location:'上海', solar_time:false};
  await page.route('**/api/conversations/9001', r => r.fulfill({json:{id:9001, type, title:'旧标题', profile:{bazi_chart:{four_pillars:{day:['甲','午']}}}, hexagram:type==='liuyao'?hexagram:null,
    messages:[{id:1, role:'user',content:'原问题'}, {id:2,role:'assistant',content:'原回复'},
      ...data.used ? [{id:3,role:'user',content:question,pass_id:7},{id:4,role:'assistant',content:answer,pass_id:7}] : []]}}));
  await page.route('**/api/consultations/offer', r => r.fulfill({json:{offers:[offer]}}));
  await page.route('**/api/consultations/9001', r => r.fulfill({json:{conversation_id:9001, source:'本次记录',
    passes:data.active ? [{...pass,remaining:data.used ? 5 : 6}] : [], reports:data.reports}}));
  await page.route('**/api/consultations/9001/request', r => r.fulfill({json:{status:'IDLE',conversation_id:9001}}));
  page.on('request', r => { if (r.method()==='POST' && /\/api\/(chat$|payments|consultations\/9001\/messages|liuyao\/.+\/chat)/.test(r.url())) data.posts.push(r.url()); });
  return data;
}

test('daily and professional drafts stay separate, paid turns use the selected pass only', async ({page}) => {
  const data = await fixture(page);
  let key = '';
  await page.route('**/api/consultations/9001/messages', r => {
    const body = r.request().postDataJSON();
    expect(body).toMatchObject({pass_id:7, message:question});
    key = body.request_key; data.used = true;
    return r.fulfill({contentType:'text/event-stream',body:'data: {"text":"可以先确认管理权限。","replace":true}\n\ndata: [DONE]\n\n'});
  });
  await page.route('**/api/consultations/9001/requests/*', r => r.fulfill({json:{status:'SUCCEEDED',conversation_id:9001,
    request_key:key,pass_id:7,message:question,message_id:4,baseline_message_id:2,reply:answer}}));
  await page.goto('/chat?conv_id=9001');
  const input = page.locator('textarea:visible').last();
  await input.fill('日常草稿');
  await button(page,'打开对话工具').click();
  await button(page,/继续已购解读/).click();
  await expect(input).toHaveValue(question);
  expect(data.posts).toEqual([]);
  await button(page,'开始解读').click();
  await expect(page.getByText('本题还可追问 5 次',{exact:false})).toBeVisible();
  await expect(page.getByText('专业解读 · 本题',{exact:true})).toBeVisible();
  await input.fill('另存的追问');
  await button(page,'切回日常').click();
  await expect(input).toHaveValue('日常草稿');
  await button(page,'打开对话工具').click();
  await button(page,/继续已购解读/).click();
  await expect(input).toHaveValue('另存的追问');
  expect(data.posts).toHaveLength(1);
});

test('payment return restores the confirmed question and waits for manual submission', async ({page,isMobile}) => {
  const data = await fixture(page);
  data.active = false;
  const entryId = 'a'.repeat(32);
  const order = {id:42,product_id:11,out_trade_no:'TEST42',amount_cents:990,status:'CREATED'};
  await page.addInitScript(({isMobile,entryId}) => {
    Object.defineProperty(navigator,'userAgent',{value:isMobile?'iPhone MicroMessenger':'Chrome'});
    if (isMobile) sessionStorage.setItem('wechat_payment_oauth',JSON.stringify({state:'nonce',ticket:'ticket',conversationId:9001,
      expectedPrice:990,entryId,returnPath:'/chat?conv_id=9001'}));
  },{isMobile,entryId});
  await page.route('**/api/consultations/entry/prepare', r => {
    expect(r.request().postDataJSON()).toMatchObject({question,background:pass.background,source:{kind:'history',id:9001}});
    return r.fulfill({json:{conversation_id:9001,entry_id:entryId}});
  });
  await page.route('**/api/payments/wechat/**', r => {
    expect(r.request().postDataJSON()).toMatchObject({entry_id:entryId, conversation_id:9001,expected_price_cents:990});
    return r.fulfill({json:isMobile ? {order,pay_params:{package:'prepay_id=test'}} : {order,code_url:'weixin://wxpay/bizpayurl?pr=fixture'}});
  });
  await page.route('**/api/orders/42', r => r.fulfill({json:{...order,status:data.active?'PAID':'CREATED'}}));
  await page.goto('/chat?conv_id=9001'+(isMobile?'&code=ok&state=nonce':''));
  if (!isMobile) {
    await page.locator('textarea:visible').last().fill(question);
    await button(page,'打开对话工具').click();
    await button(page,/专业解读 · 付费/).click();
    await expect(page.getByLabel('你的问题')).toHaveValue(question);
    await page.getByLabel(/详细背景/).fill(pass.background);
    await button(page,'确认资料并付款').click();
  }
  await expect(page.getByText(/TEST42/)).toBeVisible();
  data.active = true;
  await button(page,/查询支付结果/).click();
  await button(page,'返回当前问题').click();
  await expect(button(page,'开始解读')).toBeEnabled();
  await expect(page.locator('textarea:visible').last()).toHaveValue(question);
  expect(data.posts).toHaveLength(1);
});

test('existing report opens in place without a checkout or paid message', async ({page}) => {
  const data = await fixture(page);
  data.reports.push(report);
  await page.route('**/api/consultations/reports/my/list*', r => r.fulfill({json:[report]}));
  await page.route('**/api/consultations/reports/52', r => r.fulfill({json:{status:'READY',body:'这份报告可以独立回看。'}}));
  await page.goto('/chat?conv_id=9001');
  await button(page,/事业报告 · 回看报告/).click();
  await expect(page.getByText('这份报告可以独立回看。')).toBeVisible();
  expect(data.posts).toEqual([]);
});

test('hexagram tools only show relevant options and preserve the original conversation', async ({page}) => {
  const data = await fixture(page,'liuyao');
  await page.goto('/liuyao?conv_id=9001&tools=1');
  await expect(button(page,'查看卦象')).toBeVisible();
  await expect(button(page,/专项报告/)).toHaveCount(0);
  await button(page,/继续已购解读/).click();
  await expect(button(page,'开始解读')).toBeEnabled();
  expect(data.posts).toEqual([]);
});


test('panel loads the requested pass, keeps an expired draft and never switches quota automatically', async ({page}) => {
  const data = await fixture(page);
  await page.goto('/panel?conv_id=9001&pass=7');
  await expect(button(page,'开始解读')).toBeEnabled();
  const input = page.getByLabel('对话输入框');
  await input.fill('想补充的信息');
  data.active = false;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText(/本次解读已结束/)).toBeVisible();
  await expect(input).toHaveValue('想补充的信息');
  await expect(button(page,'开始解读')).toBeDisabled();
  await button(page,'切回日常').click();
  await expect(button(page,'打开对话工具')).toBeVisible();
  expect(data.posts).toEqual([]);
});

test('membership returns to the purchased topic without starting another turn', async ({page}) => {
  const data = await fixture(page);
  await page.route('**/api/consultations/passes/my', r => r.fulfill({json:[{...pass,type:'bazi'}]}));
  await page.goto('/membership');
  await page.getByRole('link',{name:'继续本题解读'}).click();
  await expect(button(page,'开始解读')).toBeEnabled();
  await expect(page.getByLabel('对话输入框')).toHaveValue(question);
  expect(data.posts).toEqual([]);
});


test('a failed report retries on the same order and chapters open independently', async ({page}) => {
  const data = await fixture(page);
  data.reports.push({...report, status:'RETRY'});
  let generated = 0;
  await page.route('**/api/consultations/reports/my/list*', r => r.fulfill({json:data.reports}));
  await page.route('**/api/consultations/reports/52', r => {
    if (r.request().method()==='POST') {
      generated++;
      expect(r.request().postDataJSON()).toEqual({focus:'已核对的关注点'});
      return r.fulfill({json:{status:'RUNNING'}});
    }
    return r.fulfill({json:generated ? {status:'READY', body:'### 职业特点\n\n第一段内容\n\n### 发展方向\n\n第二段内容'} :
      {status:'RETRY',personalized:true,focus:'已核对的关注点'}});
  });
  await page.goto('/chat?conv_id=9001');
  await button(page,/事业报告 · 打开报告/).click();
  await expect(page.getByText(/可以免费重试/)).toBeVisible();
  expect(generated).toBe(0);
  await button(page,'生成报告').click();
  await expect(page.getByText('第一段内容')).toBeVisible();
  await page.getByText('发展方向',{exact:true}).click();
  await expect(page.getByText('第二段内容')).toBeVisible();
  expect(generated).toBe(1);
  expect(data.posts).toEqual([]);
});
