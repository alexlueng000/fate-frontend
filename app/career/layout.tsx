import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_8b0c4ba2b84beb'),
};

export default function CareerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
