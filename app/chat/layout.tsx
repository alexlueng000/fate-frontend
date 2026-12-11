import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_10740f137069fc'),
  description: localizedText('ui_361d2a43021e5a'),
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children;
}
