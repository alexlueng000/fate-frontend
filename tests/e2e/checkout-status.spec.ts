import { expect, test } from '@playwright/test';

test('order recovery checks the same order and waits for server confirmation', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('disclaimer:accepted', 'true');
    localStorage.setItem('auth_token', 'fixture');
  });
  const product = {
    id: 11, name: '年度套餐', kind: 'subscription', period: 'yearly', code: 'test-year',
    price_cents: 9900, bazi_quota: 100, liuyao_quota: 100, grants: [],
  };
  const order = { id: 42, product_id: 11, amount_cents: 9900, out_trade_no: 'TEST42', status: 'CREATED' };
  let orders = 0;
  let confirmed = false;
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/me') return route.fulfill({ json: { id: 1, username: 'fixture' } });
    if (path === '/api/membership/plans') return route.fulfill({ json: [product] });
    if (path === '/api/payments/wechat/native') {
      orders++;
      return route.fulfill({ json: { order, code_url: 'weixin://wxpay/bizpayurl?pr=fixture' } });
    }
    if (path === '/api/orders/42') {
      return confirmed ? route.fulfill({ json: { ...order, status: 'PAID' } }) : route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({ json: {} });
  });
  await page.goto('/pricing');
  await expect(page.getByText(/365 天/)).toBeVisible();
  await page.getByRole('button', { name: '购买年度套餐' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByAltText('微信支付二维码')).toBeVisible();
  const check = dialog.getByRole('button', { name: /查询支付结果/ });
  await check.click();
  await expect(dialog.getByRole('alert')).toContainText('请勿重复付款');
  await expect(dialog.getByText('支付成功')).toHaveCount(0);
  confirmed = true;
  await expect(dialog.getByText('支付成功')).toBeVisible({ timeout: 8000 });
  await expect(dialog.getByAltText('微信支付二维码')).toHaveCount(0);
  await expect(dialog.getByText(/TEST42/)).toBeVisible();
  expect(orders).toBe(1);
});
