import { expect, test, type Page } from '@playwright/test';

const offer = {
  product_id: 11, code: 'READING_24H_V1', name: '单问题深度解读', kind: 'consultation',
  price_cents: 990, duration_hours: 24, reply_limit: 6, enabled: true, channels: ['native', 'jsapi'],
};
const order = { id: 42, product_id: 11, amount_cents: 990, out_trade_no: 'TEST42', status: 'CREATED' };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ json: {} }));
});

async function openCheckout(page: Page, wechat: boolean) {
  const purchases: unknown[] = [];
  await page.addInitScript(isWeChat => {
    localStorage.setItem('disclaimer:accepted', 'true');
    localStorage.setItem('auth_token', 'fixture');
    Object.defineProperty(navigator, 'userAgent', { value: isWeChat ? 'iPhone MicroMessenger' : 'Chrome' });
    if (isWeChat) {
      sessionStorage.setItem('wechat_payment_oauth', JSON.stringify({
        state: 'nonce', ticket: 'ticket', conversationId: 9001, expectedPrice: 990,
      }));
      Object.assign(window, { WeixinJSBridge: {
        invoke: (_method: string, _params: unknown, done: (result: { err_msg: string }) => void) =>
          done({ err_msg: 'get_brand_wcpay_request:ok' }),
      } });
    }
  }, wechat);
  await page.route('**/api/me', route => route.fulfill({ json: { id: 90001, username: 'fixture', has_profile: true } }));
  await page.route('**/api/consultations/reports/my/list*', route => route.fulfill({ json: [] }));
  await page.route('**/api/consultations/offer', route => route.fulfill({ json: { ...offer, offers: [offer] } }));
  await page.route('**/api/consultations/9001', route => route.fulfill({ json: { passes: [] } }));
  await page.route('**/api/consultations/9001/request', route => route.fulfill({ json: { status: 'IDLE', conversation_id: 9001 } }));
  await page.route('**/api/conversations/9001', route => route.fulfill({ json: { id: 9001, title: '是否换工作', type: 'bazi', messages: [] } }));
  await page.route('**/api/payments/wechat/**', route => {
    purchases.push(route.request().postDataJSON());
    expect(route.request().url()).toMatch(wechat ? /\/jsapi$/ : /\/native$/);
    return route.fulfill({ json: wechat ? { order, pay_params: { package: 'prepay_id=test' } }
      : { order, code_url: 'weixin://wxpay/bizpayurl?pr=fixture' } });
  });
  await page.goto(wechat ? '/reading/9001?code=ok&state=nonce' : '/reading/9001?service=' + offer.code);
  if (!wechat) await page.getByRole('button', { name: '确认用于当前问题并付款' }).click();
  const dialog = page.getByRole('dialog').filter({ hasText: 'TEST42' });
  await expect(dialog).toBeVisible();
  expect(purchases).toEqual([expect.objectContaining({ conversation_id: 9001, expected_price_cents: 990 })]);
  return { dialog, purchases };
}

test('reading checkout recovers the same order only after server confirmation', async ({ page, isMobile }) => {
  let status = '';
  await page.route('**/api/orders/42', route => status
    ? route.fulfill({ json: { ...order, status } })
    : route.fulfill({ status: 503, json: {} }));
  const { dialog, purchases } = await openCheckout(page, isMobile);
  if (isMobile) {
    await dialog.getByRole('button', { name: '微信支付' }).click();
    await expect(dialog.getByRole('button', { name: '等待订单确认' })).toBeDisabled();
  } else {
    await expect(dialog.getByAltText('微信支付二维码')).toBeVisible();
  }
  const check = dialog.getByRole('button', { name: /查询支付结果/ });
  await check.click();
  await expect(dialog.getByRole('alert')).toContainText('请勿重复付款');
  await expect(dialog.getByText('支付已确认')).toHaveCount(0);
  status = 'CREATED';
  await check.click();
  await expect(dialog.getByText(/尚未收到支付确认/)).toBeVisible();
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  status = 'PAID';
  await check.click();
  await expect(dialog.getByText('支付已确认')).toBeVisible();
  await expect(dialog.getByAltText('微信支付二维码')).toHaveCount(0);
  await expect(check).toHaveCount(0);
  await dialog.getByRole('button', { name: '返回当前问题' }).click();
  await expect(dialog).toHaveCount(0);
  expect(purchases).toHaveLength(1);
});

test('QR retry reuses the order and a refund stops payment', async ({ page }) => {
  await page.addInitScript(() => {
    const render = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      if (this.width === 240 && !sessionStorage.getItem('qr-retry')) throw new Error('QR unavailable');
      return render.apply(this, args);
    };
  });
  let refunded = false;
  await page.route('**/api/orders/42', route => route.fulfill({ json: refunded
    ? { ...order, status: 'PARTIALLY_REFUNDED' } : { ...order, id: 43, status: 'PAID' } }));
  const { dialog, purchases } = await openCheckout(page, false);
  await expect(dialog.getByText(/暂时无法显示支付二维码/)).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem('qr-retry', '1'));
  await dialog.getByRole('button', { name: '重新生成二维码' }).click();
  await expect(dialog.getByAltText('微信支付二维码')).toBeVisible();
  const check = dialog.getByRole('button', { name: /查询支付结果/ });
  await check.click();
  await expect(dialog.getByText(/请勿重复付款/)).toBeVisible();
  await expect(dialog.getByText('支付已确认')).toHaveCount(0);
  refunded = true;
  await check.click();
  await expect(dialog.getByText('订单已部分退款')).toBeVisible();
  await expect(dialog.getByAltText('微信支付二维码')).toHaveCount(0);
  await expect(check).toHaveCount(0);
  expect(purchases).toHaveLength(1);
});
