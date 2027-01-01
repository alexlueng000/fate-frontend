import { api, authHeaders, postJSON } from './api';
import type { PayChannel } from './reading-offer';

export function isAlipay(
  channel: string,
): channel is 'alipay_pc' | 'alipay_h5' {
  return channel === 'alipay_pc' || channel === 'alipay_h5';
}

export async function payWithAlipay(
  channel: PayChannel,
  productCode: string,
  cid: number,
  priceCents: number,
  entryId: string,
) {
  if (!isAlipay(channel)) throw new Error('请选择支付宝渠道');
  const { fields } = await postJSON<{ fields: Record<string, string> }>(
    api('/payments/alipay/' + channel),
    {
      product_code: productCode,
      conversation_id: cid,
      expected_price_cents: priceCents,
      entry_id: entryId,
    },
    { headers: authHeaders() },
  );
  if (!fields?.sign || !fields.biz_content)
    throw new Error('无法取得支付信息，请在我的权益中核对订单。');
  // Keep the signed fields out of the URL. Only the fixed production gateway receives them.
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://openapi.alipay.com/gateway.do?charset=utf-8';
  for (const [name, value] of Object.entries(fields)) {
    if (name === 'charset') continue;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}
