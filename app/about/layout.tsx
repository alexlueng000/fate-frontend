import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_9134428dcb7b8b'),
  description: localizedText('ui_e048f81c9cc9bf'),
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
