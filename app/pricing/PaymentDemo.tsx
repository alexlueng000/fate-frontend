import { useState } from 'react';
import { readingPrice, type ReadingOffer } from '@/app/lib/reading-offer';

export function PaymentDemo({
  offer,
  onFinish,
  onExit,
}: {
  offer: ReadingOffer;
  onFinish: () => void;
  onExit: () => void;
}) {
  const [method, setMethod] = useState('');
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <div role="status" className="space-y-2">
          <h3 className="text-xl font-medium">模拟支付成功</h3>
          <p>{method}演示 · {readingPrice(offer)}</p>
          <p className="text-sm">实际扣款 ¥0.00，未生成订单或开通权益。</p>
        </div>
        <button type="button" className="btn btn-primary w-full" onClick={onFinish}>
          完成
        </button>
        <button type="button" className="btn btn-secondary w-full" onClick={() => {
          setMethod('');
          setDone(false);
        }}>
          重新演示
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="yf-total">
        <span>模拟金额</span>
        <strong>{readingPrice(offer)}</strong>
      </div>
      <DemoMethods method={method} onSelect={setMethod} />
      <button type="button" className="btn btn-primary w-full yf-pay-disabled"
        disabled={!method} onClick={() => setDone(true)}>
        模拟支付 {readingPrice(offer)}
      </button>
      <button type="button" className="btn btn-secondary w-full" onClick={onExit}>
        退出演示
      </button>
    </div>
  );
}


export function DemoMethods({ method, onSelect }: {
  method: string;
  onSelect: (method: string) => void;
}) {
  return (
    <fieldset className="yf-pay">
      <legend>支付方式</legend>
      {['微信支付', '支付宝'].map(label => (
        <label key={label}>
          <input
            type="radio"
            name="demoMethod"
            value={label}
            required
            checked={method === label}
            onChange={() => onSelect(label)}
          />
          {label}
          <small>模拟支付</small>
        </label>
      ))}
    </fieldset>
  );
}
