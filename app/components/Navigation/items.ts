import { Crown, Dices, FileText, History, Sun, UserRound, MessageSquare, MessageSquareText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavItem = {
  href: string;
  Icon: LucideIcon;
  shortLabel: string;
  longLabel: string;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: '/dashboard', Icon: Sun, shortLabel: '今日', longLabel: '今日' },
  { href: '/panel', Icon: MessageSquare, shortLabel: '对话', longLabel: '对话' },
  { href: '/liuyao', Icon: Dices, shortLabel: '问事', longLabel: '问事' },
  { href: '/profile/view', Icon: UserRound, shortLabel: '档案', longLabel: '档案' },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: '/feedback', Icon: MessageSquareText, shortLabel: '反馈', longLabel: '意见反馈' },
  { href: '/membership', Icon: Crown, shortLabel: '套餐', longLabel: '套餐与额度' },
  { href: '/report', Icon: FileText, shortLabel: '报告', longLabel: '命理报告' },
  { href: '/history', Icon: History, shortLabel: '记录', longLabel: '解读记录' },
];

export const BOTTOM_NAV: NavItem[] = PRIMARY_NAV;
export const MORE_NAV: NavItem[] = SECONDARY_NAV;
