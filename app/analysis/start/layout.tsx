import { publicMetadata } from '@/app/lib/publicMetadata';

export const metadata = publicMetadata('/analysis/start', '免费八字分析', '填写出生日期、时间和地点，生成第一份八字解读，了解性格与做事节奏。');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
