'use client';

import { useEffect, useState } from 'react';
import { api, getJSON } from './api';

export const RETIRED_QUICK = 'READING_QUICK_V1';

export type ReadingOffer = {
  offers?: ReadingOffer[];
  kind?: 'consultation' | 'report';
  product_id?: number;
  entry_required?: boolean;
  requires_partner?: boolean;
  name?: string;
  description?: string;
  enabled: boolean;
  code: string;
  price_cents: number;
  duration_hours: number;
  reply_limit: number;
  channels: ('native' | 'jsapi')[];
};

export function useReadingOffer() {
  const [offer, setOffer] = useState<ReadingOffer | null | undefined>();
  useEffect(() => {
    let alive = true;
    getJSON<ReadingOffer>(api('/consultations/offer')).then(data => {
      if (!alive) return;
      const items = (data?.offers ?? [data]).filter(item =>
        item?.code && item.code !== RETIRED_QUICK && Number.isSafeInteger(item.price_cents) && item.price_cents > 0);
      const primary = items.find(item => item.code === 'READING_24H_V1') ?? items[0];
      setOffer(primary ? { ...primary, channels: primary.channels ?? [], offers: items.map(item => ({ ...item, channels: item.channels ?? [] })) } : null);
    }).catch(() => { if (alive) setOffer(null); });
    return () => { alive = false; };
  }, []);
  return offer;
}

export function paymentRoute(offer: ReadingOffer) {
  if (offer.code === RETIRED_QUICK || !offer.enabled || !offer.channels.length) return 'closed';
  if (/MicroMessenger/i.test(navigator.userAgent)) return offer.channels.includes('jsapi') ? 'jsapi' : 'unsupported';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'unsupported';
  return offer.channels.includes('native') ? 'native' : 'unsupported';
}

export function paymentHint(offer: ReadingOffer) {
  switch (paymentRoute(offer)) {
    case 'closed': return '暂未开放购买，已有权益可继续使用。';
    case 'native': return '使用手机微信扫描电脑上的二维码付款。';
    case 'jsapi': return '在当前微信窗口确认付款。';
    case 'unsupported': return offer.channels.includes('jsapi')
      ? '当前浏览器不支持付款。请在微信中打开网站，登录同一账号后从解读记录继续。'
      : '暂不支持在此设备付款。可在电脑浏览器登录同一账号，从解读记录继续。';
  }
}

export const readingPrice = (offer: ReadingOffer) => '¥' + (offer.price_cents / 100).toFixed(2);
