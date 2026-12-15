import { expect, test } from '@playwright/test';

test('one name, explicit cancellation and verified deletion', async ({ page }) => {
  const user = { id: 24, username: 'old_handle', nickname: 'Original', email: 'person@example.com', is_admin: false };
  await page.addInitScript(user => {
    if (location.pathname !== '/account') return;
    localStorage.setItem('disclaimer:accepted', 'true');
    localStorage.setItem('auth_token', 'mock-token');
    localStorage.setItem('chat:conv:1', 'private');
    sessionStorage.setItem('me', JSON.stringify(user));
  }, user);
  let deletes = 0;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/me/username') {
      expect(route.request().postDataJSON()).toEqual({ username: 'New Name' });
      return route.fulfill({ json: { id: user.id, username: 'New Name', nickname: 'New Name' } });
    }
    if (path === '/api/me' && route.request().method() === 'DELETE') {
      deletes++;
      expect(route.request().postDataJSON()).toEqual({ code: '567890', confirm: true });
      return route.fulfill({ json: { deleted: true } });
    }
    return route.fulfill({ json: path === '/api/me' ? user : { remaining: 3, total: 3, used: 0 } });
  });
  await page.goto('/account');
  await expect(page.getByText('@old_handle')).toHaveCount(0);
  await page.getByRole('button', { name: /編輯使用者名稱|编辑用户名/ }).click();
  await page.locator('#username').fill('New Name');
  await page.getByRole('button', { name: /儲存|保存/, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'New Name' })).toBeVisible();
  const open = page.getByRole('button', { name: /^(刪除帳號|注销账号)$/ });
  await open.click();
  await page.getByRole('button', { name: '取消' }).click();
  expect(deletes).toBe(0);
  await open.click();
  await page.getByRole('button', { name: /傳送驗證碼|发送验证码/ }).click();
  await page.locator('#close-code').fill('567890');
  const remove = page.getByRole('button', { name: /永久刪除帳號|永久注销账号/ });
  await expect(remove).toBeDisabled();
  await page.locator('form input[type=checkbox]').check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.route('**/', route => route.fulfill({ contentType: 'text/html', body: 'home' }));
  await remove.click();
  await expect(page).toHaveURL(/:\d+\/$/);
  expect(deletes).toBe(1);
  expect(await page.evaluate(() => [localStorage.auth_token, sessionStorage.me, localStorage['chat:conv:1']]))
    .toEqual([undefined, undefined, undefined]);
});
