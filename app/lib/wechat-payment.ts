'use client';

import { useEffect } from 'react';
import { api, authHeaders, postJSON, createWeChatNativeCheckout, type WeChatNativeCheckoutResult } from './api';

export type WeChatPayParams = {
  appId: string;
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: 'RSA';
  paySign: string;
};
export type WeChatCheckout = WeChatNativeCheckoutResult & { pay_params?: WeChatPayParams };
const PENDING_KEY = 'wechat_payment_oauth';

export async function startWeChatCheckout(productCode: string, conversationId?: number, expectedPrice?: number, entryId?: string): Promise<WeChatCheckout | null> {
  if (!/MicroMessenger/i.test(navigator.userAgent)) return createWeChatNativeCheckout(productCode, conversationId, expectedPrice, entryId);
  const inline = entryId && ['/panel','/chat','/liuyao'].includes(window.location.pathname);
  const returnPath = window.location.pathname + (inline ? '?conv_id=' + conversationId : '');
  const result = await postJSON<{ url: string; state: string; ticket: string }>(
    api('/payments/wechat/jsapi/authorize'),
    { product_code: productCode, conversation_id: conversationId, expected_price_cents: expectedPrice, entry_id: entryId, redirect_uri: window.location.origin + returnPath },
    { headers: authHeaders() },
  );
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ state: result.state, ticket: result.ticket, conversationId, expectedPrice, entryId, returnPath }));
  window.location.assign(result.url);
  return null;
}

export function useWeChatPaymentReturn(
  onCheckout: (checkout: WeChatCheckout) => void,
  onError: (error: string) => void,
  expectedCid?: number,
) {
  useEffect(() => {
    const url = new URL(window.location.href);
    const state = url.searchParams.get('state');
    const stored = sessionStorage.getItem(PENDING_KEY);
    if (!state || !stored) return;
    const code = url.searchParams.get('code');
    // Consume synchronously, including in React Strict Mode. Never retry a used OAuth code.
    sessionStorage.removeItem(PENDING_KEY);
    url.searchParams.delete('code');
    url.searchParams.delete('state');
    window.history.replaceState(window.history.state, '', url.toString());
    try {
      const pending = JSON.parse(stored) as { state: string; ticket: string; conversationId?: number; expectedPrice?: number; entryId?: string; returnPath?: string };
      const inline = !!pending.entryId && ['/panel','/chat','/liuyao'].includes(url.pathname)
        && expectedCid === pending.conversationId && Number(url.searchParams.get('conv_id')) === expectedCid
        && pending.returnPath === url.pathname + '?conv_id=' + expectedCid;
      if (pending.state !== state || !code || (pending.conversationId && !inline && url.pathname !== '/reading/' + pending.conversationId)) throw new Error('微信支付授权失败，请返回原问题重试。');
      void postJSON<WeChatCheckout>(api('/payments/wechat/jsapi'),
        { code, state, ticket: pending.ticket, conversation_id: pending.conversationId, expected_price_cents: pending.expectedPrice, entry_id: pending.entryId }, { headers: authHeaders() },
      ).then(onCheckout).catch((error: unknown) => onError(
        error instanceof Error ? error.message : '微信支付授权失败，请返回原问题重试。',
      ));
    } catch (error) {
      onError(error instanceof Error ? error.message : '微信支付授权失败，请返回原问题重试。');
    }
  }, [onCheckout, onError, expectedCid]);
}

type Bridge = {
  invoke: (method: string, params: WeChatPayParams, callback: (result: { err_msg: string }) => void) => void;
};

export function invokeWeChatPay(params: WeChatPayParams): Promise<'ok' | 'cancel'> {
  return new Promise((resolve, reject) => {
    const getBridge = () => (window as Window & { WeixinJSBridge?: Bridge }).WeixinJSBridge;
    const cleanup = () => {
      clearTimeout(timer);
      document.removeEventListener('WeixinJSBridgeReady', ready);
    };
    const ready = () => {
      const bridge = getBridge();
      if (!bridge) return;
      cleanup();
      try {
        bridge.invoke('getBrandWCPayRequest', params, (result) => {
          if (result.err_msg === 'get_brand_wcpay_request:ok') resolve('ok');
          else if (result.err_msg === 'get_brand_wcpay_request:cancel') resolve('cancel');
          else reject(new Error('微信支付未完成，请重试；若持续失败请联系管理员。'));
        });
      } catch {
        reject(new Error('无法调起微信支付，请在微信中重新打开页面。'));
      }
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('微信支付组件未就绪，请在微信中重新打开页面。'));
    }, 10000);
    document.addEventListener('WeixinJSBridgeReady', ready);
    ready();
  });
}
