'use client';

import { useEffect, useState } from 'react';
import { dailyLabels, getMyQuotas, type DailyBucket, type DailyItem } from '@/app/lib/api';

export default function DailyQuotaHint({ bucket, owner, refreshKey, notice, setNotice }: {
  bucket: DailyBucket;
  owner?: number | string;
  refreshKey: number;
  notice: string;
  setNotice: (value: string) => void;
}) {
  const [item, setItem] = useState<DailyItem>();
  useEffect(() => { setItem(undefined); setNotice(''); }, [bucket, owner, setNotice]);
  useEffect(() => {
    if (!owner) return;
    let disposed = false;
    let timeout: ReturnType<typeof setTimeout>;
    let seq = 0;
    const refresh = async () => {
      const request = ++seq;
      try {
        const data = await getMyQuotas();
        if (disposed || request !== seq) return;
        setItem(data.daily?.[bucket]);
        clearTimeout(timeout);
        if (data.resets_at) {
          const wait = Date.parse(data.resets_at) - Date.now();
          if (wait > 0) timeout = setTimeout(() => {
            setNotice(''); setItem(undefined); void refresh();
          }, wait + 500);
        }
      } catch { /* The send endpoint always checks availability. */ }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => { disposed = true; clearTimeout(timeout); window.removeEventListener('focus', refresh); };
  }, [owner, bucket, refreshKey, setNotice]);

  const style = 'px-3 py-2 text-center text-xs leading-5 text-[var(--color-text-secondary)]';
  if (notice) return <div role="alert" className={style}>
    {notice}<button type="button" className="ml-3 underline" aria-label="关闭次数提示" onClick={() => setNotice('')}>知道了</button>
  </div>;
  if (!item || item.source === 'unlimited' || item.remaining > 1) return null;
  return <p role="status" className={style}>
    {item.remaining ? '今天还可免费' + (bucket === 'bazi_chat' ? '对话' : bucket === 'liuyao_followup' ? '追问' : '解卦') + ' 1 次。'
      : item.reserved ? '回复正在生成，保存成功后计次。' : '今日免费' + dailyLabels[bucket] + '次数已用完。'}
    北京时间 0 点恢复。{item.source === 'legacy_confirmation' && '使用原有余额前会先向你确认。'}
  </p>;
}
