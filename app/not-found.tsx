import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="route-state">
      <h1>找不到这个页面</h1>
      <p>请检查链接地址，或回首页重新选择。</p>
      <Link href="/">返回首页</Link>
    </section>
  );
}
