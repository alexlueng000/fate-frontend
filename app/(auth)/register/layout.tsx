import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('auth_signup'),
  description: localizedText('auth_join'),
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
