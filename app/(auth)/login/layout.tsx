import { t as localizedText } from '@/app/lib/i18n';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: localizedText('auth_welcome'),
  description: localizedText('auth_continue'),
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
