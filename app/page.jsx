import Link from 'next/link';
import { Campaign } from './store';
import { ProductGrid } from './product-grid';
import { checkoutSettings, storefrontConfig } from '../lib/config.mjs';
import { JsonLd, pageMetadata } from '../lib/seo';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata({
  title: 'SIVREN — Heavyweight Oversized T-Shirts in India',
  description: 'Explore SIVREN’s First Drop of 240 GSM combed-cotton tees. One boxy fit with dropped shoulders, in five solid colours.',
  path: '/'
});

export default function Home() {
  const { siteUrl } = storefrontConfig();
  return (
    <>
      {siteUrl && <JsonLd value={{ '@context': 'https://schema.org', '@type': 'Organization', name: 'SIVREN', url: siteUrl }} />}
      <Campaign settings={checkoutSettings()} />
      <div className="spec-strip"><span>240 GSM cotton</span><span>Boxy fit</span><span>Made in India</span></div>
      <section className="shell shelf" aria-labelledby="drop-title">
        <div className="section-heading"><h2 id="drop-title">Shop the collection</h2><Link href="/first-drop">View the drop</Link></div>
        <ProductGrid />
      </section>
    </>
  );
}
