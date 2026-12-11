import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_e464b41fd5c45b'),
  description: localizedText('ui_6968c59c527318'),
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
