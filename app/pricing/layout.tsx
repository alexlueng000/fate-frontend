import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata('/pricing', '套餐与价格', '查看八字解读与六爻咨询套餐，比较可用次数、有效期和价格。');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
