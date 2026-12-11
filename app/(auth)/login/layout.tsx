import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_e5533fd28356f3'),
  description: localizedText('ui_798f1607a865d0'),
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
