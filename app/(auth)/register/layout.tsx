import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_c4fb62202bad55'),
  description: localizedText('ui_c6b6b843183fb1'),
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
