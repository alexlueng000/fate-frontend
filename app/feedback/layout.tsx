import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_2745ccb884fcf6'),
  description: localizedText('ui_30b08080505678'),
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
