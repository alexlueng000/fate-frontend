import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_7265a2ae9e69b7'),
  description: localizedText('ui_cb457319eef5f1'),
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
