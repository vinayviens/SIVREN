import { storefrontConfig } from '../lib/config.mjs';

export const dynamic = 'force-dynamic';
export default function robots() {
  const { siteUrl, index } = storefrontConfig();
  if (!index) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/checkout', '/admin', '/api/'] },
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
