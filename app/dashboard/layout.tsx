import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('ui_0899ad69278a4a'),
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
