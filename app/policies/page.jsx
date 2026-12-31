export const metadata = { title: 'Store policies', robots: { index: false, follow: true } };
export const dynamic = 'force-dynamic';

export default function PoliciesPage() {
  const entries = [
    ['Delivery and pickup', [process.env.DISPATCH_ESTIMATE, process.env.PICKUP_ADDRESS].filter(Boolean).join('\n')],
    ['Returns and exchanges', process.env.RETURNS_POLICY],
    ['Privacy', process.env.PRIVACY_POLICY],
    ['Terms of sale', process.env.TERMS_POLICY]
  ];
  return <section className="shell checkout"><div className="checkout-heading"><h1>Store policies</h1></div>
    {process.env.SELLER_NAME && <div className="checkout-card">
      <strong>{process.env.SELLER_NAME}</strong><p>{process.env.SELLER_ADDRESS}</p>
      <a href={`mailto:${process.env.SUPPORT_EMAIL}`}>{process.env.SUPPORT_EMAIL}</a>
    </div>}
    {entries.map(([name, text]) => <section key={name} className="checkout-card">
      <h2>{name}</h2><p style={{ whiteSpace: 'pre-line' }}>{text || 'Available when preorders open.'}</p>
    </section>)}
  </section>;
}
