import { SITE_URL } from '@/app/lib/site';
import type { MetadataRoute } from 'next';


export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin', '/dashboard', '/account', '/profile', '/history', '/feedback', '/chat', '/panel', '/report', '/membership'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
