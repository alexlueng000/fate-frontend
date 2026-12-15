import { locale } from './i18n';

const defaultOrigin = locale === 'zh-Hant' ? 'https://yifan.global' : 'https://fateinsight.site';
const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || defaultOrigin);

export const SITE_URL = site.origin;
export const SITE_HOST = site.host;
