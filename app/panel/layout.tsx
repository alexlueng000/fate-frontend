import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_404950d84dd926'),
  description: localizedText('ui_2203988bcab6f8'),
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return children;
}
