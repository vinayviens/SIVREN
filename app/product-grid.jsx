import Link from 'next/link';
import { price, products } from './catalog';

export function GarmentPhoto({ colour, view = 'garment', compact = false }) {
  const { name, backdrop } = products[colour];
  return (
    <figure className={`garment-photo garment-photo--${view}${compact ? ' garment-photo--compact' : ''}`}
      style={{ '--look-backdrop': backdrop }}>
      <img src={`/garment-${colour}.webp`} alt={compact ? '' : `${name} heavyweight tee, ${view === 'detail' ? 'fabric close-up' : 'standalone garment view'}`} draggable="false" />
    </figure>
  );
}

export function LookbookPhoto({ colour, view = 'model', compact = false }) {
  const { name, backdrop } = products[colour];
  return (
    <figure className={`collection-photo collection-photo--${view}${compact ? ' collection-photo--compact' : ''}`}
      style={{ '--look-backdrop': backdrop }}>
      <img src={`/runway-${colour}.webp`} alt={compact ? '' : `${name} heavyweight tee, ${view === 'model' ? 'on the lookbook model' : 'lookbook close-up'}`} draggable="false" />
    </figure>
  );
}

export function ProductGrid() {
  return (
    <div className="product-grid">
      {Object.entries(products).map(([slug, { name, swatch }]) => (
        <Link className="product-card" href={`/product/${slug}`} key={slug}>
          <GarmentPhoto colour={slug} compact />
          <div className="card-copy"><strong><span className="colour-dot" style={{ '--swatch': swatch }} aria-hidden="true" />{name}</strong><span>{price}</span></div>
        </Link>
      ))}
    </div>
  );
}
