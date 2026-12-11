import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_c011bb396bdcc8'),
  description: localizedText('ui_536d85b94c63d1'),
};

export default function PaipanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
