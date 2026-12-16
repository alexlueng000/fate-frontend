import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata(
  '/privacy',
  '隐私政策',
  '易凡文化隐私政策，了解我们如何收集、使用和保护您的个人信息，保障您的数据安全。',
);

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
