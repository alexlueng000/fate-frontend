import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_ca1a90e6ada251'),
};

export default function RelationshipLayout({ children }: { children: React.ReactNode }) {
  return children;
}
