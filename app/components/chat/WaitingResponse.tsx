'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export function WaitingResponse() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <div className="flex min-h-16 items-center gap-3 text-sm text-[var(--color-text-secondary)]">
    <Loader2 aria-hidden className="size-4 motion-safe:animate-spin text-[var(--color-primary)]" />
    <span role="status">{seconds < 20 ? '正在生成解读…' : '仍在等待回复，请稍候…'}</span>
    <span className="tabular-nums">{seconds} 秒</span>
  </div>;
}
