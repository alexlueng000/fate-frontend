import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
  await page.route('**/api/auth/web/config', route => route.fulfill({ json: { email_verification_required: true } }));
  await page.route('**/api/me', route => route.fulfill({ status: 401, json: {} }));
  await page.route('**/api/auth/web/google/config', route => route.fulfill({ json: { client_id: null } }));
});

test('email signup requires a code and no invitation', async ({ page }) => {
  await page.route('**/api/auth/web/send-code', route => {
    expect(route.request().postDataJSON().purpose).toBe('register');
    return route.fulfill({ json: { expires_in: 600 } });
  });
  await page.route('**/api/auth/web/register', route => route.fulfill({ status: 400, json: { detail: 'code_invalid' } }));
  await page.goto('/register');
  await expect(page.locator('#register-invitationCode')).toHaveCount(0);
  await page.locator('#email').fill('person@example.com');
  await page.locator('#password').fill('a long test password');
  await page.locator('form input[type=checkbox]').check();
  const submit = page.locator('form button[type=submit]');
  await expect(submit).toBeDisabled();
  await page.getByRole('button', { name: /傳送驗證碼|发送验证码/ }).click();
  await expect(page.locator('form [role=status]')).toBeVisible();
  await page.locator('#verification').fill('123456');
  await submit.click();
  await expect(page.locator('form [role=alert]')).toContainText(/失效/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test('legacy login reveals verification only after password check', async ({ page }) => {
  await page.route('**/api/auth/web/login', route => route.fulfill({ status: 403, json: { detail: 'verify_email' } }));
  await page.goto('/login?redirect=%2Fchat%3Fpreview%3Dtest');
  await expect(page.locator('#verification')).toHaveCount(0);
  await page.locator('#email').fill('person@example.com');
  await page.locator('#password').fill('oldpass');
  await page.locator('form button[type=submit]').click();
  await expect(page.locator('#verification')).toBeVisible();
  const user = { id: 41, username: 'reader', has_profile: false };
  await page.route('**/api/me', route => route.fulfill({ json: user }));
  await page.route('**/api/auth/web/login', route => route.fulfill({ json: { access_token: 'mock', user } }));
  await page.locator('#verification').fill('123456');
  await page.locator('form button[type=submit]').click();
  await expect(page).toHaveURL(/chat\?preview=test$/, { timeout: 20000 });
});

test('Google uses the server nonce and requests proof before linking', async ({ page }) => {
  await page.route('**/api/auth/web/google/config', route => route.fulfill({ json: { client_id: 'test', nonce: 'abc' } }));
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google = {accounts:{id:{
      initialize(config){this.config=config},
      renderButton(el){const b=document.createElement('button');b.type='button';b.innerText='Google test';
        b.onclick=()=>this.config.callback({credential:'demo'});el.appendChild(b)}
    }}}`,
  }));
  await page.route('**/api/auth/web/google', route => {
    expect(route.request().postDataJSON()).toEqual({ credential: 'demo', nonce: 'abc' });
    return route.fulfill({ status: 403, json: { detail: { code: 'google_verify', email: 'person@example.com' } } });
  });
  await page.goto('/login');
  await page.getByText('Google test').click();
  await expect(page.locator('#email')).toHaveValue('person@example.com');
  await expect(page.locator('#verification')).toBeVisible();
  await expect(page.locator('#password')).toHaveCount(0);
});

test('local preview accepts eight characters and sends no verification request', async ({ page }) => {
  await page.route('**/api/auth/web/config', route => route.fulfill({ json: { email_verification_required: false } }));
  await page.route('**/api/auth/web/send-code', () => { throw new Error('unexpected email'); });
  await page.route('**/api/auth/web/register', route => {
    expect(route.request().postDataJSON()).toEqual({ email: 'preview@example.com', password: 'abc12345' });
    return route.fulfill({ status: 409, json: { detail: 'account_conflict' } });
  });
  await page.goto('/register');
  await page.locator('#email').fill('preview@example.com');
  await page.locator('form input[type=checkbox]').check();
  await expect(page.locator('#verification')).toHaveCount(0);
  const submit = page.locator('form button[type=submit]');
  await page.locator('#password').fill('abc1234');
  await expect(submit).toBeDisabled();
  await page.locator('#password').fill('abc12345');
  await submit.click();
  await expect(page.locator('form [role=alert]')).toBeVisible();
});
