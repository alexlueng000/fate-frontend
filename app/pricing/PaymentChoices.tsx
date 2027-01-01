import {
  paymentOptions,
  type PayChannel,
  type ReadingOffer,
} from '@/app/lib/reading-offer';

export function PaymentChoices({
  offer,
  selected,
  onSelect,
}: {
  offer: ReadingOffer;
  selected?: PayChannel;
  onSelect?: (value: PayChannel) => void;
}) {
  const options = paymentOptions(offer);
  return (
    <fieldset className="yf-pay">
      <legend>支付方式</legend>
      {(['微信支付', '支付宝'] as const).map((label, i) => {
        const channel = options.find(
          (c) => c.startsWith('alipay') === Boolean(i),
        );
        const enabled =
          offer.enabled &&
          offer.channels.some((c) => c.startsWith('alipay') === Boolean(i));
        return (
          <label key={label}>
            <input
              type="radio"
              name="payChannel"
              value={channel || ''}
              disabled={!channel}
              checked={!!channel && channel === (selected || options[0])}
              onChange={() => channel && onSelect?.(channel)}
            />
            {label}
            <small>
              {channel
                ? {
                    native: '扫码支付',
                    jsapi: '微信内支付',
                    alipay_pc: '电脑网站支付',
                    alipay_h5: '手机网站支付',
                  }[channel]
                : enabled
                  ? '当前设备不可用'
                  : '暂未开通'}
            </small>
          </label>
        );
      })}
    </fieldset>
  );
}
