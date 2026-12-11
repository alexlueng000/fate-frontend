import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_45a6d115fdfb29'),
  description: localizedText('ui_d6313c8dc0112d'),
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
