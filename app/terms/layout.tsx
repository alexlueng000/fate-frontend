import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_9303687a9ccf13'),
  description: localizedText('ui_eeeb98819f35d1'),
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
