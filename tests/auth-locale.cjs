const {chromium, expect} = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
    const base = process.env.PREVIEW_URL || 'http://127.0.0.1:3019';
    await page.goto(base + '/login');
    await expect(page.getByRole('heading', {name: '電子郵件登入', exact: true})).toBeVisible();
    await expect(page.getByText('手機登入 / 註冊', {exact:true})).toHaveCount(0);
    await page.locator('#email').fill('invalid');
    await expect(page.getByText('電子郵件格式不正確')).toBeVisible();
    await expect(page.getByRole('button',{name:'登入',exact:true})).toBeDisabled();
    await page.goto(base + '/register');
    await expect(page.getByRole('heading',{name:'註冊電子郵件帳戶'})).toBeVisible();
    await page.locator('#register-password').fill('Abcdef12');
    await expect(page.getByText('密碼強度：很強')).toBeVisible();
    await expect(page.getByRole('button',{name:'註冊電子郵件帳戶',exact:true})).toBeDisabled();
    await page.goto(base + '/forgot-password');
    await expect(page.getByRole('heading',{name:'找回密碼'})).toBeVisible();
    await expect(page.getByRole('button',{name:'寄送驗證碼'})).toBeDisabled();
    await page.goto(base + '/reset-password?email=test%40example.com');
    await expect(page.getByRole('heading',{name:'重設密碼'})).toBeVisible();
    await expect(page.getByPlaceholder('you@example.com')).toHaveValue('test@example.com');
    await page.getByPlaceholder('至少 8 碼').fill('Abcdef12');
    await page.getByPlaceholder('再次輸入新密碼').fill('different');
    await expect(page.getByText('兩次輸入的密碼不一致')).toBeVisible();
    console.log('PASS: four Traditional Chinese auth pages, overseas email default, validation unchanged');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
