import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata(
  '/terms',
  '服务条款',
  '易凡文化服务条款，使用本平台前请仔细阅读，了解您的权利和义务。',
);

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
