import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_1bab1fbf3bb322'),
  description: localizedText('ui_7dc230473c574c'),
};

export default function HistoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
