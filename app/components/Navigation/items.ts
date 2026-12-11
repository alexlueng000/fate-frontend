import { t } from '@/app/lib/i18n';
import { Crown, Dices, FileText, History, Sun, UserRound, MessageSquare, MessageSquareText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavItem = {
  href: string;
  Icon: LucideIcon;
  shortLabel: string;
  longLabel: string;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: '/dashboard', Icon: Sun, shortLabel: t('shell_5c9cf5e0dd47'), longLabel: t('shell_5c9cf5e0dd47') },
  { href: '/panel', Icon: MessageSquare, shortLabel: t('shell_6bf6d3f3d626'), longLabel: t('shell_6bf6d3f3d626') },
  { href: '/liuyao', Icon: Dices, shortLabel: t('shell_47b882527db2'), longLabel: t('shell_47b882527db2') },
  { href: '/profile/view', Icon: UserRound, shortLabel: t('shell_b03d2fbde903'), longLabel: t('shell_b03d2fbde903') },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: '/feedback', Icon: MessageSquareText, shortLabel: t('shell_8b2106ca1371'), longLabel: t('shell_2745ccb884fc') },
  { href: '/membership', Icon: Crown, shortLabel: t('shell_c1cfa1340c62'), longLabel: t('shell_36322ef47c05') },
  { href: '/report', Icon: FileText, shortLabel: t('shell_1e8ddd10bafe'), longLabel: t('shell_04f208fc6118') },
  { href: '/history', Icon: History, shortLabel: t('shell_9fad24e2c377'), longLabel: t('shell_1e4a0acb5386') },
];

export const BOTTOM_NAV: NavItem[] = PRIMARY_NAV;
export const MORE_NAV: NavItem[] = SECONDARY_NAV;
