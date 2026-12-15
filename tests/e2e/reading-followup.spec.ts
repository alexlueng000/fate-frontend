import { expect, test } from '@playwright/test';

const user = { id: 41, username: 'reader', has_profile: true };
const text = '先整理目前的工作重點。';
const target = '/analysis/result/sample?intent=bind_continue&section=career';

test('phone and email switching preserves the chapter return path', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
  await page.route('**/api/**', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/login?redirect=' + encodeURIComponent(target));
  await page.locator('a[href*="method=phone"]').click();
  await expect(page).toHaveURL(/method=phone/);
  expect(new URL(page.url()).searchParams.get('redirect')).toBe(target);
  await page.getByRole('link', { name: /郵箱登入|邮箱登录/ }).click();
  await expect(page.locator('#email')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('redirect')).toBe(target);
});

test('chapter follow-up uses the bound conversation even after a reload', async ({ page }) => {
  await page.addInitScript(user => {
    localStorage.setItem('disclaimer:accepted', 'true');
    localStorage.setItem('auth_token', 'mock-token');
    localStorage.setItem('chat:active:bazi', 'bazi_conv_1');
    sessionStorage.setItem('me', JSON.stringify(user));
  }, user);
  const actions: string[] = [];
  const messages: { id: number; role: string; content: string }[] = [];
  const chart = { gender: '女', solar_date: '1993-03-09 07:00:00', four_pillars: {
    year: ['甲', '子'], month: ['丙', '寅'], day: ['戊', '辰'], hour: ['庚', '午'] }, dayun: [] };
  await page.route('**/api/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.slice(4);
    const reply = (json: unknown) => route.fulfill({ json });
    if (path === '/me') return reply(user);
    if (path === '/profile/me') return reply({ bazi_chart: { mingpan: { ...chart, gender: '男' } } });
    if (path === '/guest/analysis/sample') return reply({ public_id: 'sample', status: 'succeeded',
      birth_date: '1993-03-09', birth_time: '07:00:00', gender: 'female', birth_location: '台北',
      bazi_result: { mingpan: chart }, analysis_result: { career: text } });
    if (path === '/guest/analysis/sample/bind') { actions.push('bind'); return reply({ ok: true, user_id: 41 }); }
    if (path === '/chat/init/reading') {
      expect(request.postDataJSON()).toEqual({ guest_analysis_public_id: 'sample' });
      actions.push('init');
      return reply({ conversation_id: 'bazi_conv_42' });
    }
    if (path === '/conversations/42') return reply({ id: 42, type: 'bazi', profile: { bazi_chart: chart }, messages });
    if (path === '/chat/conversations/bazi_conv_42/request') {
      return reply({ state: 'idle', conversation_id: 'bazi_conv_42' });
    }
    if (path === '/chat') {
      expect(request.postDataJSON().conversation_id).toBe('bazi_conv_42');
      actions.push('send');
      messages.push({ id: 1, role: 'user', content: text }, { id: 2, role: 'assistant', content: '已保存的回答。' });
      return route.fulfill({ contentType: 'text/event-stream', body: 'data: {"text":"已保存的回答。","replace":true}\n\ndata: {"meta":{"message_id":2}}\n\ndata: [DONE]\n\n' });
    }
    if (path === '/chat/init' || path === '/conversations/1') actions.push('wrong chart');
    const quota = { remaining: 3, used: 0, total: 3, is_unlimited: false };
    if (path === '/quota/me/all') return reply({ chat: quota, liuyao_chat: quota });
    return reply(quota);
  });
  await page.goto(target);
  await expect(page).toHaveURL(/panel\?reading=bazi_conv_42$/, { timeout: 25000 });
  await expect(page.locator('textarea:visible')).toHaveValue(/工作重點|工作重点/);
  expect(actions).toEqual(['bind', 'init']);
  const send = page.getByRole('button', { name: /^(傳送|发送)$/ });
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText(/已(保存|儲存)的回答。/).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText(/已(保存|儲存)的回答。/).first()).toBeVisible();
  expect(actions).toEqual(['bind', 'init', 'send']);
  await page.route('**/api/conversations/42', route => route.fulfill({ status: 404, json: {} }));
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: /重新追問|重新追问/ })).toBeVisible();
  await expect(page.locator('textarea:visible')).toBeDisabled();
  expect(actions).toEqual(['bind', 'init', 'send']);
});
