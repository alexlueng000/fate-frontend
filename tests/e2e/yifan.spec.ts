import { test, expect } from '@playwright/test';

test('a guest question goes into analysis and stays out of URLs', async ({
  page,
}) => {
  const question = '换一份工作，应该先考虑什么？';
  const result = {
    public_id: 'demo-test',
    birth_date: '1995-08-16',
    birth_time: '10:30:00',
    gender: 'female',
    status: 'succeeded',
    analysis_result: {
      question,
      answer: '先了解团队。',
      overview: '个人解读。',
    },
  };
  await page.route('**/guest/analysis/start', async (route) => {
    expect(route.request().postDataJSON().question).toBe(question);
    await route.fulfill({ json: result });
  });
  await page.route('**/guest/analysis/demo-test', (route) =>
    route.fulfill({ json: result }),
  );
  await page.goto('/');
  await page.locator('.hero .topics button').first().click();
  await expect(page.locator('#question')).toHaveValue(/副业/);
  await page.locator('#question').fill(question);
  await page.locator('.hero .primary').click();
  await expect(page.locator('.formwrap .me')).toHaveText(question);
  expect(page.url()).not.toContain(encodeURIComponent(question));
  await page.locator('input[type=date]').fill('1995-08-16');
  await page.locator('input[type=time]').fill('10:30');
  await page.getByLabel('出生城市').fill('浙江杭州');
  await page.getByRole('button', { name: '开始免费解读' }).click();
  await expect(page.getByText('先了解团队。')).toBeVisible();
  await expect(page.locator('.yf .me')).toHaveText(question);
});

test('a dashboard question starts one new conversation and sends only once', async ({
  page,
}) => {
  let sends = 0;
  await page.route('**/api/chat/init', (route) =>
    route.fulfill({ json: { conversation_id: 'bazi_conv_123' } }),
  );
  await page.route('**/api/chat/conversations/bazi_conv_123/request', (route) =>
    route.fulfill({
      json: { conversation_id: 'bazi_conv_123', state: 'idle' },
    }),
  );
  await page.route('**/api/chat', (route) => {
    sends++;
    expect(route.request().postDataJSON().message).toBe('如何准备转岗？');
    return route.fulfill({
      contentType: 'text/event-stream',
      body: 'data: {"text":"先了解岗位需求。"}\n\ndata: {"meta":{"message_id":2}}\n\ndata: [DONE]\n\n',
    });
  });
  await page.goto('/dashboard');
  await expect(page.getByText('已关联我的命盘')).toBeVisible();
  await page.locator('#question').fill('如何准备转岗？');
  await page.locator('.box .send').click();
  await expect(page.getByText('先了解岗位需求。')).toBeVisible();
  await page.reload();
  await expect(page.locator('.reading-composer')).toBeVisible();
  expect(sends).toBe(1);
});

test('guest follow-up carries the edited question into a draft without sending', async ({
  page,
}) => {
  let sends = 0;
  await page.route('**/api/chat', (route) => {
    sends++;
    return route.abort();
  });
  await page.goto('/');
  await page.locator('#question').fill('原问题');
  await page.locator('.ask .primary').click();
  await page.getByRole('button', { name: '修改问题' }).click();
  await page.getByLabel('修改你的问题').fill('我该如何准备转岗？');
  await page.getByRole('button', { name: '确认问题' }).click();
  await page.locator('input[type=date]').fill('1995-08-16');
  await page.locator('input[type=time]').fill('10:30');
  await page.getByLabel('出生城市').fill('浙江杭州');
  await page.getByRole('button', { name: '开始免费解读' }).click();
  await expect(page.locator('.yf-first .me')).toHaveText('我该如何准备转岗？');
  await page.getByLabel('输入追问').fill('我应该先问谁？');
  await page.locator('.yf-first .send').click();
  const input = page.getByRole('textbox', { name: '对话输入框' });
  await expect(input).toHaveValue(/我该如何准备转岗？[\s\S]*我应该先问谁？/);
  expect(sends).toBe(0);
});
