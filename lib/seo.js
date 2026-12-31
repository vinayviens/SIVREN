import { storefrontConfig } from './config.mjs';

export function pageMetadata({ title, description, path, image = '/garment-washed-black.webp' }) {
  const { siteUrl, index } = storefrontConfig();
  const url = siteUrl ? new URL(path, siteUrl).href : undefined;
  const picture = siteUrl ? new URL(image, siteUrl).href : undefined;
  return {
    title, description,
    ...(url ? { alternates: { canonical: url } } : {}),
    robots: { index, follow: index },
    openGraph: { title, description, url, siteName: 'SIVREN', type: 'website', locale: 'en_IN',
      images: picture ? [{ url: picture, alt: title }] : [] },
    twitter: { card: 'summary_large_image', title, description, images: picture ? [picture] : [] }
  };
}

export function JsonLd({ value }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, '\\u003c') }} />;
}
