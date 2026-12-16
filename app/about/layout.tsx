import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata(
  '/about',
  '关于我们',
  '了解易凡文化团队，我们致力于将传统命理智慧与现代AI技术相结合，为用户提供专业、严谨的命理分析服务。',
);

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
