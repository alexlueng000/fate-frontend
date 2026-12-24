import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata(
  '/pricing',
  '专业解读与专项报告价格',
  '首次八字分析免费。查看八字、六爻单问题深度解读，以及事业、感情、双人合盘、年度报告和个人完整命书的样例与价格。',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
