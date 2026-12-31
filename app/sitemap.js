import { storefrontConfig } from '../lib/config.mjs';
import { products } from './catalog';

export const dynamic = 'force-dynamic';
export default function sitemap() {
  const { siteUrl, index } = storefrontConfig();
  if (!index) return [];
  return ['/', '/first-drop', ...Object.keys(products).map(colour => `/product/${colour}`)]
    .map(path => ({ url: new URL(path, siteUrl).href }));
}
