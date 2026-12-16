'use client';

import Link from 'next/link';

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <section className="route-state">
      <h1 role="alert">页面暂时无法显示</h1>
      <p>请稍后重试。如果问题持续，可以先回到首页。</p>
      <div>
        <button type="button" onClick={reset}>重新加载</button>
        <Link href="/">返回首页</Link>
      </div>
    </section>
  );
}
