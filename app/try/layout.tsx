import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_770762a954703b'),
  description: localizedText('ui_4d236c78a7262e'),
};

export default function TryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
