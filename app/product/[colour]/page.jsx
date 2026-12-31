import { notFound } from 'next/navigation';
import { products } from '../../catalog';
import { ProductView } from '../../store';
import { checkoutSettings, storefrontConfig } from '../../../lib/config.mjs';
import { JsonLd, pageMetadata } from '../../../lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { colour } = await params;
  if (!Object.hasOwn(products, colour)) return { title: 'Tee not found', robots: { index: false } };
  const name = products[colour].name;
  return pageMetadata({
    title: `${name} Oversized Heavyweight Cotton Tee`,
    description: `See the SIVREN Heavyweight Tee in ${name}. Boxy fit, dropped shoulders and 240 GSM combed cotton. Find your size with the garment measurement guide.`,
    path: `/product/${colour}`, image: `/garment-${colour}.webp`
  });
}

export default async function ProductPage({ params }) {
  const { colour } = await params;
  if (!Object.hasOwn(products, colour)) notFound();
  const config = storefrontConfig();
  const name = products[colour].name;
  const url = config.siteUrl && `${config.siteUrl}/product/${colour}`;
  const available = config.open && config.colours.includes(colour);
  return <>
    {url && <JsonLd value={{
      '@context': 'https://schema.org', '@type': 'Product', name: `SIVREN Heavyweight Tee — ${name}`,
      description: `240 GSM combed cotton, boxy fit and dropped shoulders in ${name}.`,
      image: [`${config.siteUrl}/garment-${colour}.webp`], url, color: name,
      brand: { '@type': 'Brand', name: 'SIVREN' }, sku: `SIVREN-HEAVYWEIGHT-${colour.toUpperCase()}`,
      ...(available ? { offers: { '@type': 'Offer', url, price: config.price, priceCurrency: 'INR', availability: 'https://schema.org/PreOrder' } } : {})
    }} />}
    <ProductView key={colour} colour={colour} settings={checkoutSettings()} />
  </>;
}
