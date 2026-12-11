'use client';
import { t as localizedText } from '@/app/lib/i18n';


import NavLink from './NavLink';

export default function TopNav() {
  return (
    <div className="border-b border-[var(--color-border)] bg-white">
      <div className="mx-auto max-w-6xl px-4">
        <nav className="flex items-center gap-2 py-3">
          <NavLink href="/panel" icon="💬">
            {localizedText('ui_12ae61825fe69f')}</NavLink>
          <NavLink href="/xinji" icon="📖">
            {localizedText('ui_d7d838453cc8f5')}</NavLink>
          <NavLink href="/liuyao" icon="🎲">
            {localizedText('ui_d36cfe91e5a6af')}</NavLink>
        </nav>
      </div>
    </div>
  );
}
