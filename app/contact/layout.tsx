import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_c044f887b35d4c'),
  description: localizedText('ui_cdf5594da2d15a'),
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
