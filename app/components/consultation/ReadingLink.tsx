import Link from 'next/link';

export function readingHref(type: string, id: number, passId?: number) {
  if (process.env.NEXT_PUBLIC_INLINE_READINGS === '0') return '/reading/' + id;
  return (type === 'liuyao' ? '/liuyao' : '/chat') + '?conv_id=' + id + (passId ? '&pass=' + passId : '&tools=1');
}

export function ReadingLink({ conversationId, type, reading }: {
  conversationId: number; type: string; reading?: { id: number; remaining: number } | null;
}) {
  return <Link href={readingHref(type, conversationId, reading?.id)} className="inline-flex min-h-11 items-center text-sm text-[var(--color-primary)] underline underline-offset-4">
    {reading ? '继续本题解读 · 剩余 ' + reading.remaining + ' 次' : '查看可用服务'}
  </Link>;
}
