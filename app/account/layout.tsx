import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_6c2eb6ceec1df4'),
  description: localizedText('ui_4ea48b9ec41930'),
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
